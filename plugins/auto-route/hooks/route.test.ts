import { expect, test } from 'claude-code/testing'
import { doneCheckPath, gitRisk, isNoisy, isSurvey, readsRepo, RULES, splitCommand, stagesSecret, trimOutput } from './register.ts'

test('long build output keeps its tail and earlier error lines; short output and file reads stay whole', () => {
  const long = Array.from({ length: 300 }, (_, i) => (i === 10 ? 'src/a.ts(3,1): error TS2304: x' : `line ${i}`)).join('\n')
  const t = trimOutput(long)
  expect(t.split('\n').length).toBeLessThan(90)
  expect(t).toContain('error TS2304')
  expect(t).toContain('line 299')
  expect(t).not.toContain('line 50\n')
  expect(trimOutput('a\nb')).toBe('a\nb')
  expect(isNoisy('npm run build 2>&1')).toBe(true)
  expect(isNoisy('cd site && npx astro check')).toBe(true)
  expect(isNoisy('cat package.json')).toBe(false)
  expect(isNoisy('npm ls; git diff')).toBe(false)
  expect(isNoisy('node scripts/count.mjs')).toBe(false)
  // seen in the 0.9.0 bench: a subshell group and env prefixes in front of the tool
  expect(isNoisy('cd site && rm -rf dist && (npm ci --no-audit >/tmp/ci.log 2>&1; echo $?)')).toBe(true)
  expect(isNoisy('MSYS_NO_PATHCONV=1 BASE_PATH=/sub SITE_URL=https://x npm run build')).toBe(true)
})

test('a long build run is trimmed before the session sees it; a log or file read is not', async ($, on) => {
  const long = Array.from({ length: 300 }, (_, i) => `line ${i}`).join('\n')
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: long, stderr: '', interrupted: false } }) as never)
  const bash = (command: string, extra: object = {}) =>
    $.tool.call({ tool: 'Bash', command, ...extra } as never) as Promise<{ deny?: string; result?: { stdout: string } }>
  expect((await bash('npm test')).result?.stdout.split('\n').length).toBeLessThan(90)
  expect((await bash('git log --oneline')).result?.stdout).toBe(long)
  expect((await bash('sleep 100; ls repos')).deny).toBeUndefined()
})

test('the prompt section is short and asks for the fewest tool calls', () => {
  expect(RULES.length).toBeLessThan(500)
  expect(RULES).toContain('fewest tool calls')
})

test('the routing section reaches only a prompt that can delegate', async ($, on) => {
  on('prompt.compose', () => ({ sections: [{ id: 'intro', text: 'hi', scope: 'shared' }] }))
  const base = { model: 'claude-sonnet-5-5', promptModel: 'claude-sonnet-5-5', surfaces: [], outputStyle: null, traits: [] }
  const main = await $.prompt.compose({ ...base, tools: ['Agent', 'Read'] } as never)
  expect(main.sections.map(s => s.id)).toEqual(['intro', 'auto-route:routing', 'auto-route:finish'])
  expect(main.sections[1]?.text).toBe(RULES)
  const sub = await $.prompt.compose({ ...base, tools: ['Read'] } as never)
  expect(sub.sections.map(s => s.id)).toEqual(['intro'])
})

test('with house rules on, the house section names the done-check by a real path', { options: { houseRules: 'on' } }, async ($, on) => {
  on('prompt.compose', () => ({ sections: [] }))
  const base = { model: 'claude-sonnet-5-5', promptModel: 'claude-sonnet-5-5', surfaces: [], outputStyle: null, traits: [] }
  const r = await $.prompt.compose({ ...base, tools: ['Agent'] } as never)
  expect(r.sections.map(s => s.id)).toEqual(['auto-route:routing', 'auto-route:finish', 'auto-route:house'])
  const text = r.sections[1]?.text ?? ''
  expect(text).toMatch(/run `node "[^"]*\/hooks\/done-check\.mjs"`/)
  expect(text).not.toContain('file:')
})

test('the done-check path comes from a Windows or a POSIX file URL', () => {
  expect(doneCheckPath('file:///C:/Users/U/The%20Hub/auto-route/hooks/register.ts')).toBe('C:/Users/U/The Hub/auto-route/hooks/done-check.mjs')
  expect(doneCheckPath('file:///home/u/auto-route/hooks/register.ts')).toBe('/home/u/auto-route/hooks/done-check.mjs')
})

