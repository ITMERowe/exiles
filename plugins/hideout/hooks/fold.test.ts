import { expect, mock, test } from 'claude-code/testing'

const PROGRESS = 'mcp__hideout__progress'
const pane = { title: '', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } as const

test('desktop: a section header hides its rows, and shows them again', async ($, on) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  await $.tool.call({ tool: PROGRESS, title: 'Fold', phase: 'delegate', tasks: [{ title: 'One', tier: 'light' }, { title: 'Two', tier: 'light' }] } as never)
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'desktop', component: 'Pane', requestId: 'hideout-agents', props: pane })
  const planRows = async () => (await ui.findAll({ type: 'Svg' })).filter(el => String(el.props.alt).includes(': planned')).length
  expect(await planRows()).toBe(2)
  await ui.press({ key: 'fold-plan' })
  expect((await ui.find({ key: 'fold-plan' }))?.props.label).toBe('▸ Planned · 2')
  expect(await planRows()).toBe(0)
  await ui.press({ key: 'fold-plan' })
  expect(await planRows()).toBe(2)
})

test('desktop: the Finished section draws its newest 30 rows and counts the rest', async ($, on) => {
  mock.clock(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  let n = 0
  on('agent.spawn', () => ({ model: 'claude-haiku-5-5', agentId: `a${++n}` }))
  on('turn.complete', () => ({ text: '' }) as never)
  for (let i = 1; i <= 32; i++) {
    await $.agent.spawn({ tool_use_id: `t${i}`, prompt: 'p', description: `Job ${i}`, subagentType: 'general-purpose', provider: 'engine', parentModel: 'claude-opus-5-5', background: false, fork: false } as never)
    await ($.turn.complete as (e: unknown) => Promise<unknown>)({ agentId: `a${i}`, reason: 'answer', answer: 'ok' })
  }
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'desktop', component: 'Pane', requestId: 'hideout-agents', props: pane })
  expect((await ui.find({ key: 'fold-done' }))?.props.label).toBe('▾ Finished · 32')
  const alts = (await ui.findAll({ type: 'Svg' })).map(el => String(el.props.alt))
  expect(alts.filter(a => a.startsWith('Job ')).length).toBe(30)
  expect(alts).toContain('+2 more')
  // The two oldest are the ones left out.
  expect(alts.some(a => a.startsWith('Job 1:') || a.startsWith('Job 2:'))).toBe(false)
})

test('desktop: every loaded plugin and listed skill shows; ones not used yet fold under Available', async ($, on) => {
  mock.clock(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const plugin = (name: string, scope: string, state = 'enabled') => ({ name, scope, state })
  on('state.get', { plugin: 'engine', key: 'plugins' }, () => ({
    value: {
      value: [plugin('caveman@caveman', 'user'), plugin('ponytail', 'user'), plugin('context7', 'project'), plugin('ribbon', 'local'), plugin('hideout', 'user'), plugin('plugin-authoring', 'builtin'), plugin('old', 'user', 'disabled')],
      version: 1,
    },
  }) as never)
  const skill = (name: string, source: string, pluginName?: string) => ({ name, source, pluginName, tokens: 0 })
  const listed = [
    skill('caveman:caveman', 'plugin', 'caveman'),
    skill('caveman:caveman-init', 'plugin', 'caveman'),
    skill('superpowers:brainstorming', 'plugin', 'superpowers'),
    skill('docx', 'syncedSkills', 'anthropic-skills'),
    skill('graphify', 'userSettings'),
    skill('impeccable', 'projectSettings'),
    skill('ui-ux-pro-max', 'projectSettings'),
    skill('loop', 'built-in'),
  ]
  on('session.usage', () => ({ value: { startedAt: 0, rateLimits: [], context: { window: 200_000, breakdown: { skills: { totalSkills: 8, includedSkills: 8, tokens: 0, skillFrontmatter: listed } } } } }) as never)
  on('skill.prompt', () => ({ text: '' }) as never)
  on('classic.UserPromptSubmit', () => ({}) as never)
  await $.skill.prompt({ skill: 'graphify', text: '' } as never)
  await $.classic.UserPromptSubmit({ prompt: 'hi' } as never)
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'desktop', component: 'Pane', requestId: 'hideout-agents', props: pane })
  const alts = async () => (await ui.findAll({ type: 'Svg' })).map(el => String(el.props.alt))
  // Plugin skills fold into one row per plugin: eight rows, so the section starts open. The used skill stays out.
  expect((await ui.find({ key: 'fold-avail' }))?.props.label).toBe('▾ Available · 8')
  expect((await alts()).some(a => a.includes('graphify'))).toBe(true)
  const avail = (await alts()).filter(a => a.startsWith('Available: ')).flatMap(a => a.slice('Available: '.length).split(', '))
  // Built-in and disabled ones, hideout itself and the used skill are left out; caveman's two skills are one row.
  expect(avail).toEqual(['anthropic-skills · 1', 'caveman · 2', 'context7', 'impeccable', 'ponytail', 'ribbon', 'superpowers · 1', 'ui-ux-pro-max'])
  // The terminal shares the fold: open here, open there.
  const term = await $.ui.mount({ plugin: 'hideout', surface: 'terminal', component: 'Pane', requestId: 'hideout-agents', props: pane })
  expect((await term.find({ key: 'fold-avail' }))?.props.label).toBe('▾ Available · 8')
  expect(await term.find({ type: 'Text', text: /impeccable · ponytail/ })).toBeTruthy()
})

