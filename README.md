# Exiles

**Stop paying Opus prices for grep.**

Two Claude Code plugins that make agent work cheaper and easier to watch. **auto-route** sends each job to the cheapest model that can do it. **Hideout** shows every agent working, live, as a pixel crab in a tavern.

<p align="center"><img src="docs/crew.svg" alt="The crab crew: Tactician, Pathfinder, Ritualist, Martial Artist, Gladiator, Stormweaver, Chronomancer and Exile, each acting out its job" width="880"></p>

<p align="center"><img src="docs/results-v2.svg" alt="auto-route 0.9.0 against plain Claude Code, means of five runs. Cheaper per build: 45% on 3 December ($0.71 against $1.29), 17% on 7 December ($1.03 against $1.24). More quality points per dollar: 80% on 3 December (33.1 against 18.4), 12 to 14% on 7 December. Quality scores themselves were slightly below plain: 23.4 against 23.8 of 30, then 27.4 against 29.0 and 18.8 against 20.2 of 35." width="640"></p>

*One task (build a portfolio site from a GitHub profile), same model, two benchmarks of five runs per setup, scored blind. [Method, both runs and the limits →](docs/BENCHMARK.md)*

## Install

**Everything at once.** `install.ps1` installs Exiles and the plugins listed in [plugins.txt](plugins.txt). It needs git, and Claude Code on your PATH. On Windows, paste this one line into PowerShell. It downloads the repo to your temp folder and runs the installer:

```powershell
git clone --depth 1 https://github.com/ITMERowe/exiles.git "$env:TEMP\exiles-install"; powershell -ExecutionPolicy Bypass -File "$env:TEMP\exiles-install\install.ps1"
```

On macOS or Linux, paste this instead:

```sh
d=$(mktemp -d) && git clone --depth 1 https://github.com/ITMERowe/exiles.git "$d" && sh "$d/install.sh"
```

When it finishes, run this in Claude Code:

```
/reload-plugins
```

**Only Exiles.** In Claude Code, run these one at a time:

```
/plugin marketplace add ITMERowe/exiles
```

```
/plugin install auto-route@exiles
```

```
/plugin install hideout@exiles
```

```
/reload-plugins
```

Each plugin works alone, so install just one if you like. From a terminal, run the same lines as `claude plugin ...`.

## What you get

| | **auto-route** | **Hideout** |
|---|---|---|
| What it does | Sends each job to the cheapest model that can do it | Shows every agent live, as a pixel crab in a tavern |
| You get | Haiku for search, reading and test runs, Opus for hard or risky work | A band above the prompt, plus the Hideout panel (`/agents-info`) |

**Why it works**
- **Reading goes to Haiku, and a hook makes sure of it.** In both benches, every auto-route run sent its reading to Haiku agents.
- **Short, cited reports.** Agents read in few calls and return terse `file:line` facts, so the main context stays small.
- **The workflow rules ship with the plugin.** Ship a check that can fail, pick the lightest stack, no dependency chasing, count instead of estimating. Nothing depends on your own `CLAUDE.md`.

**What it built.** Sites close to plain Claude Code in quality, for less money: 23.4 against 23.8 of 30 on 3 December; on 7 December 27.4 against 29.0 as code and 18.8 against 20.2 as design, of 35. Plain stayed slightly ahead, mostly on design and accuracy.

**Straight talk.** The saving was 45% in one bench and 17% in the next, with a newer Claude Code and a larger profile; we have not isolated why. Five builds per setup, one web task, Claude doing the rating. About two thirds of any bill is your starting context, so trimming plugins you do not use saves more than any router. CLI, mobile, backend and Opus-as-main are untested. [Full method and limits →](docs/BENCHMARK.md)

## auto-route

Every session gets three lines on delegating and keeping calls few, and six agents, each pinned to its model.

| Ask | Goes to |
|---|---|
| "where is the login handler?" | `explore` · Haiku |
| "summarize this post" | `reader` · Haiku |
| "review the payment migration" | `reviewer` · Opus |
| "find the root cause of the flaky build" | `heavy` · Opus |

- **Opus on call.** `/advisor opus` makes Claude ask Opus at the hard moments, not run on it all day.
- **Same rules everywhere.** It injects short ADHD-friendly answer rules and workflow rules (skills and voice, repo hygiene) each session, and copies an `Explore` agent into `~/.claude` if missing. Nothing depends on your own `CLAUDE.md`.

[Change the routing →](plugins/auto-route/README.md)

## Hideout

- **The band** above the prompt: plan progress and the percent left in your 5-hour and 7-day windows.
- **The tavern** on top of the Hideout panel: a pixel tavern where crabs walk out the door when their agent starts a job, and back when it's done.
- **The Hideout panel** lists the main session, every agent and task with its model, progress and context, and every installed skill and plugin. Click an agent row for its tool calls.
- **Crab colours** show the model: Haiku grey, Sonnet blue, Opus yellow, Fable orange.

[More about Hideout →](plugins/hideout/README.md)

<details>
<summary><b>The full workflow</b>: the installer, with the companion plugins</summary>

```bash
git clone https://github.com/ITMERowe/exiles && cd exiles && sh install.sh
```

On Windows, run `./install.ps1` instead, then run `/reload-plugins`. The plugins inject their own rules, so there is nothing to paste into `CLAUDE.md`.

It also installs ponytail (smallest-change code), caveman (terse replies), and superpowers (process skills). To skip one, remove its line from [`plugins.txt`](plugins.txt) first.

Don't run Hideout alongside the original `savvy-progress`, or you'll get two panels.

</details>

<details>
<summary><b>Developing</b></summary>

From `plugins/auto-route` or `plugins/hideout`, after each change:

```bash
claude plugin validate .
claude plugin test .
```

</details>

## Credits

- **Hideout** began as a fork of [johnnyvizz](https://github.com/JohnnyVizz)'s [savvy-progress](https://github.com/JohnnyVizz/claude-kit/tree/main/plugins/savvy-progress) (MIT).
- **auto-route**'s `heavy` and `fable` tiers follow the workers in [savvy-flow](https://github.com/JohnnyVizz/claude-kit).
- The crab costumes are original pixel art based on *Path of Exile* and *Path of Exile 2* ascendancies. They are fan art, not affiliated with Grinding Gear Games.

MIT licensed, see [`LICENSE`](LICENSE).