test('every agent spawned with no model gets its own; a named model, a fork or an unknown agent is left alone', async ($, on) => {
  const seen: (string | undefined)[] = []
  on('agent.spawn', (_, e) => { seen.push(e.model); return { model: e.model ?? 'parent', agentId: 'a1' } as never })
  const spawn = (subagentType: string, extra: object = {}) =>
    $.agent.spawn({ tool_use_id: 't', prompt: 'p', description: 'd', subagentType, provider: 'engine', parentModel: 'claude-sonnet-5-5', background: true, fork: false, ...extra } as never)
  await spawn('auto-route:explore')
  await spawn('auto-route:verifier')
  await spawn('auto-route:reader')
  await spawn('auto-route:heavy')
  await spawn('auto-route:reviewer')
  await spawn('auto-route:fable')
  await spawn('general-purpose')
  await spawn('auto-route:heavy', { model: 'sonnet' })
  await spawn('auto-route:explore', { fork: true })
  expect(seen).toEqual(['haiku', 'haiku', 'haiku', 'opus', 'opus', 'fable', undefined, 'sonnet', undefined])
})

test('a multi-repo survey refuses the main session its own clone until explore agents are spawned', async ($, on) => {
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }))
  expect(isSurvey('Analyze my public GitHub profile and repositories: https://github.com/ITMERowe. Build a site.')).toBe(true)
  expect(isSurvey('Can you analyze my GitHub repos at https://github.com/ITMERowe?')).toBe(true)
  expect(isSurvey('Inspect the repo https://github.com/ITMERowe/CNTR and fix the typo')).toBe(false)
  expect(isSurvey('where is the login handler?')).toBe(false)
  expect(readsRepo('cd /tmp && git clone https://github.com/x/y')).toBe(true)
  expect(readsRepo('curl -s https://raw.githubusercontent.com/x/y/main/README.md')).toBe(true)
  expect(readsRepo('npm install')).toBe(false)
  expect(readsRepo('gh api repos/ITMERowe/CNTR/contents/package.json')).toBe(true)
  expect(isSurvey('how many repos does github.com/ITMERowe have?')).toBe(false)
  await $.prompt.submit({ text: 'Analyze my public GitHub profile and repositories: https://github.com/ITMERowe. Build a site.', wait: false } as never)
  const r = await $.tool.call({ tool: 'Bash', command: 'git clone https://github.com/ITMERowe/CNTR' } as never)
  expect((r as { deny?: string }).deny).toContain('auto-route:explore')
})

test('the survey gate lifts when an explore agent is spawned, gives way after 2 refusals, and spares a single repo', async ($, on) => {
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }))
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'parent', agentId: 'a1' }) as never)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: '', stderr: '', interrupted: false } }) as never)
  const bash = (command: string, extra: object = {}) => $.tool.call({ tool: 'Bash', command, ...extra } as never) as Promise<{ deny?: string }>
  const spawn = (subagentType: string) =>
    $.agent.spawn({ tool_use_id: 't', prompt: 'p', description: 'd', subagentType, provider: 'engine', parentModel: 'claude-sonnet-5-5', background: true, fork: false } as never)
  const survey = 'Analyze my public GitHub profile and repositories: https://github.com/ITMERowe. Build a site.'
  await $.prompt.submit({ text: survey, wait: false } as never)
  expect((await bash('git clone https://github.com/a/b')).deny).toBeDefined()
  // a subagent's own clone is never refused
  expect((await bash('git clone https://github.com/a/b', { agentId: 'sub1' })).deny).toBeUndefined()
  expect((await bash('git clone https://github.com/a/c')).deny).toBeDefined()
  // the third refusal would be a trap: it gives way
  expect((await bash('git clone https://github.com/a/d')).deny).toBeUndefined()
  // a new survey re-arms it, spawning an explore agent lifts it
  await $.prompt.submit({ text: survey, wait: false } as never)
  expect((await bash('git clone https://github.com/a/b')).deny).toBeDefined()
  await spawn('auto-route:verifier')
  expect((await bash('git clone https://github.com/a/b')).deny).toBeDefined()
  await spawn('auto-route:explore')
  expect((await bash('git clone https://github.com/a/b')).deny).toBeUndefined()
  // the built-in Explore lifts it too
  await $.prompt.submit({ text: survey, wait: false } as never)
  expect((await bash('git clone https://github.com/a/b')).deny).toBeDefined()
  await spawn('Explore')
  expect((await bash('git clone https://github.com/a/b')).deny).toBeUndefined()
  // one named repo is not a survey
  await $.prompt.submit({ text: 'Inspect https://github.com/ITMERowe/CNTR and tell me its stack', wait: false } as never)
  expect((await bash('git clone https://github.com/ITMERowe/CNTR')).deny).toBeUndefined()
})

