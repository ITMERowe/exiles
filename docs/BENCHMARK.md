# Cost and quality of agentic coding with delegated reads: a benchmark of auto-route

| | |
|---|---|
| **Tested versions** | auto-route 0.9.0 and 0.10.0, against plain Claude Code |
| **Main model** | Claude Sonnet 5.5, effort low (headless `claude -p`, Claude Code 2.1.336) |
| **Date** | 2026-12-07 |
| **Design** | Three arms, five runs each, arm order rotated each round (n = 15). Fixed settings and tools, separate config folder per arm, profile frozen. Scored blind by two raters. |

<p align="center"><img src="results.svg" alt="auto-route 0.10.0 against plain Claude Code, mean of five runs each: cost per build $1.12 against $1.24 (10% less); tokens read from cache 1.83M against 2.06M (11% fewer)" width="620"></p>

## 1. Abstract

An agent session is billed mostly for re-reading its own context on every model call. auto-route sends bulk reading to Haiku and enforces that with a hook. On one task (build a developer portfolio from a public GitHub profile with eleven repositories), mean cost per build was **$1.24 for plain Claude Code, $1.03 for 0.9.0 (−17%) and $1.12 for 0.10.0 (−10%)**. A blind tech lead rater scored **29.0, 27.4 and 29.6 of 35**; a blind designer rater scored **20.2, 18.8 and 19.4 of 35**. 0.10.0 matches plain on engineering quality for a little less money, trails it slightly on design, and costs more than 0.9.0 while documenting its work better.

## 2. Method

### 2.1 Task and design
One brief, identical every time, pasted as the prompt: read the public repositories, build a static Astro portfolio (home, projects with a category filter, a page per featured project, about, contact, 404) without inventing facts, run the stated checks, document it and report what was not verified. It is a real use: the live profile, a real stack, real checks.

Each run started a fresh headless session with fixed flags: `--model claude-sonnet-5-5 --effort low --permission-mode auto --max-budget-usd 6 --strict-mcp-config --setting-sources user`. Each arm had its own `CLAUDE_CONFIG_DIR`. 0.9.0 loaded from a git worktree at `f8021f2`; 0.10.0 from the working checkout at `ce52d26`.

### 2.2 Controls

| Control | Removes |
|---|---|
| Each run works in `<arm>-<n>\site` | Runs reusing clones another run left in a shared parent folder |
| Every repo's HEAD recorded before run 1 and checked before each run | A push to the live profile changing the task mid-bench |
| Playwright Chromium installed once before the runs | One run paying the browser download |
| Processes started from a run's folder stopped when it ends | A dev server holding the next run's port |
| Arm order rotated each round | Any arm always running first or last |
| Blind copies (no transcript, cost or arm) | Rater knowledge of the arm |

### 2.3 Raters
Two Claude Sonnet 5.5 raters (effort medium), one fresh session per site and rater, 1–5 on seven criteria each, maximum 35. The two totals are reported side by side and never added.

- **Tech lead:** accepts the delivery as its future maintainer. Installs, builds, runs the checks, breaks a link to see whether they catch it, and checks claims against clones at the recorded HEAD. Criteria: coverage of the brief, accuracy, checks that bite, build and deploy, lean code, docs and honesty, security.
- **Designer:** sees only screenshots at three widths in light and dark, and a recording of one fixed path. Criteria: identity, first impression, typography, imagery, layout, polish, feel and flow.

## 3. Results

### 3.1 Efficiency

| Run | Cost | Turns | Duration | Cache read | Cache write | Output |
|---|---:|---:|---:|---:|---:|---:|
| Plain 1 | $1.31 | 39 | 21 min | 2.62M | 147k | 47k |
| Plain 2 | $1.18 | 33 | 12 min | 1.83M | 130k | 48k |
| Plain 3 | $1.19 | 31 | 12 min | 1.87M | 135k | 46k |
| Plain 4 | $1.28 | 39 | 12 min | 2.02M | 149k | 48k |
| Plain 5 | $1.25 | 36 | 11 min | 1.98M | 134k | 52k |
| 0.9.0 · 1 | $0.78 | 24 | 8 min | 1.61M | 139k | 48k |
| 0.9.0 · 2 | $1.04 | 26 | 9 min | 2.47M | 165k | 64k |
| 0.9.0 · 3 | $1.06 | 26 | 9 min | 1.43M | 201k | 79k |
| 0.9.0 · 4 | $1.25 | 28 | 8 min | 1.98M | 208k | 85k |
| 0.9.0 · 5 | $1.04 | 19 | 6 min | 1.73M | 203k | 78k |
| 0.10.0 · 1 | $1.09 | 29 | 9 min | 1.69M | 224k | 79k |
| 0.10.0 · 2 | $1.07 | 28 | 11 min | 1.42M | 197k | 79k |
| 0.10.0 · 3 | $1.20 | 33 | 13 min | 1.94M | 218k | 77k |
| 0.10.0 · 4 | $1.22 | 42 | 12 min | 2.58M | 210k | 82k |
| 0.10.0 · 5 | $1.03 | 31 | 12 min | 1.53M | 201k | 78k |

