import type { Register } from 'claude-code'
import { finishRules, HOUSE } from './house.ts'

// One short section goes into the main session's system prompt, each agent is pinned to its model at spawn,
// and a multi-repo survey (and, with house rules on, a risky git move) is gated at the tool call.

// The agents ship in this plugin's agents/ folder, so Claude Code names them `auto-route:<file>`.
const A = (name: string) => `auto-route:${name}`

// Each agent's model. A plugin agent's own `model:` is not applied to a background run, so a Haiku agent ran on Sonnet
// (the V4 test: explore on Sonnet, 48% of the limit): agent.spawn sets it from here.
export const ROUTES = new Map([
  [A('fable'), 'fable'],
  [A('reviewer'), 'opus'],
  [A('heavy'), 'opus'],
  [A('reader'), 'haiku'],
  [A('explore'), 'haiku'],
  [A('verifier'), 'haiku'],
])

// Reply shape and "say what you did not check" are left to caveman and ponytail, which own them.
export const RULES = `Do small reads and edits yourself. Use a subagent only for broad searches across many files, long build/test output, long documents, hard debugging or risky diffs, and only the conclusion comes back.
To check a UI, look at one desktop and one phone screenshot, once; look again only after fixing something they showed.
Use the fewest tool calls that finish the job.`

/** The done-check beside this module, as a path from the module's file: URL (`file:///C:/a%20b/x.ts` gives `C:/a b/done-check.mjs`). */
// A hooks module may not import node:url, so the URL is taken apart by hand.
// shortcut: a UNC file://host/ URL loses its host; upgrade if the plugin is ever loaded from a network share.
export const doneCheckPath = (moduleUrl: string): string =>
  decodeURIComponent(moduleUrl.replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/[^/]*$/, 'done-check.mjs'))

// A short question, even one that names a URL, asks about work: it does not order a survey.
const QUESTION_START = /^\s*(what|which|who|why|how|when|where|is|are|does|do|did|can|could|should|would|will|explain)\b/i
// "Can you add tests?" is a polite order, not a question.
const REQUEST = /^\s*(can|could|would|will)\s+you\b/i
const asksOnly = (text: string): boolean => text.length <= 400 && !REQUEST.test(text) && (QUESTION_START.test(text) || /\?\s*$/.test(text))

// A survey of repos or a profile, as opposed to a targeted question about one codebase.
const SURVEY = /github\.com\/[\w-]+|\b(inspect|analy[sz]e|survey|examine|investigate)\b.{0,50}\b(repos?|repositor(y|ies)|profile|codebase)\b/i