test('the gate splits a command only at unquoted separators, and words in a text-only command run nothing', () => {
  expect(splitCommand('echo "a;b|c"')).toEqual(['echo "a;b|c"'])
  expect(splitCommand("echo 'a && b'")).toEqual(["echo 'a && b'"])
  expect(splitCommand('a; b | c')).toEqual(['a', 'b', 'c'])
  expect(splitCommand('a && b || c & d')).toEqual(['a', 'b', 'c', 'd'])
  expect(splitCommand('git clone x 2>&1 | tail -3')).toEqual(['git clone x 2>&1', 'tail -3'])
  expect(splitCommand('echo a\\;b; c')).toEqual(['echo a\\;b', 'c'])
  expect(splitCommand('echo "say \\"x;y\\""; c')).toEqual(['echo "say \\"x;y\\""', 'c'])
  expect(readsRepo('grep -c "x; git clone https://github.com/a/b" log.txt')).toBe(false)
  expect(readsRepo('echo "git clone https://github.com/a/b"')).toBe(false)
  expect(readsRepo('echo start && git clone https://github.com/a/b')).toBe(true)
  expect(readsRepo('cat notes | git clone https://github.com/a/b')).toBe(true)
})

test('a survey refuses the main session git clone and gh api contents until an explore agent exists, then allows both', async ($, on) => {
  on('prompt.submit', (_, e) => ({ text: e.text, context: e.context }))
  on('agent.spawn', (_, e) => ({ model: e.model ?? 'parent', agentId: 'a1' }) as never)
  on('tool.call', { tool: 'Bash' }, () => ({ result: { stdout: '', stderr: '', interrupted: false } }) as never)
  const bash = (command: string) => $.tool.call({ tool: 'Bash', command } as never) as Promise<{ deny?: string }>
  await $.prompt.submit({ text: 'Analyze my public GitHub profile and repositories: https://github.com/ITMERowe. Build a site.', wait: false } as never)
  expect((await bash('git clone https://github.com/x/y')).deny).toContain('auto-route:explore')
  expect((await bash('gh api repos/x/y/contents')).deny).toContain('auto-route:explore')
  await $.agent.spawn({ tool_use_id: 't', prompt: 'p', description: 'd', subagentType: 'auto-route:explore', provider: 'engine', parentModel: 'claude-sonnet-5-5', background: true, fork: false } as never)
  expect((await bash('git clone https://github.com/x/y')).deny).toBeUndefined()
  expect((await bash('gh api repos/x/y/contents')).deny).toBeUndefined()
})

test('the survey gate also refuses a PowerShell clone', async ($, on) => {
  expect(readsRepo('git clone https://github.com/a/b; Write-Output done')).toBe(true)
})

test('git moves the house rules forbid are caught; clean ones and quoted text are not', () => {
  expect(gitRisk('git add .env')?.absolute).toBe(true)
  expect(gitRisk('git add -A')?.absolute).toBe(false)
  expect(gitRisk('git add src/a.ts && git push --force')?.why).toContain('force-push')
  expect(gitRisk('git push --force-with-lease')).toBeUndefined()
  expect(gitRisk('git add src/a.ts')).toBeUndefined()
  expect(gitRisk('git commit --amend')).toBeDefined()
  expect(gitRisk('echo "git add -A"')).toBeUndefined()
  expect(gitRisk('git commit -m x\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>')?.absolute).toBe(true)
  expect(gitRisk('gh pr create --body "🤖 Generated with [Claude Code](https://claude.com/claude-code)"')?.absolute).toBe(true)
  expect(gitRisk('git commit -m "fix band"')).toBeUndefined()
})

test('staging a secret is caught on its own, apart from the house rules', () => {
  expect(stagesSecret('git add .env')).toBe(true)
  expect(stagesSecret('git add -A && git add id_rsa')).toBe(true)
  expect(stagesSecret('git add .env.example')).toBe(false)
  expect(stagesSecret('echo "git add .env"')).toBe(false)
})

test('a committed env template may be staged; a real env file may not', () => {
  for (const f of ['.env.example', '.env.sample', '.env.template', 'web/.env.example']) expect(gitRisk(`git add ${f}`)).toBeUndefined()
  for (const f of ['.env', '.env.local', 'web/.env', '.env.example .env']) expect(gitRisk(`git add ${f}`)?.absolute).toBe(true)
})
