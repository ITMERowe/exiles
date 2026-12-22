# Changelog

Code changes, newest first: each file and section, what changed and why.

## 2026-12-22
### hideout 3.6.3: prices for Opus 5.6, Sonnet 5.6 and Fable 5.2
- `plugins/hideout/hooks/register.tsx`, `hooks/cost.test.ts`, `.claude-plugin/plugin.json`: price rows and tests for the three models. Why: they fell through to older rows, so Opus 5.6 showed at $5/$25 instead of $4/$20, Sonnet 5.6 cache reads at twice their price and Fable 5.2 at $10/$50 instead of $8/$40.

### auto-route 0.10.0: Opus 5.6 and Sonnet 5.6
- `agents/heavy.md`, `README.md`: `heavy` runs at high effort, not xhigh. Why: on Opus 5.6, Artificial Analysis figures (as reported by Digital Applied) put xhigh at $3.35 a task against $2.12 for high, for 62.0 against 61.2 points. Not benchmarked here.
- `README.md`: a note on the aliases and on low effort for a Sonnet 5.6 main session. Why: Anthropic reports about 10% more cost than Sonnet 5.5 in Claude Code at the default effort.

## 2026-12-08
### auto-route 0.10.0: fewer screenshots
- `hooks/register.ts`, `README.md`: one routing line on UI screenshots. Why: in the bench they added about 14% of the main session's new tokens with no visible gain in design score. Not benchmarked yet.

### Benchmark: two runs in one report
- `docs/BENCHMARK.md`, `docs/results.svg`, `README.md`: the 3 December and 7 December benches side by side; the headline is the range for 0.9.0 (45% and 17%), and four charts show cost per build and quality points per dollar for each bench. Why: the 45% saving did not repeat.

## 2026-12-07
### auto-route 0.10.0: finish rules and done-check always on
- `hooks/register.ts`, `README.md`: the routing rule also allows a subagent for long documents, hard debugging and risky diffs. Why: it said "only" searches and build output, which contradicted what the reader, heavy and reviewer agents are for.
- `skills/route-check/SKILL.md`: the survey gate described as the code behaves.
- `hooks/house.ts`: the finish rule now says where the "Not verified" section goes (HANDOFF.md, else README) and writes it before the done-check. Why: the done-check fails unless the section is in one of those files.
- `plugins/auto-route/hooks/done-check.mjs`: new checks for stand-in text, empty slots, empty image frames in built HTML, references to missing files and README scripts that do not exist; asks for a "Not verified" section in place of a HANDOFF.md file. Why: bench sites shipped empty image boxes and none listed what was not verified.
- `hooks/house.ts`, `hooks/register.ts`: two finish lines and the secret-staging block no longer need `houseRules`; the same lines left the house rules. Why: the bench ran with `houseRules` off, so none of it ran.
- `hooks/*.test.*`, `README.md`, `.claude-plugin/plugin.json`: tests, docs, 0.10.0.

## 2026-12-04
### hideout 3.6.2: unticked plan steps send the turn back once
- `plugins/hideout/hooks/register.tsx`: a `classic.Stop` hook. When the main session would end its turn with plan steps still pending, it blocks once, naming them, and asks the model to tick the done ones with `update_plan` or say why they are open. The step in progress is left out (the app ticks it); `stop_hook_active` keeps it to one block a turn. Why: models finished every step but never ticked them, so the panel showed done work as planned.
- `hooks/plan.test.ts`: a test for the block, the second stop and a fully ticked plan; hideout 63 pass. `.claude-plugin/plugin.json`: 3.6.2.

## 2026-12-04
### hideout 3.6.1: turn end ticks the step in progress
- `plugins/hideout/hooks/register.tsx`: when a main-session turn ends with its answer, the task in progress is marked completed, as the app's own list does; pending steps stay planned. Why: a model that forgot its last `update_plan` left the panel showing a finished step as Running.
- `hooks/plan.test.ts`: a test for it; hideout 62 pass. `.claude-plugin/plugin.json`: 3.6.1.

## 2026-12-04
### hideout 3.6.0: CLI panel matches the desktop, pixel crabs, two fixes
- `plugins/hideout/hooks/register.tsx`: the terminal panel is the desktop's layout in text: a crew card and a skills card (side by side from 70 columns), every section folds, Finished shows its newest 30 with `+N more`, agent rows have a `▸ N` tool-call toggle, tasks have a bar. Shared helpers (`isOpen`, `toggleRow`, `byWho`, `tasksIn`) moved out of the desktop branch.
- Same file, flightdeck-style look: segmented `▰▱` bars, a timeline lane per agent (`━` while it ran), coloured card titles, and pixel crabs drawn with half blocks in each model's tint, only while a crab works.
- Same file, fix: a `turn.step` landing after `turn.complete` reset a finished subagent to Running; the step now keeps the end if its turn ended after it began.
- Same file, fix: the band stored the usage windows while drawing, which the engine denies ("ui.render hook skipped ... state.set"); it now uses them locally and `session.measure` stores them.
- `hooks/fold.test.ts`, `cost.test.ts`, `band.test.tsx`: a test for each; hideout 61 pass. `.claude-plugin/plugin.json`: 3.6.0.

## 2026-12-03
### auto-route 0.9.0: trimmed build logs, agents sized to the survey
- `plugins/auto-route/hooks/register.ts`: a `tool.call` hook on Bash and PowerShell, in every session, trims the output of build, test and install commands (`npm`, `npx`, `pnpm`, `yarn`, `bun`, `dotnet`, `cargo`, `go build|test|vet`, `make`, `gradle`, `mvn`, `tsc`, `eslint`, `vitest`, `jest`, `pytest`, `pip install`) over 120 lines to the last 80 lines plus up to 40 earlier error or warning lines, with a one-line marker. The tool is matched after a leading `(` and `VAR=value` prefixes. A command that also reads a file (`cat`, `sed`, `head`, `git diff|show|log`, ...) is left whole. Why: cost tracks cached context re-read (r = 0.93 in the 2026-12-03 bench), and every log line is re-read on every later call; a live probe confirmed a plugin hook can rewrite a tool result.
- A sleep-polling block was tried and dropped: in two bench runs the main session slept while waiting for its explore agents, a refusal per sleep added 3–5 turns, and the variants slipped past a once-per-command refusal.
- Same file: the survey gate's refusal asks for one explore agent per ~3 repos (at most 3), not "up to 3". Why: every run spawned 3 agents whatever the survey's size.
- `hooks/route.test.ts`: two tests (trim rules, and the hook trimming a build but not a log read); 14 pass. `.claude-plugin/plugin.json`: 0.9.0. `README.md`: the trim hook and the agent count.

## 2026-12-03
### hideout 3.5.1: band fills its row
- `plugins/hideout/hooks/register.tsx`: the desktop band's width reserve drops 40 px (the extra gap and padding allowance), so the usage bars run closer to the button instead of leaving empty space on the right.

## 2026-12-03
### hideout 3.5.0: stale-plan nudge
- `plugins/hideout/hooks/register.tsx`: a `classic.PostToolUse` hook counts the main session's tool calls (none with `agent_id`) in the new `planCalls` state; the `update_plan` and `wrap_up` hooks set it back to 0. On the 15th call, with a step in progress and one pending, the call gets one `additionalContext` line: `Plan unchanged for 15 tool calls: if a step is done, call update_plan with advance.` The count only rises between plan changes, so it fires once per change. The tool's own result is untouched; a failing hook falls through to `next(e)`. `types/index.d.ts`: `planCalls`. `README.md`: one line under Tools it adds. `.claude-plugin/plugin.json`: 3.5.0. Why: the task list sat on a done step while the main session worked on. Tests: `plan.test.ts` one test added (14 calls no nudge, 15th nudges once, subagent calls not counted, `update_plan` resets); 58 pass.