test('desktop: a task is a card with its crab and no call toggle', async ($, on) => {
  on('ui.open', () => ({ value: { isPlaced: true } }))
  mock.clock(on)
  on('tool.call', () => ({ result: 'ok' }) as never)
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', items: [{ content: 'Read the code', status: 'in_progress' }, { content: 'Later', status: 'pending' }] } as never)
  await $.tool.call({ tool: 'Read', file_path: '/repo/hooks/register.tsx' } as never)
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'desktop', component: 'Pane', requestId: 'hideout-agents', props: pane })
  const task = async (n: number) => (await ui.findAll({ type: 'Svg' })).find(el => String(el.props.alt).startsWith(`Task ${n}:`))
  // One short line, shorter than an agent's card.
  expect((await task(1))?.props.height).toBe(28)
  expect(String((await task(2))?.props.alt)).toContain('Task 2: Later')
  // No call toggle and no call list: the main session's calls are not listed under its tasks.
  expect(await ui.find({ key: 'calls-task-0' })).toBeFalsy()
  expect((await ui.findAll({ type: 'Svg' })).some(el => /hooks\/register\.tsx/.test(String(el.props.alt)))).toBe(false)
})

test('desktop: no drawing runs in an interactive frame', async ($, on) => {
  mock.clock(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'desktop', component: 'Pane', requestId: 'hideout-agents', props: pane })
  // No Svg runs in a frame: a frame reloads, and flickers, on every redraw.
  expect((await ui.findAll({ type: 'Svg' })).some(el => el.props.isInteractive)).toBe(false)
})

test('desktop: the main session row shows even before any task or tool call', async ($, on) => {
  mock.clock(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'desktop', component: 'Pane', requestId: 'hideout-agents', props: pane })
  expect((await ui.findAll({ type: 'Svg' })).some(el => String(el.props.alt).startsWith('Main session'))).toBe(true)
  // What fits fills the window exactly: the pane is the window's height, with no rows over to scroll.
  expect((await ui.find({ type: 'Box' }))?.props.height).toBe(pane.scroll.bodyRows)
})

test('terminal: cards side by side when wide, sections fold, agent calls toggle open', async ($, on) => {
  mock.clock(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('agent.spawn', () => ({ model: 'claude-haiku-5-5', agentId: 'a1' }))
  on('tool.call', () => ({ result: 'ok' }) as never)
  await $.agent.spawn({ tool_use_id: 't1', prompt: 'p', description: 'Scan repo', subagentType: 'general-purpose', provider: 'engine', parentModel: 'claude-opus-5-5', background: false, fork: false } as never)
  await $.tool.call({ tool: 'Read', file_path: '/repo/hooks/register.tsx', agentId: 'a1' } as never)
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'terminal', component: 'Pane', requestId: 'hideout-agents', props: pane })
  const cards = (await ui.findAll({ type: 'Box' })).filter(b => b.props.borderStyle === 'round')
  // The tavern is one line over the crew and kit cards, which sit side by side.
  expect(cards.length).toBe(2)
  expect(cards[0]?.props.width).toBe(39)
  // The working crab is drawn, named under its sprite.
  expect(await ui.find({ type: 'Text', text: '▀' })).toBeTruthy()
  expect((await ui.find({ key: 'fold-run' }))?.props.label).toBe('▾ Running · 1')
  expect(await ui.find({ type: 'Text', text: /hooks\/register\.tsx/ })).toBeFalsy()
  await ui.press({ key: 'calls-a1' })
  expect(await ui.find({ type: 'Text', text: /hooks\/register\.tsx/ })).toBeTruthy()
  await ui.press({ key: 'fold-run' })
  expect(await ui.find({ type: 'Text', text: /Scan repo/ })).toBeFalsy()
  // Narrow: one column, cards full width.
  await ui.unmount()
  const narrow = await $.ui.mount({ plugin: 'hideout', surface: 'terminal', component: 'Pane', requestId: 'hideout-agents', props: { ...pane, bodyColumns: 50 } })
  const narrowCards = (await narrow.findAll({ type: 'Box' })).filter(b => b.props.borderStyle === 'round')
  expect(narrowCards.length).toBe(2)
  expect(narrowCards[0]?.props.width).toBeUndefined()
})
