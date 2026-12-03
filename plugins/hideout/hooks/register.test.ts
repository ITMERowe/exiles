import { expect, mock, test } from 'claude-code/testing'

const PLUGIN = 'hideout'
const PROGRESS = 'mcp__hideout__progress'

const band = { hasSurvey: false, isWorking: false, maxRows: 4, bodyColumns: 100, scroll: { offset: 0, bodyRows: 4 }, view: {} }
const pane = { title: '', isFocused: false, bodyColumns: 60, placement: 'dock', scroll: { offset: 0, bodyRows: 30 }, view: {} } as const

const plan = {
  tool: PROGRESS,
  title: 'Ship the thing',
  phase: 'delegate',
  tasks: [
    { title: 'Write the parser', tier: 'careful' },
    { title: 'Wire the CLI', tier: 'light', after: [1] },
  ],
} as const

for (const surface of ['terminal', 'desktop'] as const) {
  test(`${surface}: the band shows what the flow reports`, async ($, on) => {
    // Reporting a plan opens the panel by itself, once per flow.
    const opened: string[] = []
    on('ui.open', (_$, e) => {
      opened.push(e.id)
      return { value: { isPlaced: true } }
    })

    const reported = await $.tool.call(plan as never)
    expect(reported).toMatchObject({ result: 'ok: Tasks 0/2' })

    const ui = await $.ui.mount({ plugin: PLUGIN, surface, component: 'AbovePrompt', props: band })
    // Two planned tasks, none started: nothing runs, so the crew button just names the crew.
    expect((await ui.find({ key: 'hideout-agents' }))?.props.label).toBe('▸ Hideout')

    await $.tool.call({ tool: PROGRESS, done: 1 } as never)
    expect(opened).toEqual(['hideout-agents'])
    expect(await $.tool.call({ tool: PROGRESS, finished: true } as never)).toMatchObject({ result: 'ok: Done' })
  })

  // The schema's enum and bounds are advice to the model: a call outside them must still draw.
  test(`${surface}: input outside the tool's schema cannot break the drawing`, async ($, on) => {
    on('ui.open', () => ({ value: { isPlaced: true } }))
    const tasks = [
      { title: 'Odd one', tier: '__proto__' },
      { title: 'Odd two', tier: 'constructor' },
      ...Array.from({ length: 500 }, (_, i) => ({ title: `Task ${i}`, tier: 'light' })),
    ]
    const reported = await $.tool.call({ tool: PROGRESS, title: 'Odd input', phase: 'delegate', tasks, total: 1e9 } as never)
    expect(reported).toMatchObject({ result: 'ok: Tasks 0/200' })

    const bar = await $.ui.mount({ plugin: PLUGIN, surface, component: 'AbovePrompt', props: band })
    expect((await bar.find({ key: 'hideout-agents' }))?.props.label).toBe('▸ Hideout')

    const ui = await $.ui.mount({ plugin: PLUGIN, surface, component: 'Pane', requestId: 'hideout-agents', props: pane })
    // The desktop heading is a fold button; the Agents card grows to hold all 200 planned rows and the pane scrolls.
    if (surface === 'desktop') {
      expect((await ui.find({ key: 'fold-plan' }))?.props.label).toBe('▾ Planned · 200')
      expect((await ui.findAll({ type: 'Svg' })).filter(el => String(el.props.alt).includes(': planned')).length).toBe(200)
    } else expect(await ui.find({ text: /Planned · 200/ })).toBeDefined()
    const drawn = (await ui.findAll({ type: 'Svg' })).map(el => String(el.props.source)).join('')
    expect(drawn).not.toContain('native code')
    expect(drawn).not.toContain('[object')
  })

  // The stored title is clipped, so the incoming one is clipped before the two are compared.
  test(`${surface}: a title past the cap is still the same flow`, async ($, on) => {
    on('ui.open', () => ({ value: { isPlaced: true } }))
    const long = 'L'.repeat(500)

    const first = await $.tool.call({ tool: PROGRESS, title: long, phase: 'delegate', total: 4, done: 2 } as never)
    expect(first).toMatchObject({ result: 'ok: Tasks 2/4' })

    // Repeating the long title keeps the counters instead of starting over at 0/0.
    expect(await $.tool.call({ tool: PROGRESS, title: long } as never)).toMatchObject({ result: 'ok: Tasks 2/4' })

    const started = await $.tool.call({ tool: PROGRESS, title: 'Another flow', phase: 'delegate', total: 3 } as never)
    expect(started).toMatchObject({ result: 'ok: Tasks 0/3' })
  })
}

// The model may send any JSON: a field of the wrong type reads as absent, and nothing throws.
test('a title that is not a string and a null task cannot break the flow', async ($, on) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const reported = await $.tool.call({ tool: PROGRESS, title: 42, phase: 'delegate', total: 'x', tasks: [null, { title: 7 }, { title: 'Real', tier: 9, after: 'no' }] } as never)
  expect(reported).toMatchObject({ result: 'ok: Tasks 0/1' })
  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'AbovePrompt', props: band })
  expect(String((await ui.find({ type: 'Svg' }))?.props.source)).toContain('savvy-flow')
})

test('desktop: a running plugin agent wears its model and bare type; the main row shows its own context', async ($, on) => {
  mock.clock(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('agent.spawn', () => ({ model: 'claude-sonnet-5-5', agentId: 'a1' }))
  on('turn.step', async function* () {
    return { turnId: 'turn', index: 0, answer: '', toolUses: [], stopReason: 'end_turn', usage: { model: 'claude-opus-5-5', input_tokens: 100_000, output_tokens: 30_000, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } as never
  })
  await $.agent.spawn({ tool_use_id: 't1', prompt: 'p', description: 'Look around', subagentType: 'scout:explorer', provider: 'engine', parentModel: 'claude-opus-5-5', background: false, fork: false } as never)
  // One request of the main session's own: 130K of Opus 5.5's 1M window.
  for await (const _ of ($.turn.step as (e: unknown) => AsyncIterable<unknown>)({ turnId: 'turn', index: 0, model: 'claude-opus-5-5', messageCount: 1 })) void _

  const bar = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'AbovePrompt', props: band })
  expect((await bar.find({ key: 'hideout-agents' }))?.props.label).toBe('▸ 1 running')

  const ui = await $.ui.mount({ plugin: PLUGIN, surface: 'desktop', component: 'Pane', requestId: 'hideout-agents', props: pane })
  const svgs = await ui.findAll({ type: 'Svg' })
  const run = String(svgs.find(el => String(el.props.alt).startsWith('Look around'))?.props.source)
  expect(run).toContain('explorer · ')
  expect(run).not.toContain('scout:')
  // No savvy tier: the live dot takes the model's shell, Sonnet blue, mixed toward ink in light mode.
  expect(run).toMatch(/class="live"[^>]*color-mix\(in srgb,#7B7BF0 var\(--mix\)/)
  const main = String(svgs.find(el => String(el.props.alt).startsWith('Main session'))?.props.source)
  expect(main).toContain('ctx 13%')
  expect(main).toContain('130k tokens')
  // The card counts subagents only.
  expect(await ui.find({ type: 'Text', text: '1' })).toBeTruthy()
})