## 2026-12-03
### hideout 3.4.2: Available grouped by plugin
- `plugins/hideout/hooks/register.tsx` (`kitRowsOf`, `chipLabel`): unused plugin skills fold into one row per plugin with their count (`caveman · 23`); skills of no plugin stay one row each. Chip text and alt text use `chipLabel`. `fold.test.ts` updated. Why: 71 chips, mostly caveman, superpowers and ponytail skills, buried the rest.

## 2026-12-03
### hideout 3.4.1: pane titled Hideout
- `plugins/hideout/hooks/register.tsx`: the crew pane's title is `Hideout`, not `Agents`; the band button reads `▸ Hideout` when idle, not `▸ crew`; the crew card inside keeps `Agents`. The desktop band row has 2 columns of right padding (and the width reserve grows 16 px) so the button no longer sits on the edge. `.claude-plugin/plugin.json`: 3.4.1.

## 2026-12-03
### auto-route 0.8.0, hideout 3.4.0: a skill each
- `plugins/auto-route/skills/route-check/SKILL.md`: says which agent and model a task goes to, from the `ROUTES` pins and the survey gate. `plugins/hideout/skills/crew-legend/SKILL.md`: explains the band and crew panel. Versions bumped. Why: the desktop app's Skills filter lists only plugins that ship a skill, so neither plugin showed there.
- `plugins/hideout/hooks/register.tsx`: the Skills & plugins card lists every plugin the session loaded (engine state `plugins`: user, project, local, managed, `--plugin-dir`; built-in, disabled and failed ones left out; settings `enabledPlugins` only where the host serves no list) and every skill the model is offered (`$.session.usage({ breakdown: 'summary' })` skill listing: plugin, `~/.claude/skills`, project `.claude/skills`, MCP, synced; built-in left out), refreshed at SessionStart and each prompt (`refreshKit`, new `skills` state). Active ones keep their cards, used ones their chips; ones not used yet sit dimmed under an `Available` section that starts folded past 8, on desktop and terminal alike (`folded`/`fold` moved out of the desktop branch). A plugin's namesake skill (`p:p`) is not listed twice. `types/index.d.ts`: `skills`. Why: the card showed only what had been used so far plus settings plugins. Tests: `fold.test.ts` one test added; 57 pass. Gap: skills past the listing's token budget are not in it.
- `plugins/hideout/hooks/register.tsx`, design: the 4 px bar shows only on a running agent that reports steps; every other row is 44 px, not 58 (`RowSpec.fill` null, `ROW_FLAT_H`, `barOf`, rows carry their own height). Stats drop whole trailing ` · ` figures to fit (`fitSegs`), never half a number. The main row's step takes its whole line; its numbers move to the last line beside the last action. Live dots, task marks and kind glyphs mix toward ink in light mode (`ink`, `--mix` 72% light, 100% dark); the `+` of `N more` is the muted grey class. `TOGGLE_W` 56 (the toggle draws `▸ N`). An agent's live step leads its second line, only while running. Alt text reads what is drawn: the main row adds working or idle and its figures, an agent row its tag, step, model and figures (`agentSpec`), an active skill who used it and how often (`kitSub`, which also drops `now ·`). The tavern's slates are gone; its alt text still counts who is out. `skills/crew-legend/SKILL.md`: bar, main row and tavern lines match. Tests: `fold.test.ts` task height 44, `register.test.ts` live dot colour; 57 pass. Not seen on screen.

## 2026-12-03 (uncommitted)
### hideout 3.3.0: clearer panel and band
- `plugins/hideout/hooks/register.tsx`: the desktop main row shows session totals (`ctx N% · ≈$X · Nk tokens · m:ss`; main context from the new `Split.context`, set in `addRequest`); the usage pill reads `N% left` and the reset `↻ ...`; the agent bar is progress only (grey context fallback removed) and the duplicate context tokens are gone; rows with no tier take `modelTint` and the bare type (`bareType`, `lookOf`); tasks are one-line `callSvg` rows (`taskSvg`, `TASK_TINT`, `taskCalls` deleted, so task call lists are gone); the Agents count is agents only; the crew button reads `▸ N running` or `▸ crew`; the flow row drops its percent; the tavern slate shows from one agent out. `types/index.d.ts`: `Split.context`. `.claude-plugin/plugin.json`: 3.3.0. Why: the panel and band repeated numbers, hid main-session context on desktop and gave auto-route rows an empty grey bar. Tests: `fold.test.ts` and `register.test.ts` updated, one test added; 56 pass. Not seen on screen; the `% left` pill overflows at 220 px band width.
### auto-route 0.7.0: one short prompt section, every agent pinned, no keyword notes
- `plugins/auto-route/hooks/register.ts`: the `node:url` import is gone; the done-check path is cut from `import.meta.url` by hand (`doneCheckPath`, Windows `file:///C:/` and POSIX), so `claude plugin validate` passes and `route.test.ts` loads again. `RULES`, `RULES_LITE` and the routing table are replaced by one two-line section (small work stays here, a subagent only for broad searches or long build/test output, fewest tool calls); reply shape and "say what you did not check" are left to caveman and ponytail, and the "never switch /model" line is gone. Removed: the per-prompt row and skill notes (`routeFor`, `isReadOnly`, `routeNote`, `SKILLS`, `skillsFor`), the survey checklist note, and the question model switch (`isQuestion`, `modelFor`, the classify call and the `turn.*` hooks). `ROUTES` is now an agent-to-model map and `agent.spawn` pins every agent to it (heavy and reviewer opus, fable fable, the rest haiku), still not over a model the caller named or a fork. The survey gate lifts on any agent type ending in `explore` (the built-in `Explore` too). The git gate lets `git add .env.example`, `.env.sample` and `.env.template` through; `.env` and `.env.local` are still refused. Why: the table, notes and switch cost context on every session and prompt for routing the agent descriptions already give.
- `plugins/auto-route/agents/`: `editor.md` deleted; `searcher.md` merged into `explore.md` (description covers "where is X", "what calls Y"); the "ponytail way" blocks are gone from `heavy.md`, `fable.md` and `reviewer.md` (ponytail owns them). `hooks/agents.test.mjs`: 6 agents.
- `plugins/auto-route/.claude-plugin/plugin.json`: 0.7.0, `haikuUpTo` and `sonnetUpTo` removed, new description. `.claude-plugin/marketplace.json`, `README.md`, `plugins/auto-route/README.md`: describe the section, six agents and the gate; the question-switch and keyword-note text is gone.
- `plugins/auto-route/hooks/route.test.ts`: tests for removed code deleted; kept the section id, model pin, survey gate and git tests; added the section length and text, the house section's done-check path, `doneCheckPath`, the built-in `Explore` lifting the gate, and the env-template cases. Tests: `claude plugin test` 12 pass; `node --test` on the `.test.mjs` files passes.

## 2026-12-02 (uncommitted)
### auto-route: route.test.ts syntax fix
- `plugins/auto-route/hooks/route.test.ts` (line 246): the Co-Authored-By test held a raw line break inside a single-quoted string ("Unterminated string literal"); now `\n\n`. Why: the file did not parse. Still cannot load under `claude plugin test` ("cannot import node:url", known). hideout 55 pass; `agents.test.mjs` and `done-check.test.mjs` 5 pass.

