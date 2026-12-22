# auto-route

A model-routing plugin for Claude Code. It works on its own: no other plugin is needed.

- **Prompt rules.** The main session's system prompt gets three routing lines (do small reads and edits yourself, use a subagent only for broad searches across many files, long build/test output, long documents, hard debugging or risky diffs, check a UI with one desktop and one phone screenshot, use the fewest tool calls that finish the job) and two finish lines (a new project or feature ships a check that can fail; run the done-check before a build's last message and say what was not verified). Subagents don't get them, so they never delegate further.
- **Done-check.** `hooks/done-check.mjs` runs once in the project root before a build's last message. It exits 1 with one line per miss: no README or no "Not verified" section, a site URL or base path hard-coded in a framework config, a placeholder image or stand-in text, an empty slot or empty image frame, a reference to a missing file, or a README `npm run` script that does not exist.
- **Secret staging block.** `git add` of a secret file (`.env`, key files, credentials) is refused.
- **The agents.** Six agents ship in `agents/`, so installing the plugin installs them. Each one is pinned to its model when it is spawned, unless the caller names a model.
- **The survey gate.** On a survey of a GitHub profile or several repos, the main session's own `git clone` or repo-file fetch is refused until an explore agent (`auto-route:explore` or the built-in `Explore`) is spawned. It gives way after 2 refusals. It asks for one explore agent per ~3 repos, at most 3.
- **Trimmed build logs.** Build, test and install output (`npm`, `npx`, `tsc`, `cargo`, `pytest` and similar) over 120 lines reaches every session as its last 80 lines plus up to 40 earlier error or warning lines. Commands that read a file stay whole.
| Work | Agent | Model |
|---|---|---|
| Bug that resists ordinary debugging, only when you ask for Fable | `auto-route:fable` | fable |
| Auth, permissions, payments, migrations, deletion, concurrency, security | `auto-route:reviewer` | opus |
| Messy code, root-cause debugging, multi-file change with invariants | `auto-route:heavy` | opus, high effort |
| Read a guide, post, doc page or link | `auto-route:reader` | haiku |
| Locate code ("where is X", "what calls Y"), a broad sweep across many files, or inspecting a GitHub profile or repos before a build | `auto-route:explore` | haiku |
| Run build, lint, typecheck or tests; report pass or fail with the error lines | `auto-route:verifier` | haiku |
| Anything else | main session | session model |

The model names are aliases, so `opus` is Opus 5.6 from Claude Code 2.1.354. If your main session runs on Sonnet 5.6, `/effort low` keeps the cost down: Anthropic puts it at about 10% more than Sonnet 5.5 in Claude Code at the default effort.

## What it does at session start

Nothing runs at session start. The prompt rules and, if you set `houseRules` to `on` in `/config`, the house rules go into the main session's system prompt (off by default).

- **House rules** (`houseRules: on`). `hooks/house.ts` holds them and `hooks/register.ts` adds them to the main session's system prompt (subagents do not get them). They are short on purpose: the answer or next action first, numbered steps for real multi-step work, repo hygiene, changelog and handoff. Voice stays with the caveman plugin and code style with ponytail, so nothing is said twice. Say "stop adhd mode" to turn the shape off. If your own `CLAUDE.md` repeats these, delete the copy.

## Install

In Claude Code (terminal, desktop app or IDE):

```
/plugin marketplace add ITMERowe/exiles
```

```
/plugin install auto-route@exiles
```

From your terminal:

```bash
claude plugin marketplace add ITMERowe/exiles
```

```bash
claude plugin install auto-route@exiles
```

Then run `/reload-plugins`.

## Change the routing

Both are in `hooks/register.ts`:

- `RULES`: the prompt section.
- `ROUTES`: each agent's model, set when the agent is spawned.

## Test it yourself

Use `/usage` and compare two fresh sessions on the same job:

1. Pick one real job with several steps, such as "find every place X is used across the repo and summarize it". A one-line question will not show a saving: the plugin only delegates broad searches across many files and long build or test output.
2. Run `/plugin disable auto-route@exiles`, then `/reload-plugins`. Start a new session and run the job. Note the cost and the per-model rows in `/usage`.
3. Run `/plugin enable auto-route@exiles`, `/reload-plugins`, start another new session, and run the same job.
4. Compare. A win shows as a Haiku row taking tokens that Opus took before, and a lower total cost.

Run each side two or three times: one run is noisy. For a scripted version, run `claude -p "<job>" --output-format json` and read `total_cost_usd` and `modelUsage` from the result.

## Credits

The routing tiers come from [savvy-flow](https://github.com/JohnnyVizz/claude-kit) by JohnnyVizz: `heavy` and `fable` follow its savvy-heavy and savvy-fable workers. If [Hideout](https://github.com/ITMERowe/exiles/tree/main/plugins/hideout) is installed, its agents panel shows these agents with their models. Neither plugin is needed.