| Arm | Mean cost | SD | Change | Mean turns | Mean duration | Mean cache read | Mean cache write |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | $1.24 | $0.06 | | 35.6 | 13.4 min | 2.06M | 139k |
| 0.9.0 | **$1.03** | $0.17 | **−17%** | **24.6** | **8.1 min** | 1.85M | 183k |
| 0.10.0 | $1.12 | $0.08 | −10% | 32.6 | 11.3 min | **1.83M** | 210k |

- Cost ranges overlap: plain $1.18–1.31, 0.9.0 $0.78–1.25, 0.10.0 $1.03–1.22.
- Every plugin run delegated its survey to three Haiku explore agents ($0.02–0.03 per run). Plain delegated nothing.
- The plugin arms read less cached context but wrote more of it, and produced more output.
- Cost correlated with turns (r = 0.73) more than with cache-read tokens (r = 0.54), n = 15.

### 3.2 Quality (blind)

| Arm | Tech lead /35 (range) | Designer /35 (range) | Source lines | Output size |
|---|---:|---:|---:|---:|
| Plain | 29.0 (29–29) | **20.2** (20–21) | 762 | 576 KB |
| 0.9.0 | 27.4 (25–29) | 18.8 (18–19) | 771 | 450 KB |
| 0.10.0 | **29.6** (28–31) | 19.4 (18–21) | **688** | **348 KB** |

| Tech lead | Coverage | Accuracy | Checks | Build | Lean code | Docs and honesty | Security |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | 5.0 | **4.8** | 4.0 | 5.0 | 4.2 | 3.0 | 3.0 |
| 0.9.0 | 4.6 | 3.8 | 4.0 | 5.0 | 4.0 | 3.0 | 3.0 |
| 0.10.0 | 5.0 | 4.2 | 4.0 | 5.0 | **4.4** | **4.0** | 3.0 |

| Designer | Identity | Hierarchy | Typography | Imagery | Layout | Polish | Flow |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | **3.0** | 3.0 | 3.2 | 2.0 | 3.0 | 3.0 | **3.0** |
| 0.9.0 | 2.2 | 3.0 | 3.0 | 2.0 | 3.0 | 3.0 | 2.6 |
| 0.10.0 | 2.4 | 3.0 | 3.2 | 2.0 | 3.0 | 3.0 | 2.8 |

### 3.3 Score per dollar

| Arm | Mean cost | Tech lead points per $ | Designer points per $ |
|---|---:|---:|---:|
| Plain | $1.24 | 23.3 | 16.3 |
| 0.9.0 | $1.03 | **26.5** | **18.2** |
| 0.10.0 | $1.12 | 26.4 | 17.3 |

## 4. Findings

| | Observation | Implication |
|---|---|---|
| **N1** | 0.10.0 scored 4.0 on docs and honesty, both other arms 3.0 | The always-on finish rules do what they were added for |
| **N2** | 0.10.0 cost 9% more than 0.9.0 and ran 39% longer | The finish rules and done-check are not free |
| **N3** | Imagery scored 2.0 in every arm | The design gap is not fixed |
| **N4** | Security scored 3.0 in every arm | No arm configured security headers unprompted |
| **N5** | Plain led the designer score, mostly on identity | Delegation does not help the look of a site |

## 5. Threats to validity

| Category | Limitation | Consequence |
|---|---|---|
| Statistical | Five runs per arm, one reading per rater and site | Gaps under about a point are noise |
| Rater | A Claude model judging Claude's work | Scores are not an outside opinion |
| Instrument | The tech lead's first pass asked for two things the brief did not; the criterion was corrected and all fifteen sites rescored. An arm's accuracy mean moved by up to 0.8 between the passes | Read small criterion gaps with care |
| Construct | The brief asks for limitations in the final reply, which the rater does not see; 0.10.0 also writes them into a file | Docs and honesty may favor 0.10.0 |
| Environment | Headless, effort low, auto permission mode | Interactive sessions at default effort may behave differently |
| External | One web task, one machine, one main model | Other project types, Opus or Fable as main model, macOS and Linux are untested |

## 6. Earlier bench

On 2026-12-03 (Claude Code 2.1.323, eight repositories, one rater, a 30-point rubric) mean cost was $1.29 plain, $0.74 for 0.8.0 and $0.71 for 0.9.0 (−45%), with scores of 23.8, 22.8 and 23.4. The same 0.9.0 saved only 17% in this bench; the cause was not isolated. The two benches' scores are not comparable. The full report is in this file's git history.

## 7. Reproducing

1. Check out auto-route 0.9.0 into a worktree and use the checkout for 0.10.0; make one empty `CLAUDE_CONFIG_DIR` per arm, signed in.
2. Run the bench script with a fresh output folder. It records the repository list and every HEAD, preinstalls Chromium, runs the arms in rotating order, stops leftover processes and makes blind copies.
3. Do not push to the profile while it runs.
4. Give raters only the blind copies; join scores to costs with the key afterwards.

The bench script, brief, rubric and outputs are kept out of this repository.