## 2026-11-25
### auto-route 0.6.1: no Claude attribution in commits or PRs
- `plugins/auto-route/hooks/register.ts` (`GIT_RISK`): a command carrying a `Co-Authored-By` line naming Claude or Anthropic, or a "Generated with [Claude Code]" line, is refused outright (with `houseRules: on`, same gate as the other git rules). `hooks/house.ts`: one rule line. `.claude-plugin/plugin.json`: 0.6.1. Why: the trailer makes Claude a contributor on GitHub. Test added to `route.test.ts`, spot-checked with node.
## 2026-11-25 (uncommitted)
### hideout 3.2.0: band and agents panel always on
- `plugins/hideout/hooks/register.tsx`: the panel opens with every session again; the band is drawn even before a plan or usage window exists (the early return that hid it is gone; with nothing to show it is the crew button alone) and asks the session for the plan's usage windows when it has none, so the 7D/5H row is there from the start; the `autoOpen` option and its `any` branch are removed. `.claude-plugin/plugin.json`: `userConfig` removed, version 3.2.0. `README.md`: Settings section replaced by "Always on". Why: the band and panel should be there like ponytail's band, not appear only after a plan. Tests: hideout 55 pass; the empty band was not looked at on screen.

## 2026-11-24 (uncommitted)
### auto-route and hideout: advisor fixes
- `plugins/auto-route/hooks/register.ts`: the survey gate also covers the `PowerShell` tool; "can/could/would/will you ..." is an order, not a question (`REQUEST`); the reviewer row needs a review/audit verb next to a risky noun ("add a login page" no longer goes to a reviewer); the editor row has no keyword test (the table lists it, the read-size rule picks it); `isSurvey` tests the explore row directly; the double space in the row note is gone; `modelFor` takes the session model and only switches to a cheaper family; `haikuUpTo` defaults to 0 (never measured); the house section needs `houseRules: on`. Why: the Windows PowerShell tool bypassed the gate, and the keyword rows contradicted the "writing code stays here" rule.
- `plugins/auto-route/.claude-plugin/plugin.json`, `README.md`: new `houseRules` option (off), `haikuUpTo` default 0, seed hook and `seed/` removed (`auto-route:explore` already ships), README says eight agents and the ~20k-token rule.
- `plugins/hideout/hooks/register.tsx`: `HOUSE_RULES` and `routeModel` removed (a UI plugin set no models and forced progress calls); PowerShell calls are recorded like Bash; the panel no longer opens unconditionally, so `autoOpen` works as documented. `rules.test.ts` removed.
- `plugins/auto-route/hooks/register.ts` (`gitRisk`, new `tool.call` gate on Bash and PowerShell, only with `houseRules: on`), `house.ts`: staging secrets is refused outright; `git add -A`/`.`, force-push (not `--force-with-lease`), `git rm`, `branch -D`, rebase and `--amend` are refused once per exact command, so the model must ask or rerun. The three matching prose lines in the house rules shrink to one. Why: checkable rules belong in a hook, not the prompt (delegation held 3 of 3 with a hook, 2 of 4 as a rule). Test added to `route.test.ts`, spot-checked with node.
- `.gitignore`: unit tests (`*.test.ts`, `*.test.tsx`) are no longer ignored. Tests: `route.test.ts` updated and extended; hideout 55 pass; `agents.test.mjs` and `done-check.test.mjs` pass; `route.test.ts` cannot load under `claude plugin test` ("cannot import node:url", same before the change), so its cases were spot-checked with node.

