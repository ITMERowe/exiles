import { expect, mock, test } from 'claude-code/testing'

import { applyPlan } from './register'

test('update_plan items, advance, done and start move the task list', () => {
  const list = applyPlan([], {
    items: [
      { content: 'a', status: 'in_progress' },
      { content: 'b', status: 'pending' },
      { content: 'c', status: 'bogus' },
      { nope: 1 },
    ],
  })
  expect(list.map(t => t.status)).toEqual(['in_progress', 'pending', 'pending'])

  const advanced = applyPlan(list, { advance: true })
  expect(advanced.map(t => t.status)).toEqual(['completed', 'in_progress', 'pending'])

  const moved = applyPlan(advanced, { done: [2], start: 3 })
  expect(moved.map(t => t.status)).toEqual(['completed', 'completed', 'in_progress'])
})

test('a step keeps when it started and stamps when it completed', () => {
  const list = applyPlan([], { items: [{ content: 'a', status: 'in_progress' }, { content: 'b', status: 'pending' }] }, 100)
  expect(list[0]?.startedAt).toBe(100)
  expect(list[1]?.startedAt).toBe(undefined)
  const advanced = applyPlan(list, { advance: true }, 200)
  expect([advanced[0]?.startedAt, advanced[0]?.endedAt, advanced[1]?.startedAt]).toEqual([100, 200, 200])
  // A rewritten plan keeps the times of the steps it still holds.
  const rewritten = applyPlan(advanced, { items: [{ content: 'a', status: 'completed' }, { content: 'b', status: 'in_progress' }, { content: 'c', status: 'pending' }] }, 300)
  expect([rewritten[0]?.endedAt, rewritten[1]?.startedAt]).toEqual([200, 200])
})

test('a plan unchanged for 15 main-session calls gets one nudge; subagent calls do not count', async ($, on) => {
  mock.clock(on)
  on('tool.call', () => ({ result: 'ok' }) as never)
  on('classic.PostToolUse', () => ({}))
  const plan = { tool: 'mcp__ccd_turn__update_plan', items: [{ content: 'a', status: 'in_progress' }, { content: 'b', status: 'pending' }] }
  const used = (agentId?: string) =>
    $.classic.PostToolUse({ tool_name: 'Read', tool_input: {}, tool_response: {}, tool_use_id: 't', ...(agentId ? { agent_id: agentId } : {}) })
  const nudges = async (n: number, agentId?: string) => {
    let count = 0
    for (let i = 0; i < n; i++) if ((await used(agentId)).additionalContext?.length) count++
    return count
  }
  const NUDGE = ['Plan unchanged for 15 tool calls: if a step is done, call update_plan with advance.']

  await $.tool.call(plan as never)
  expect(await nudges(14)).toBe(0)
  expect(await nudges(5, 'sub-1')).toBe(0)
  expect((await used()).additionalContext).toEqual(NUDGE)
  expect(await nudges(20)).toBe(0)
  // update_plan starts the count again.
  await $.tool.call(plan as never)
  expect(await nudges(14)).toBe(0)
  expect((await used()).additionalContext).toEqual(NUDGE)
})

test('a main turn that ends with its answer ticks the step in progress, as the app does', async ($, on) => {
  mock.clock(on)
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('tool.call', () => ({ result: 'ok' }) as never)
  on('turn.complete', () => ({ text: '' }) as never)
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', items: [{ content: 'Test each branch', status: 'in_progress' }, { content: 'Review results', status: 'pending' }] } as never)
  await ($.turn.complete as (e: unknown) => Promise<unknown>)({ reason: 'answer', answer: 'ok' })
  const ui = await $.ui.mount({ plugin: 'hideout', surface: 'terminal', component: 'Pane', requestId: 'hideout-agents', props: { title: '', isFocused: false, bodyColumns: 80, placement: 'dock', scroll: { offset: 0, bodyRows: 40 }, view: {} } })
  // The step in progress is done; the pending one stays planned.
  expect(await ui.find({ type: 'Text', text: '✓' })).toBeTruthy()
  expect((await ui.find({ key: 'fold-done' }))?.props.label).toBe('▾ Finished · 1')
  expect((await ui.find({ key: 'fold-plan' }))?.props.label).toBe('▾ Planned · 1')
  expect(await ui.find({ key: 'fold-run' })).toBeFalsy()
})

test('a main turn ending with plan steps never ticked is sent back once', async ($, on) => {
  mock.clock(on)
  on('tool.call', () => ({ result: 'ok' }) as never)
  on('classic.Stop', () => ({}) as never)
  const stop = (active: boolean) => ($ as any).classic.Stop({ hook_event_name: 'Stop', stop_hook_active: active, session_id: 's', transcript_path: '', cwd: '/repo' })
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', items: [{ content: 'Fix A', status: 'completed' }, { content: 'Fix B', status: 'in_progress' }, { content: 'Fix C', status: 'pending' }] } as never)
  const first = await stop(false)
  expect(first.block).toContain('"Fix C"')
  // Not the step in progress: the app ticks that one.
  expect(first.block).not.toContain('Fix B')
  // The second stop of the turn goes through.
  expect((await stop(true)).block).toBeUndefined()
  // Once all are ticked, nothing blocks.
  await $.tool.call({ tool: 'mcp__ccd_turn__update_plan', done: [3] } as never)
  expect((await stop(false)).block).toBeUndefined()
})