// A survey of a whole profile or several repos (not one named repo): the main session must not read these itself.
const MANY = /\b(repos|repositories|profile)\b|github\.com\/[\w-]+\/?(?=[\s)\].,"']|$)/i
// Cloning, or fetching repo files over the API: the first step of reading a repo yourself.
const CLONE = /\b(git\s+clone|gh\s+repo\s+clone)\b|raw\.githubusercontent\.com|(api\.github\.com\/|\bgh\s+api\s+\/?)repos\/[^\s"']+\/(contents|git\/trees|readme)/i

/** True when a prompt asks for a survey of several repos, and so gates the main session's own reading. */
export const isSurvey = (text: string): boolean => !asksOnly(text) && SURVEY.test(text) && MANY.test(text)

/** A shell command split at unquoted `;`, `|`, `&`, `&&`, `||` and newlines; quoted text and `2>&1` stay whole. */
export const splitCommand = (command: string): string[] => {
  const parts: string[] = []
  let cur = ''
  let quote = ''
  for (let i = 0; i < command.length; i++) {
    const c = command.charAt(i)
    if (c === '\\' && quote !== "'") { cur += c + (command[++i] ?? ''); continue }
    if (quote) { if (c === quote) quote = '' }
    else if (c === '"' || c === "'") quote = c
    else if (/[;|\n]/.test(c) || (c === '&' && command[i - 1] !== '>' && command[i + 1] !== '>')) { parts.push(cur); cur = ''; continue }
    cur += c
  }
  return [...parts, cur].map(s => s.trim()).filter(Boolean)
}

// A command that only prints or searches text runs nothing it names: `grep "git clone" log` reads no repo.
// shortcut: `echo "git clone x" | sh` slips through; the gate guides a cooperative model, it is no sandbox.
const TEXT_ONLY = /^(echo|printf|grep|egrep|rg|findstr|select-string|write-(output|host))\b/i

/** True for a Bash command that clones a repo or fetches its files. */
export const readsRepo = (command: string): boolean => splitCommand(command).some(c => !TEXT_ONLY.test(c) && CLONE.test(c))

// Build, test and install tools: long logs, mostly noise, re-read on every later call. A command that also reads a file is left whole.
const NOISY = /^(npm|pnpm|yarn|npx|bun|dotnet|cargo|go\s+(build|test|vet)|make|gradlew?|mvn|tsc|eslint|vitest|jest|pytest|pip3?\s+install)\b/i
const READS = /^(cat|type|get-content|gc|sed|head|tail|less|more|git\s+(diff|show|log|blame))\b/i
const ERROR_LINE = /\b(error|errors|fail(ed|ure|ures)?|exception|panic|traceback|warn(ing)?)\b|ERR!|✗|×/i
const KEEP_LINES = 120
const TAIL = 80

/** True for a build, test or install command whose output may be trimmed. */
export const isNoisy = (command: string): boolean => {
  // `(npm ci ...` and `BASE_PATH=/sub npm run ...` start with the tool once the group and env prefixes are dropped.
  const parts = splitCommand(command).map(c => c.replace(/^[(\s]*(\w+=\S*\s+)*/, ''))
  return parts.some(c => NOISY.test(c)) && !parts.some(c => READS.test(c))
}

/** Output over KEEP_LINES lines keeps its last TAIL lines and up to 40 earlier error or warning lines. */
export const trimOutput = (text: string): string => {
  const lines = text.split('\n')
  if (lines.length <= KEEP_LINES) return text
  const cut = lines.slice(0, -TAIL)
  const flagged = cut.filter(l => ERROR_LINE.test(l)).slice(0, 40)
  return [`[auto-route: ${cut.length} earlier lines cut, ${flagged.length} error or warning lines kept]`, ...flagged, '[...]', ...lines.slice(-TAIL)].join('\n')
}

// Git moves the house rules forbid unless the user asked. A secret never goes through; the rest is refused once per exact command,
// so the model must stop and either ask or, when the user already asked, rerun it.
const SECRET_ADD = /\bgit\s+add\b.*(\.env(?!\.(example|sample|template)\b)\b|\.(pem|key|p12)\b|credentials|id_rsa)/i

/** True for a command that stages a secret file: refused with or without the house rules. */
export const stagesSecret = (command: string): boolean => splitCommand(command).some(c => !TEXT_ONLY.test(c) && SECRET_ADD.test(c))

const GIT_RISK: [RegExp, string, boolean][] = [
  [/co-authored-by:.*(claude|anthropic)|generated with \[?claude/i, 'Claude attribution in a commit or PR: leave out the Co-Authored-By and "Generated with" lines', true],
  // A committed template (.env.example, .env.sample, .env.template) holds no secret; .env and .env.local do.
  [SECRET_ADD, 'staging a secret file: never commit secrets', true],
  [/\bgit\s+add\b.*(\s-A\b|\s--all\b|\s\.(\s|$))/, 'git add -A or .: stage files by name', false],
  [/\bgit\s+push\b.*(\s-f\b|--force(?!-))/, 'force-push: use --force-with-lease, and only when asked', false],
  [/\bgit\s+(rm\b|branch\s+-D\b|rebase\b|commit\b.*--amend)/, 'rewriting history or deleting files or branches', false],
]

/** The house rule a git command breaks, with whether it is absolute; undefined for a clean command. */
export const gitRisk = (command: string): { why: string; absolute: boolean } | undefined => {
  for (const c of splitCommand(command).filter(c => !TEXT_ONLY.test(c)))
    for (const [re, why, absolute] of GIT_RISK) if (re.test(c)) return { why, absolute }
}

export const register: Register = (on, options) => {
  // A survey the model answered by cloning and reading every repo itself ran in V3 and V6 despite the note, so the note is enforced:
  // until an explore agent has been spawned, the main session's clone or raw-file fetch is refused. It gives way after 2 refusals.
  let gated = false
  let refused = 0

  // Any explore agent lifts the gate, the built-in `Explore` too. A model the caller named wins; a fork always inherits.
  on('agent.spawn', (_, e, next) => {
    if (/explore$/i.test(e.subagentType)) gated = false
    const model = ROUTES.get(e.subagentType)
    return next(model && !e.model && !e.fork ? { ...e, model } : e)
  })

  // The section goes to the session that can delegate: a subagent's request offers no Agent tool.
  on('prompt.compose', async ($, e, next) => {
    const r = await next(e)
    if (!e.tools.includes('Agent')) return r
    return {
      sections: [
        ...r.sections.filter(s => s.id !== 'auto-route:routing' && s.id !== 'auto-route:house' && s.id !== 'auto-route:finish'),
        { id: 'auto-route:routing', text: RULES, scope: 'session' },
        { id: 'auto-route:finish', text: finishRules(doneCheckPath(import.meta.url)), scope: 'session' },
        ...(options.houseRules === 'on'
          ? [{ id: 'auto-route:house', text: HOUSE, scope: 'session' as const }]
          : []),
      ],
    }
  })
  on('prompt.submit', ($, e, next) => {
    // Slash commands and prompts the person did not type carry their own instructions.
    if (e.command || e.isMeta) return next(e)
    gated = isSurvey(e.text)
    refused = 0
    return next(e)
  })
  // Subagent calls carry an agentId; the main session's do not.
  const DENY = 'auto-route: this is a survey of several repos. Spawn one `auto-route:explore` agent per ~3 repos (at most 3) now, in one message, with model "haiku" and the repo URLs; they clone and read, you do not. Then continue with work that does not need their reports.'
  for (const tool of ['Bash', 'PowerShell'])
    on('tool.call', { tool }, ($, e, next) => {
      if (!gated || e.agentId || !readsRepo(e.command) || ++refused > 2) return next(e)
      return { deny: DENY }
    })
  for (const tool of ['Bash', 'PowerShell'])
    on('tool.call', { tool }, ($, e, next) => (stagesSecret(e.command) ? { deny: 'auto-route: staging a secret file: never commit secrets.' } : next(e)))
  // The git hygiene rules are enforced here rather than asked for in the prompt, so they hold with the house rules on.
  const warned = new Set<string>()
  if (options.houseRules === 'on')
    for (const tool of ['Bash', 'PowerShell'])
      on('tool.call', { tool }, ($, e, next) => {
        const risk = gitRisk(e.command)
        if (!risk || (!risk.absolute && warned.has(e.command))) return next(e)
        warned.add(e.command)
        return { deny: `auto-route: ${risk.why}.${risk.absolute ? '' : ' Run it only if the user asked; if they did, run the same command again.'}` }
      })
  // Long build and test logs are trimmed before any session sees them; the hook can rewrite a result (probed live, 0.9.0).
  for (const tool of ['Bash', 'PowerShell'])
    on('tool.call', { tool }, async ($, e, next) => {
      const r = await next(e)
      const res = (r as { result?: { stdout?: unknown; stderr?: unknown } }).result
      if (!res || typeof res !== 'object' || !isNoisy(e.command)) return r
      const trim = (v: unknown) => (typeof v === 'string' ? trimOutput(v) : v)
      return { ...r, result: { ...res, stdout: trim(res.stdout), stderr: trim(res.stderr) } } as typeof r
    })
  on('tool.call', { tool: 'WebFetch' }, ($, e, next) => {
    if (!gated || e.agentId || !readsRepo(String(e.url)) || ++refused > 2) return next(e)
    return { deny: DENY }
  })
}
