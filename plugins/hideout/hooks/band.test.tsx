import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = { component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 100 } as never } as const

async function session($: Engine, on: On) {
  mock.clock(on, { now: Date.parse('2026-10-10T02:00:00Z') })
  on('settings.read', async () => ({ value: {} }) as never)
  on('session.start', async () => ({ cwd: '/repo' }) as never)
  await $.session.start({ source: 'startup', cwd: '/repo', surface: 'terminal', isInteractive: true } as never)
  await $.tool.call({ tool: 'mcp__hideout__progress', title: 'Ship it', total: 4, done: 1, phase: 'delegate' } as never)
}

async function band($: Engine, surface: 'terminal' | 'desktop') {
  const ui = await $.ui.mount({ plugin: 'hideout', surface, ...BAND })
  const svg = await ui.findAll({ type: 'Svg' })
  const title = await ui.findAll({ type: 'Text', text: /^Ship it$/ })
  const label = await ui.findAll({ type: 'Text', text: /^Tasks 1\/4$/ })
  await ui.unmount()
  return { svg: svg.length, title: title.length, label: label.length }
}

test('terminal: the row draws the title, bar and label as text, not an Svg', async ($, on) => {
  await session($, on)
  expect(await band($, 'terminal')).toEqual({ svg: 0, title: 1, label: 1 })
})

test('desktop: the row is still one Svg', async ($, on) => {
  await session($, on)
  expect(await band($, 'desktop')).toEqual({ svg: 1, title: 0, label: 0 })
})

test('terminal: a band drawn before any usage was measured does not write state', async ($, on) => {
  mock.clock(on, { now: Date.parse('2026-10-10T02:00:00Z') })
  on('settings.read', async () => ({ value: {} }) as never)
  on('session.usage', () => ({ value: { startedAt: 0, rateLimits: [{ kind: 'seven_day', percentUsed: 18, resetsAt: '2026-10-12T02:00:00Z' }] } }) as never)
  await $.tool.call({ tool: 'mcp__hideout__progress', title: 'Ship it', total: 4, done: 1, phase: 'delegate' } as never)
  // A write during drawing is denied and skips the whole hook, so the title would be missing.
  expect(await band($, 'terminal')).toMatchObject({ title: 1 })
})