## 2026-11-23 (uncommitted)
### auto-route: house rules built into the plugin and slimmed
- `plugins/auto-route/hooks/house.ts` (new): the house rules as one short string (`HOUSE`, `houseRules(doneCheck)`), replacing `rules/adhd.md`, `rules/adhd-words.md`, `rules/workflow.md` and `hooks/adhd.mjs` (all deleted). Slimmed so nothing clashes with other plugins or the app: the word-level voice rules (caveman owns them, so the caveman-detection code is gone), the "invoke the code-style skill" and answer-ownership lines (ponytail owns them), the task-list line (the app owns it), and the `Next:/Not checked:` ending (ponytail's ending already covers it) are removed.
- `plugins/auto-route/hooks/register.ts` (`prompt.compose`): adds an `auto-route:house` section next to `auto-route:routing`, main session only (no Agent tool, no section), done-check path filled in from `import.meta.url`. Why: one mechanism for all rules, no Node process or file reads at session start, and subagents no longer pay for them.
- `plugins/auto-route/hooks/seed.json`: the `adhd.mjs` SessionStart entry is removed; `seed.mjs` comment and `README.md` updated. `hooks/route.test.ts`: the compose test expects the house section and a real done-check path.

## 2026-11-16 (uncommitted)
### auto-route 0.5.10: delegate by read size, one-call done-check, two silent defects fixed
- `plugins/auto-route/hooks/register.ts` (`RULES`, `RULES_LITE`): delegation is by read size: work large to read and small to report goes to subagents (a survey of two or more repos always does), under ~20k tokens stays here, and writing code, a build or dependent steps stay in the main session with no helper; every subagent brief carries a call budget of about 10 calls. Why: on the desktop-app build (Test 2) every helper or gate design cost more than plain Claude Code (0.5.9 $3.04 vs plain $2.10, both 31 points), and the 0.5.10-exp.1 rules that keep builds in the main session were the cheapest on the portfolio task ($0.74) and near plain on the build (V13 $2.42, 32 points, no helpers spawned). The 0.5.9 survey gate is unchanged. No late-phase or editor gate exists on main (the 0.6.0 gates were never merged), so there was nothing to remove.
- Same file (`splitCommand`, `readsRepo`): the gate splits a command at `;`, `|`, `&`, `&&`, `||` and newlines only outside quotes (and keeps `2>&1` whole), and a part that only prints or searches text (`echo`, `grep`, `rg`, `findstr`, `Select-String`, ...) no longer counts as reading a repo. Why: the 0.6.0-exp.3 gate split at `;` and `|` inside quotes and refused its author's own analysis command; matching words, not commands, refused `grep "git clone" log` the same way.
- `plugins/auto-route/hooks/done-check.mjs` (new): one script, one call, run before a build's final message: checks `HANDOFF.md` and a README exist, a site URL or base path in a framework config (Astro, Vite, Next, Nuxt, SvelteKit, Docusaurus, Remix, Gatsby) is read from the environment, and no placeholder image (file or placeholder service URL) ships; exits 1 with one `done-check: FAIL <file:line>` line per miss. Why: the cheapest run (V8, 27 points) lost points on a hard-coded site URL, placeholder images and a thin README; the prose done-check of 0.5.10-exp.3 was followed but came with 37 main calls instead of 16, so the check is now a single command.
- `plugins/auto-route/rules/workflow.md`: one line runs the done-check by absolute path; the code-style line says to invoke the style skill only when its rules are not already in context (ponytail injects them at session start, so the extra Skill load cost a call and about 900 tokens); the rest is reworded shorter with every rule kept, and two lines that repeated the ADHD rules (security warnings and files in full sentences) are gone. `rules/adhd.md`: the two destructive/irreversible lines merged into one. `hooks/adhd.mjs`: fills in the done-check path (forward slashes, so bash and PowerShell both run it). Startup text from auto-route and hideout: 8,470 to 8,203 characters (about 2,118 to 2,051 tokens), with the new rules included.
- `plugins/auto-route/agents/editor.md`, `explore.md`, `reader.md`, `searcher.md`, `verifier.md`: a call budget (15, 8, 6, 8, 6 calls) after which the agent reports what is done and what is left. Why: helpers of 29-41 calls cost more than the work they took over.
- `plugins/auto-route/seed/agents/Explore.md`: the description no longer holds `broad: "medium"`, the unquoted colon that made the explore frontmatter fail to parse in the $2.47 run (D1); the seed copy still had it, so a fresh install got the broken agent. Found by the new frontmatter lint.
- `plugins/auto-route/hooks/agents.test.mjs`, `done-check.test.mjs` (new, `node --test "plugins/auto-route/hooks/*.test.mjs"`): every agent file's frontmatter is checked with LF and with CRLF endings for unquoted `: ` or ` #` in a value, open quotes and missing fields; the done-check is tested on a passing and a failing project and through its exit code. `hooks/route.test.ts` (local): splitter cases (`echo "a;b|c"` is one part, `a; b | c` three), the gate refusing a main-session `git clone` and `gh api repos/x/y/contents` until an explore agent exists, and the new rule text.
- `plugins/auto-route/README.md`: the done-check. `.claude-plugin/plugin.json`: 0.5.10.

## 2026-11-14 (uncommitted)
### auto-route 0.5.8: the survey rule is enforced, not advised
- `plugins/auto-route/hooks/register.ts` (`isSurvey`, `readsRepo`, new `tool.call` hook on Bash, `prompt.submit`, `agent.spawn`): on a survey of a profile or several repos, the main session's `git clone`, `gh repo clone`, raw.githubusercontent or repo-contents API fetch is refused with a message to spawn up to 3 `auto-route:explore` agents on Haiku; spawning one lifts it, it gives way after 2 refusals, subagent calls (which carry an agentId) and single-repo asks are untouched. Why: V3 and V6 ignored the note and read all 7 repos inline (V6 $1.33, 36 calls, no agent); a reworded note was also ignored in a headless test, while the hook run refused the clone once, spawned 3 Haiku explore agents and finished a 7-repo summary for $0.29.
- `plugins/auto-route/hooks/register.ts` (verification pass): the gate also catches `gh api repos/.../contents`, `.../readme` and `.../git/trees` (the live control run read a repo that way) and a main-session `WebFetch` of the same URLs; a plain question that names a URL ("how many repos does github.com/x have?") no longer counts as a survey. Tests: subagent clone spared, gives way after 2 refusals, lifts on an explore spawn, single repo spared. Verified live in a third headless run (clone refused, 3 Haiku explore agents, summary written, $0.30) and a single-repo control ($0.11, not gated).
### README: v7 baseline statement
- `README.md`: new "Status: v7 baseline" section: auto-route 0.5.9 and hideout 3.0.6 are frozen as the baseline until a non-web project has been tested; the portfolio-task result ($0.89 vs $1.11, quality 32 vs 25 of 35), what produced it, and the limits (one run per version, about 30% run-to-run spread, author-scored quality, non-web and Opus untested). The top of the README carries a headline claim (20% cheaper, a third fewer tokens read, 13 static pages with cited decisions); corrected "0 KB of JavaScript" to 0.6 KB: V7's project filter is a 591-byte inline script on one page, which a count of .js files had missed and the status table lists each figure against plain Claude Code. Every figure is from the usage panels and the built sites: $1.11 vs $0.89, cache read 3.0M vs 2.0M, 1 page and 25.5 KB JS vs 13 pages and 0.6 KB, 0 vs all decisions with file:line. No code changed.

### docs/BENCHMARK.md condensed from the long thesis-style report
- `docs/BENCHMARK.md`: rebuilt from the longer report for GitHub: same data and tables, no Mermaid (its `xychart-beta` support on GitHub is unreliable; the README chart is an SVG) and no repeated prose. Added from the long report: the results chart, a spot-check table, a verdict line per hypothesis, the statement that run 7 is cheaper and higher-scoring than every other scored run, the note that the delegating mean ($1.14) is still above the plain control, and a data-notes block. Corrected the 98% figure: 98.5% counts cache reads and writes together (2.04M + 87k of 2.16M), 94.5% counts reads alone; both are now shown. No code changed.

### docs/BENCHMARK.md rewritten as a report
- `docs/BENCHMARK.md`: now a compact report: abstract, three hypotheses, method (task, conditions, measures, a seven-criterion rubric with 1/3/5 anchors, verification), efficiency and quality tables per run, cost-effectiveness, tests of each hypothesis (cost vs cache read r = 0.94, n = 8; cost vs main calls r = 0.97, n = 6; delegating vs non-delegating runs; prompt rule 2 of 4 vs hook 3 of 3), a table of the seven defects found, threats to validity (n = 1, single unblinded rater, 16% build-to-build spread) and reproduction steps. All figures are from the usage panels and transcripts already gathered; correlations computed from them. Follow-up: the quality table (4.2) is an HTML table so run 6 can be one merged cell, with centred scores, a bold total column, run 7 in bold and a one-line key under it. Follow-up: section 4.3 (points per dollar) is a table with cost, score and the three ranks instead of one line. Sections 4.4 (correlations, token mix) and 4.5 (delegating against non-delegating runs) are tables too. No code changed.

### README: results chart
- `docs/results.svg` (new), `README.md`: the three-cell figures table is replaced by a small-multiples bar chart (cost, tokens read, runs that delegated), gray for plain Claude Code or the prompt rule and blue for auto-route, zero-based bars, direct value labels, light and dark variants through `prefers-color-scheme`, alt text carrying every figure. Rendered and checked in both modes. Follow-up: dropped the colour-key header line (the axis labels name each bar) and the delegation panel (bars of 2 of 4 and 3 of 3 against a different headline read oddly; the 2 of 4 vs 3 of 3 figures stay in the README text), leaving two panels, 620 px wide. No code changed.

### README rewrite, docs/BENCHMARK.md
- `README.md`: restructured for a first-time reader: title and hook, three headline figures (20% cheaper, a third fewer tokens read, delegation 3 of 3 with the hook vs 2 of 4 as a prompt rule), install, what you get, how auto-route saves money, what the test built. The long status, method and limits section moved out; one italic line keeps the caveat (one task, one run per build) and links to the long form.
- `docs/BENCHMARK.md` (new): the task, all runs in one table (plain Claude Code and runs 1-7 with cost, main calls, cache read, Haiku share, quality), why cost follows calls x context (98% of tokens in run 7 were cached context), what each run taught (advice vs enforcement, the CRLF YAML bug that dropped the model setting, report size, the gate), how quality was scored, and the limits. No code changed.

### README: general headline
- `README.md`: the headline is now general: agents cost what they re-read (98% of tokens in the v7 build were cached context: 2.04M read + 87k written vs about 32k output), and delegation is enforced by a hook because the prompt rule was followed in 2 of 4 runs (V4, V5 yes; V6 and a headless test no) and the gate in 3 of 3 (V7 and two headless runs). The table row on JavaScript size is replaced by "1 page rendered by JavaScript vs 13 static pages" because the site will gain three.js and animations. Supersedes the 0.6 KB correction below (the row is gone). No code changed.

### auto-route 0.5.9: explore agent frontmatter parses on a Windows checkout
- `plugins/auto-route/agents/explore.md`: the description no longer contains `broad: "medium" or "very thorough"` (a colon inside an unquoted YAML value); it now reads "Say how broad it should be (medium or very thorough)". Why: on a CRLF checkout (git on Windows) the frontmatter failed to parse ("YAML Parse error: Unexpected token"), and the runtime then drops every field but the name: `model: haiku`, `effort: low` and the tool list (Read, Grep, Glob, Bash). Verified on the exact installed copy: old description fails, new passes. This, not a background-spawn quirk, is the likely root cause of the V4 incident (explore on Sonnet, with ToolSearch and TaskStop in its tool use); the `agent.spawn` hook from 0.5.5 stays as a safety net.

### hideout 3.0.6: ship the state contract again
- `plugins/hideout/types/index.d.ts` tracked again, `.gitignore` no longer ignores `plugins/hideout/types/`, `plugin.json` names it again (3.0.6). Why: 3.0.5 removed the manifest entry to avoid a dangling path, but hideout keeps state under `$.state`, and the validator requires that contract: a clean copy of 3.0.5 failed with 14 undeclared keys. The real mistake was untracking the file in bd54fb1. The runtime loaded hideout either way.

### hideout 3.0.5: manifest no longer points at a file the repo does not ship
- `plugins/hideout/.claude-plugin/plugin.json`: removed `"types": "./types/index.d.ts"` (3.0.5). Why: the types file was untracked in bd54fb1, so `claude plugin validate` on a clean copy failed with "Path not found"; the runtime still loaded hideout, so only validation was affected. The local, git-ignored types file now declares `hideout.windows` so local validation passes.

- Same file: the survey note opens with an imperative step; `RULES` and `RULES_LITE` say a survey of two or more repos always goes to subagents (the ~20k-token "stays here" rule no longer applies to it). `agents/explore.md`: a full `git clone` when the brief asks for commit counts or dates, else `--depth 1`. `hooks/route.test.ts`: tests for the gate. `.claude-plugin/plugin.json` 0.5.8.

### hideout 3.0.4: every project ships a check that can fail
- `plugins/hideout/hooks/register.tsx` (`HOUSE_RULES`): a new project or feature ships with at least one automated check that can fail, from the stack's own tools (test runner, linter or type checker, or a check on the built output such as links, assets, schema or exit codes); add the smallest one if none exists, and report only results actually seen. `.claude-plugin/plugin.json` 3.0.4. Why: the V5 run (cheapest good run, $1.08) had only a type check: no tests, lint or link check, and said so in its handoff; V3 and V4 had them.
- Moved: the code-change, stack, check, dependency and batching rules now live in auto-route's `rules/workflow.md` (section "Code changes"), which every auto-route user gets; hideout's `HOUSE_RULES` keeps only the progress-tool rule that needs hideout. The ponytail line is conditional ("if a code-style skill is installed"). Why: rules that ship with the UI plugin skip anyone who installs only auto-route, and all behavior must reach every user. auto-route 0.5.7.

### auto-route 0.5.6: smaller recon reports, verifier only for long output
- `plugins/auto-route/agents/explore.md`: reports are one terse `path:line â€” fact` per line, at most 40 lines unless the brief sets another cap (was 15 rows, which briefs overrode with 70). `hooks/register.ts` (survey note): briefs carry the same 40-line cap. Why: V4 ran on Haiku correctly ($1.31, Sonnet 94% / Haiku 6%) but the three recon reports came back as about 122k characters (roughly 25-30k tokens) and sat in the main context for the other ~25 calls, about $0.2 of cache writes and reads.
- Same file (survey note, verifier row): the main session runs lint, type, test and build itself in one batched command and uses `auto-route:verifier` only for a long suite (over ~3k tokens of output); never poll with sleep. Why: V4 delegated a short check to the verifier (13 Haiku calls), polled with `sleep 60`, then reran lint itself, so delegation added calls and saved nothing.
- `plugins/auto-route/agents/explore.md`, `verifier.md`: reports are written as terse fragments (filler dropped; paths, numbers, quotes and negations exact). Why: subagents do not receive the caveman and ADHD session rules, and their reports stay in the main context for every later call.
- `.claude-plugin/plugin.json` 0.5.6.
- `plugins/auto-route/rules/workflow.md` (new), `hooks/adhd.mjs`: the session now injects workflow rules (skills vs voice, who owns what in an answer, repo hygiene) from the plugin. `hooks/seed.mjs` no longer copies `seed/CLAUDE.md` (file removed); it only seeds the Explore agent. `README.md` (both): updated. Why: rules that lived in a copied or hand-edited `~/.claude/CLAUDE.md` skipped any user who already had one, so results depended on the device. Hideout `HOUSE_RULES` also carries the progress-tool and background-jobs rules. `CLAUDE.md.snippet` removed; `install.sh`, `install.ps1` and the root `README.md` no longer ask users to paste rules.

### auto-route 0.5.5: Haiku rows actually run on Haiku
- `plugins/auto-route/hooks/register.ts` (new `agent.spawn` hook): a spawn of a Haiku or Sonnet row (`auto-route:explore`, `reader`, `searcher`, `verifier`, `editor`) with no model named, and not a fork, gets the table's model. Why: the V4 run launched 5 background `auto-route:explore` agents on Sonnet (usage: Sonnet 100%, explore 48% of the limit, $2.47). A plugin agent's own `model:` is not applied to a background run, and hideout's `routeModel` deliberately skips `auto-route:*` on the assumption that it is. V2 only got Haiku because the main session passed `model: haiku` by hand.
- Same file: `RULES_LITE` says to pass the row's model as the Agent `model`; the survey note allows at most 3 subagents (group small repos). Why: backstop for the hook, and 5 cold starts cost more than 3.
- `plugins/auto-route/hooks/route.test.ts`, `.claude-plugin/plugin.json` (0.5.5): spawn test (explore and verifier get haiku, editor sonnet, heavy untouched, an explicit model or a fork left alone).

### hideout 3.0.3: stack choice rule
- `plugins/hideout/hooks/register.tsx` (`HOUSE_RULES`): pick the lightest stack the task needs (platform first, zero runtime dependencies, a framework only for client-side state; a content site is static pages). `routeModel` comment now says auto-route sets its own agents' model. `.claude-plugin/plugin.json` 3.0.3. Why: V4 built a React single-page app (170 KB JS, one HTML page, +1188 lines) for a static portfolio where V3 shipped Astro with 0 KB JS in +657 lines; ponytail loaded and did not steer the stack.

### hideout 3.0.2: two more house rules
- `plugins/hideout/hooks/register.tsx` (`HOUSE_RULES`): no dependency upgrades or audit chasing unless the task asks or the build fails; batch tool steps (browser_batch) in one call. `.claude-plugin/plugin.json` 3.0.2. Why: V2 spent 5 calls upgrading Astro and running npm audit, and 6 calls on one-step browser actions; at about 85k context each call re-reads about $0.02.

### auto-route 0.5.4: delegate by size, evidence-backed claims, no skill hints on long briefs
- `plugins/auto-route/hooks/register.ts` (`RULES`, `RULES_LITE`, `routeNote`): the delegate threshold is about 20k tokens of reading or output, not "~3 tool calls"; the explore note now tells the main session to read small repos itself with bounded commands, send only large ones to subagents, and attach a file:line or command count to every published claim (count, never estimate). Why: runs V1-V3 of the portfolio test: delegating (V2, $1.26, 32 calls) cost more than reading inline (V3, $0.97, 23 calls) because recon was only ~14k tokens and a looped Bash command counted as one call; V2 won on quality only through file:line evidence and commit counts, which need no subagent.
- Same file (`routeNote`, explore row): the note now carries a per-repo recon checklist (purpose, stack versions, structure with wc -l, tests, CI, docs, commit count and date range, decisions with file:line, limits, assets), delegates unless it is a single repo under ~50 source files, and asks for a recheck of about five published numbers before finishing. Why: V3 dropped from V2's quality because its recon had no checklist (no commit counts, no per-decision file refs, no limits) and no claim recheck; V2's briefs had all three. V2's extra cost was 4 main-session wake-ups on agent completion and a 5-call Astro upgrade and audit detour, not the Haiku reading.
- Same file (`routeNote`, explore row): tells the main session to keep working (scaffold, install, layout) while subagents run and not end the turn to wait. Why: V2 ended its turn after spawning agents and woke 3 more times on their completions, about 4 calls at 85k context.
- Same file (`SURVEY`, `routeNote`): the recon checklist, size rule and recheck now apply only to a survey of repos or a profile (github link, inspect/analyze/survey repos); other explore asks such as "trace the flow" get the plain ~20k-token rule. The "keep working while agents run" examples are no longer web terms. Why: the checklist (commit counts, assets, stack versions) is wasted work on a targeted question about one codebase, and the rules must hold for any project type.
- `plugins/auto-route/agents/explore.md`: new "Read efficiently" rules: one batched Bash for mechanical facts, `grep -n` so each fact has its line, read ranges not whole files, never read images, binaries, lockfiles or build output, aim for 8 calls. Why: the V2 recon agents used 6, 12 and 9 calls and one Read pulled a 262k-character PNG into a Haiku context.
- Same file (`routeNote`): no skill hint when the prompt is over 600 characters. Why: the portfolio brief matched `systematic-debugging` and `impeccable` on the words "errors" and "design".
- `plugins/auto-route/agents/verifier.md`: finds the project's own build and test setup (package.json, Makefile, Cargo, pyproject, go.mod, .csproj, gradle or Maven, CI steps) instead of assuming Node. Why: exiles is a general workflow, not a web one.
- `plugins/auto-route/hooks/route.test.ts`, `.claude-plugin/plugin.json` (0.5.4): test follows the new wording and checks the long prompt gets no skill hint.

### auto-route 0.5.3: more routing rows, new verifier agent
- `plugins/auto-route/agents/verifier.md` (new, haiku, Read/Grep/Glob/Bash): runs build, lint, typecheck and tests and reports pass or fail with the error lines. Why: test and build output is long and stays in the main context for every later call; Haiku can read it instead.
- `plugins/auto-route/hooks/register.ts` (ROUTES): new `verifier` row; wider keywords for `reviewer` (oauth, jwt, encrypt, xss, csrf, rbac, deleting users/data), `heavy` (memory leak, performance regression), `searcher` (find all, grep for, which files, how many files), `explore` (read through, get familiar with, trace the flow, compare repos), `editor` (update docs, fix lint, scaffold, add a field/route/page). `RULES_LITE` names the verifier; the explore note tells the main session to hand checks to it. Why: the real test showed cost is cache reads (about 118k context x 32 calls), so work that can leave the main context on Haiku should.
- `plugins/auto-route/hooks/route.test.ts`, `README.md`, `.claude-plugin/plugin.json` (0.5.3): tests for the new picks, table row, version.


### auto-route 0.5.2: route repo-recon build tasks to explore
- `plugins/auto-route/hooks/register.ts` (ROUTES `explore` row): also matches a `github.com/<user>` link and "inspect/analyze/survey/examine/investigate ... repo/repositories/profile/codebase". Why: the real-test prompt ("Analyze my public GitHub profile and repositories ... Build a website") matched no row, so the full rules never loaded and nothing was delegated.
- Same file (`routeNote`): the `explore` note adds a fan-out line: one subagent per repo, in one message, facts as path plus quoted line, no opinions; the main session writes and checks each claim against its quote. Why: Haiku extracts well but should not judge or invent.
- Same file (`RULES_LITE`): reading more than ~3 files, repos or pages goes to subagents in parallel. Why: the standing text only said small jobs stay inline.
- `plugins/auto-route/agents/explore.md`: may `git clone --depth 1` a remote repo into a new temp folder. Why: read-only Bash alone could not reach a remote repo.
- `plugins/auto-route/hooks/route.test.ts`: new test with the portfolio prompt shape; added `rename these repositories` stays on `editor`.

### hideout 3.0.1: house rules log once per task
- `plugins/hideout/hooks/register.tsx` (`HOUSE_RULES`): CHANGELOG.md and HANDOFF.md are updated once when the task's code changes are done, one edit each, not after every change. Why: the real test (Exiles run, $1.42 vs $1.11) wrote both files into a new project, and "after changing code" invites a rewrite per edit, which costs turns and cache writes.

## 2026-11-13 (uncommitted)

### hideout: band count and width
- `plugins/hideout/hooks/register.tsx` (AbovePrompt): the "N agents" count now counts running and planned agents only, not finished ones. Why: finished agents stayed in the count.
- Same file: band width is `cols * 7.5` minus a reserve sized from the count label and dismiss button, not a fixed 8 px per column minus 128. Why: the old guess clipped the label ("3 agent") and did not follow width changes.

### bench: heavy suite and clean-profile mode
- `bench/tasks.mjs`, `bench/run.mjs`: `SUITE=heavy` runs five read-heavy prompts (`survey-lib`, `survey-router`, `audit-deprecate`, `trace-flow`, `jsdoc`) whose answers are checked against the fixture; the default suite is unchanged. Why: the standard tasks are one-grep jobs, so delegation can never pay there.
- `bench/tasks.mjs`, `bench/run.mjs`, `bench/portfolio-fixture/`: `SUITE=portfolio` runs two website jobs on a snapshot of the ITMERowe public GitHub profile (profile.json, 7 repo READMEs, a deliberately poor index.html): `portfolio-prep` (read the profile, write portfolio.json and portfolio.html) and `site-improve` (responsive, accessible, semantic rewrite). Graded by checks on the output files; each run gets a fresh copy of the folder (`t.dir`). Suites are now `standard`, `heavy`, `portfolio`.
- `bench/arms.mjs`: `BENCH_PROFILE=<empty folder>` sets `CLAUDE_CONFIG_DIR` for every call (no `CLAUDE.md`, no other plugins); arm plugins load via `--plugin-dir`. `run.mjs`/`session.mjs` use the new `armArgs`/`armEnv`. Why: the usual profile's `CLAUDE.md` already makes answers terse, so the baseline was not bare.
- `bench-portable.zip` (repo root, local): the bench scripts for running the baseline on a second machine.

### bench: fixes after the first long-session run
- `bench/session.mjs`: the edits check treated `git grep` finding nothing (exit 1) as a failure, so every session read "EDITS WRONG"; it now checks the exit status.
- `bench/run.mjs`: `TASK=<id>` runs one task only (cheap per-plugin probes).

### bench: long-session test
- `bench/session.mjs` (local): one 10-turn session per run, turns chained with `--resume`, arms `none,all,lean`; prints median cumulative cost after each turn so a crossover (plugin overhead paid back over time) shows, plus subagents spawned and whether the two edits landed. Why: single-shot runs pay the fixed plugin cost every time, so they cannot show a long-run win.
- `bench/arms.mjs` (new): arm settings moved out of `run.mjs` so both scripts share them; `tasks.mjs` now exports `loadUtils`.

### bench: resumable runs
- `bench/run.mjs`: stops at once on a "hit your limit" error instead of recording failures, and `RESUME=<results file>` copies the good rows into a new file and runs only the missing cells. Why: the first full run hit the 5-hour limit after 18 runs and recorded 30 zero-cost failures.

### bench: manual test scored from /usage
- `bench/manual/PROTOCOL.md`, `results.csv`, `compare.mjs` (local): `/usage` cannot be scripted, so runs are done by hand in fresh sessions (same fixture and tasks as `bench/run.mjs`), the Breakdown rows are pasted into the CSV, and `compare.mjs` prints median cost per task, the cost ratio, and the per-model table. The CSV ships empty: no sample numbers.

### auto-route README: test it yourself
- `plugins/auto-route/README.md`: new "Test it yourself" section: compare two fresh sessions with `/usage`, with the plugin disabled and enabled, on a multi-step job. Why: `/usage` is what people will use, and a one-line job shows no saving.

### auto-route: ADHD rules defer to caveman
- `plugins/auto-route/rules/adhd.md`, new `rules/adhd-words.md`: split the shape rules (action first, numbered steps, one next action) from the word-level rules (no openers, 5-line length, terse words). Why: the readers of caveman, ponytail and i-have-adhd showed all three save by shortening output, and stacking three style rule sets pays the input cost three times for one effect.
- `plugins/auto-route/hooks/adhd.mjs`: injects `adhd-words.md` only when no `caveman@*` plugin is enabled in `~/.claude/settings.json`. Checked: with caveman on, the injected text is 1,794 chars and has no Words section.
- `bench/` (local): arms are now plugin sets (`none`, `ponytail`, `caveman`, `route`, `all`, `lean`) built at run time; added `write-fn` (graded by running the function) and `explain` (long answer) tasks; `report.mjs` adds output tokens and a bootstrap 95% interval on the geometric-mean cost ratio. Old results still read (`off` is the baseline when `none` is absent). `run.mjs` also keeps each run's per-model usage (`byModel`) and `report.mjs` prints an arm-by-model table (input, output, cache read, cache write, cost) like `/usage`, so Haiku offloading is visible; runs from before this change have no `byModel`.

### auto-route: lean variant (untested against the benchmark)
- `plugins/auto-route/hooks/register.ts` (`RULES`): shorter wording, same table and rules and same "saves context or money, or needs a stronger model" test (an added "never delegate to a costlier model" was reverted: it would block `heavy` and `reviewer` from Sonnet sessions).
- `plugins/auto-route/hooks/register.ts` (`SKILLS`, `routeNote`, `register`): dropped the generic `ponytail:ponytail` hint (ponytail loads itself at session start); a plain question gets no skill hint; each skill is hinted once per session. Why: first Opus benchmark showed +12% cost and 0 subagents, so the plugin only added overhead.
- `plugins/auto-route/hooks/register.ts` (`RULES_LITE`, `routeNote`, `prompt.compose`): the system prompt now holds a short standing rule (about 90 tokens); the full routing table rides once with the first prompt note that names a row. Why: tiny tasks that never delegate paid ~600 tokens for a table they never used. Risk: a task the keyword table misses gets only the short rule.
- `plugins/auto-route/hooks/route.test.ts`: test for the once-only full table; ponytail test now covers no code-work hint and the once-per-session rule.
- `plugins/auto-route/rules/adhd.md`: same rules, about 15% fewer tokens; added a Length rule (5 lines default, only what was asked) so short answers no longer depend on the caveman plugin.
- `bench/arm-on.json`: hideout now off in the "on" arm, so only auto-route differs from "off" (hideout adds its own system-prompt rules and inflated the first results). `bench/run.mjs` keeps the answer text of failed runs.
- `bench/` (local, not for commit): A/B runner on a pinned Express 4.19.2 fixture with arms off, on and lean; added `multi-read` task and `arm-lean.json`.

### Band no longer clipped
- `plugins/hideout/hooks/register.tsx` (band, desktop branch): reserved width beside the drawing went from 96 to 128 px, so the "N agents" button fits inside the window instead of being cut off ("0 agent"). Width was only estimated at 8 px per column.

### Serena removed
- `.gitignore`: dropped the `.serena/` line; the local `.serena/` folder (empty memories, cache) was deleted. Serena is no longer used here.

### Root README reworked
- `README.md`: a two-column summary table under the crew image; one install block (four lines) instead of four; the routing table now comes before its bullets, and the bullets are shorter. Content and links unchanged.

### READMEs describe the session-start hooks
- `plugins/auto-route/README.md`: new "What it does at session start" section (seed copy and ADHD rules).
- `README.md`: one bullet under auto-route for the same.

### Rename Rowe's Workflow to Exiles
- `.claude-plugin/marketplace.json`: marketplace name `rowes-workflow` to `exiles`, description reworded. The plugins keep their names (`auto-route`, `hideout`), so installs become `auto-route@exiles` and `hideout@exiles`.
- `README.md`, `plugins/*/README.md`, `plugins.txt`, `plugins/hideout/.claude-plugin/plugin.json`, `CLAUDE.md.snippet`, `plugins/auto-route/seed/CLAUDE.md`, `HANDOFF.md`, live `~/.claude/CLAUDE.md`: every `rowes-workflow` is now `exiles` (marketplace id, repo URL, homepage), the title is "Exiles", and "Rowe's companion plugins" is "the companion plugins". Older entries below keep the old name on purpose.
- Not renamed: the GitHub repo, the git remote, the local folder, the `ITMERowe` account, and the LICENSE holder.

### auto-route replaces the i-have-adhd plugin
- `plugins/auto-route/rules/adhd.md` (new): our own short ADHD-shaped answer rules, written fresh, no text copied.
- `plugins/auto-route/rules/adhd.md`, new "Words" section and two exceptions: terse wording taken from the caveman idea (short sentences, fragments, no filler, never drop negations, payload exact, full sentences for security and irreversible actions, normal prose in files and commits), written fresh. Why: the user wants the ADHD rules to carry caveman's brevity.
- `plugins/auto-route/hooks/adhd.mjs` (new) and `hooks/seed.json`: a second SessionStart command that prints the rules as `additionalContext`.
- `plugins.txt`, `README.md`: i-have-adhd no longer installed. Turn the real plugin off in `/plugin` to avoid two copies of the rules.

### Hideout no longer needs ribbon
- `plugins/hideout/hooks/register.tsx`: the plan windows (7D/5H) now live in hideout's own `windows` atom, filled from `$.session.usage()` at session start and from `session.measure` when `rateLimits` change (`cleanWindows`, `WINDOW_ORDER`). The band reads them always, no longer only when ribbon's band ran. Still hides ribbon's and ponytail's rows when they are installed. Why: ribbon only relayed engine data, so the dependency bought nothing the band needs.
- `plugins/hideout/.claude-plugin/plugin.json`, `plugins.txt`, `README.md`, `plugins/hideout/README.md`: ribbon removed as a dependency and install line; README notes the idea comes from ribbon (MIT) with no shared code.
- Not ported: ribbon's cache WARM/COLD readout.

### Band reminder names hideout, not ribbon
- `plugins/auto-route/seed/CLAUDE.md`, `CLAUDE.md.snippet` and the live `~/.claude/CLAUDE.md`: the "must be on" line now checks `hideout@rowes-workflow`, since hideout draws the band and the USAGE row. Dropped the cache WARM/COLD claim, which hideout's band does not show.

### auto-route seeds ~/.claude on a fresh install
- `plugins/auto-route/hooks/seed.mjs` (new): on session start copies `seed/CLAUDE.md` and `seed/agents/Explore.md` to `~/.claude`, only when missing, so a clean install restores them without overwriting later edits.
- `plugins/auto-route/hooks/seed.json` (new) and `.claude-plugin/plugin.json`: standard SessionStart command hook, registered through the manifest `hooks` field so `hooks.json` (mod modules) is untouched.

### Idle animation in the hideout
- `plugins/hideout/hooks/register.tsx`, `crabBody`, `crab()`/`drawCrab`: back claw, front claw and eyes carry classes `ab`/`af`/`ey`, and two optional params (`parts`, `mug`) let `hideoutSvg` animate them; the defaults draw byte for byte what they did before, so the band and panel crabs are unchanged.
- `register.tsx`, `TAVERN_CSS` and new `IDLE` table: shared steps() keyframes and one routine per seat (sip, look round, shrug, nod, stretch, foot tap, short steps off the stool or along the bar, wipe the counter). Cycle 6 to 14 s, start offset from the seat index, so the crabs are out of sync. Reduced motion turns them off.
- `register.tsx`, `hideoutSvg`: seated crabs get the idle wrapper and rules; a walking or out crab gets none. Idle phase comes from the seat only when nobody walks (the cached drawing needs no `at`), and from `at` while a walk rebuilds it each second.
- `plugins/hideout/hooks/tavern-scene.ts`: the near die, a spill and a tankard on the tables are separate groups so idles can move them; the candle tip flickers.
- `hooks/tavern.test.ts`: new idle test (8 distinct routines, walker has none, reduced motion); size test also covers 7 seated plus 1 walking. 56 tests pass. Worst case at W 900 is 111495 chars.

### Iso tavern in the plugin
- `plugins/hideout/hooks/tavern-scene.ts` (new): the approved iso scene as a pure function of W (`tavernScene`, `SEAT_AT`, `roomShift`). The room shell follows W; props sit at fixed room coordinates; seeded patches keep output stable. Must be committed with `register.tsx`, which imports it.
- `register.tsx`, imports and `hideoutSvg`: draws the iso scene; each seated crab is placed by footprint order, walkers go after every floor object, glass, vignette and tags sit in pane coordinates. Mug-on-empty-seat dropped.
- `register.tsx`, walks: `walkKeyframes` takes a seat that carries its path (seat, aisle, doorstep, door, one step outside), measures legs in screen px, fades from the doorway point; no depth scale.
- `register.tsx`, `drawCrab`: draws each class group through `pixels()` as merged fill runs, so a crab is about a fifth of its old size (medium 6782 to 1332 chars), which keeps the worst case under the svg cap.
- `register.tsx`, removed: the old 3/4 tavern (`tavernLayout`, `tavernProps/Back/Over`, `stool`, `table`, `walkPath`, `depthScale`, `DOOR`, `AISLE_Y` and related constants).
- `hooks/tavern.test.ts`: walk keyframes test rewritten for the new path; new tests for seats inside the frame at W 240/320/480/900 and for size (all 8 seated and all 8 walking, under 120000 chars). 55 tests pass.

## 2026-11-12 (uncommitted)

### Iso tavern mockup (not in the plugin)
- `tavern-iso-gen.mjs` (new, untracked): rebuilt the lost generator; it writes `tavern-iso-preview.html`. Textures are SVG pattern tiles laid over shaded faces (planks, stone, weave, dither), with seeded irregular patches on top, so the svg stays at 127034 chars, under the 131072 cap.
- Same file, scene: faux-3D props (lit top and two side faces, contact shadows, dithered occlusion), stepped pixel light pools (hearth, sconces, candles, moonbeam), more props, the Exile bartender behind the counter, all 8 crabs on their own seats.
- Same file, top of the strip: left is the night yard seen through the door, right is a loft with a straight stair, gallery railing and a closed guest door, replacing the empty dark band. The door moved to v 150..176 so the yard has room above the wall.
- Same file, stair: back at u 204..261 on the right wall at the user's request, clear of the hearth; the open stringer is cut to the step profile so it no longer reads as a ramp, and the foot runs out of the strip bottom. Two asserts (`STAIR BLOCKED`, `STAIR AT HEARTH`) guard its footprint. The plate shelf, dartboard and one wall post moved to make room; svg is 127789 chars.
- `.claude/launch.json` (new, untracked): static server on port 8765 to view the mockup in the preview pane.
- `register.tsx` is untouched; the look is not approved yet.

### English only
- `plugins/hideout/hooks/register.tsx`, strings: dropped the Russian and Hebrew tables and language detection (`detectLang`, `lang`); `STRINGS` is the English set, so there is one language to keep in step.
- `register.tsx`, drawing (band rows, `barGroup`, panel rows, tavern, TSX layout): removed every right-to-left branch and the `mx`, `startText`, `endText`, `crabWidth` helpers they needed; the English output takes the old left-to-right branch.
- `plugins/hideout/.claude-plugin/plugin.json`: removed the `language` option.
- `plugins/hideout/README.md`, Settings: removed the `language` bullet; the example now sets `autoOpen`.
- `hooks/band.test.tsx`, `hooks/tavern.test.ts`: dropped the `LANG` env mock, which only fed language detection.

### House rules
- `plugins/hideout/hooks/register.tsx`, `HOUSE_RULES`: the code-change rules (ponytail, this changelog, HANDOFF.md) in one constant, so the test checks the exact text.
- `plugins/hideout/hooks/register.tsx`, `prompt.compose` hook: adds the rules as a cached `session` section to the main session only; cached so it costs tokens once per cache window, and subagents report back instead of writing these files.
- `plugins/hideout/hooks/rules.test.ts` (new): the main session gets the section once, a subagent none.

### Fable audit fixes
- `register.tsx`, `crewOf`: runs merge into one chain of spells, so a crab already out does not re-walk when an overlapping run ends.
- `register.tsx`, `place`: a walk out starts from where a crab walking back in is, so a new job no longer snaps it to its seat.
- `register.tsx`, `mainSpan`: returns the previous spell too, so the king turns round the same way.
- `register.tsx`, `addWork`: each author keeps its newest 100 calls (600 in all), so a busy subagent no longer pushes out the main session's calls and moves the king's start.
- `register.tsx`, card heights: a card shrinks below its 60/40 share when the other needs the room, and the pane is exactly the window when content fits; per-card chrome fixes the Skills card ending 20 px short.
- `register.tsx`, speed: Finished capped at 30 rows plus "+N more", `crab()` memoized, spacers and call lines drop the full stylesheet, the desktop draw skips terminal-only usage reads.
- `register.tsx`, cleanup: removed `Crew.walk`, `WorkItem.path` and comments left from per-card scrolling; idle and hop periods now divide one second so redraws keep them in phase.
- `types/index.d.ts`: dropped `WorkItem.path` and `offsets`; fold keys doc says run, plan.
- Tests: `tavern.test.ts`, `fold.test.ts`, `register.test.ts` cover the walk bugs, the work cap and the Finished cap; dead asserts dropped.

### Layout and walks
- `register.tsx`, pane: cards grow to fit content with a minimum share of the window; the pane keeps an explicit height in rows (without it the desktop drew a blank pane). Per-card scrolling and the `ui.scroll` hook removed: the desktop sends the wheel only when the pane itself scrolls, with no pointer.
- `register.tsx`, walks: a crab always finishes walking out before walking back; the tavern reads the real clock each draw, because a stale once-a-second time sent crabs back (the rubberband).
- `register.tsx`, `callSvg`: tool calls under a row are one-line drawings cut to fit, so wrapped commands no longer grow the card.

## 2026-11-12, commit 3682d0b
- `register.tsx`: tavern head row removed and corners rounded to match the cards; walking crabs glide with CSS keyframes; tool-call toggle moved clear of the status mark.
