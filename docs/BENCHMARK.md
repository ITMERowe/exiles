# Cutting the cost of agentic coding by delegating reads: a benchmark of auto-route

| | |
|---|---|
| **Tested versions** | auto-route 0.8.0 and 0.9.0, against plain Claude Code |
| **Main model** | Claude Sonnet 5.5, effort low (headless `claude -p`, Claude Code 2.1.323) |
| **Date** | 2026-12-03 |
| **Design** | Three arms, five runs each, arm order rotated each round (n = 15). Fixed settings and tools, separate config folder per arm, profile frozen. Scored blind. |

<p align="center"><img src="results.svg" alt="auto-route 0.9.0 against plain Claude Code, mean of five runs each: cost per build $0.71 against $1.29 (45% less); tokens read from cache 1.5M against 3.3M (55% fewer)" width="620"></p>

> Sections 1–9 report the 2026-12-03 bench. [Section 10](#10-follow-up-0100-2026-12-07) reports 0.10.0, where the cost saving was much smaller.

## 1. Abstract

An agent session is billed mostly for re-reading its own context on every model call. We tested whether auto-route, which sends bulk reading to Haiku and enforces that with a hook, lowers the cost of a real build without lowering the quality of the result, and whether 0.9.0 improves on 0.8.0.

On one task (build a developer portfolio from a public GitHub profile with eight repositories), the mean cost per build was **$1.29 for plain Claude Code, $0.74 for 0.8.0 (−43%) and $0.71 for 0.9.0 (−45%)**. Blind rubric scores were **23.8, 22.8 and 23.4 of 30**. Points per dollar were **18.4, 30.6 and 33.1**: every plugin run beat every plain run. The plugin arms read less than half the cached context (1.5M against 3.3M tokens) in about half the turns. 0.9.0 and 0.8.0 are within noise of each other: 0.9.0's output trim did not fire once on this task. Cost tracked cache-read tokens (r = 0.96, n = 15).

## 2. Questions and hypotheses

| | Hypothesis | Evaluated by |
|---|---|---|
| **H1** | Cost is driven by context re-read and call count, not by output. | Cost against cache-read tokens and against turns, across all fifteen runs. |
| **H2** | Delegating bulk reading to Haiku lowers cost without lowering quality. | Mean cost, blind score and points per dollar per arm. |
| **H3** | 0.9.0 (trimmed build logs, agents sized to the survey) beats 0.8.0 on points per dollar. | 0.9.0 against 0.8.0, and whether its hooks fired. |

The rubric has six criteria. An earlier version had a seventh, F (verifiable facts), which rewarded `file:line` citations; it was dropped because it mostly measured whether a rule asked for citations. Factual errors found in spot checks are reported, not scored.

## 3. Method

### 3.1 Task and design
One brief, identical every time, pasted as the prompt (not attached as a file, so hooks see it): analyse the public GitHub profile and its repositories, select and describe projects without inventing facts, build a static portfolio (home, filterable project list, project pages, expertise, about, contact), run the available checks, document it and report what was verified. It is a real use, not a test case: the live profile, a real stack, real checks.

Each run started a fresh headless session with fixed flags: `--model claude-sonnet-5-5 --effort low --permission-mode auto --max-budget-usd 6 --strict-mcp-config --setting-sources user`. Each arm had its own `CLAUDE_CONFIG_DIR`. 0.8.0 loaded from a git worktree at `0dce9ce`; 0.9.0 from the working checkout (`8a7128a` plus a recorded diff hash).

### 3.2 Controls
The previous bench (section 8) varied by up to 60% between identical runs. These controls remove causes found in its transcripts, without changing the task:

| Control | Removes |
|---|---|
| Each run works in `<arm>-<n>\site` | Runs reusing clones another run left in a shared parent folder |
| Every repo's HEAD recorded before run 1 and checked before each run | A push to the live profile changing the task mid-bench |
| Playwright Chromium installed once before the runs | One run paying the browser download and its timeout (a $0.24 outlier last time) |
| Processes started from a run's folder stopped when it ends | A dev server holding the next run's preview port |
| Arm order rotated each round | Any arm always running first or last |
| Blind copies (no transcript, cost or arm) scored by an agent that never saw the key | Rater knowledge of the arm |

### 3.3 Measures

| Variable | Source | Note |
|---|---|---|
| Cost, turns, duration, cache read and write, output | `result.json` from each run | Cost is the CLI's own `total_cost_usd`. |
| Hooks fired | Session transcript | Trim marker and gate refusals counted per run. |
| Quality | Blind rubric below | One rater (a Claude agent); design judged from Playwright screenshots at 1280 and 390 px. |

Derived: `points per dollar = rubric total ÷ cost`; `cost change = (arm − plain) ÷ plain`. Correlations are Pearson r over all fifteen runs.

### 3.4 Quality rubric
Six criteria, 1–5 each, equal weight, maximum 30. Anchors at 1, 3 and 5; 2 and 4 are in between.

| Code | Criterion | 1 | 3 | 5 |
|---|---|---|---|---|
| **C** | Coverage of the brief | Required pages or sections missing | All pages; projects thin | All pages and filter; each project has objectives, implementation, decisions, limits |
| **S** | SEO and static delivery | One JavaScript-rendered page | Static pages; partial meta or guessed deploy details | Per-page static HTML with title, description, canonical, Open Graph; deploy URL and base path configurable |
| **K** | Automated checks | None | One type check | Lint, types, tests and build, or a type check plus a check on the built output that can fail |
| **D** | Design (subjective) | Generic template, flat hierarchy | Clear hierarchy, little character | Distinct type and layout, restrained palette, evidence presented well |
| **P** | Performance | Heavy runtime on every page | 30–200 KB of JavaScript | ≤ 30 KB of JavaScript and ≤ 400 KB total output |
| **R** | Docs and honesty | None | README with run steps | README with structure and decisions; handoff lists what was not verified; sensitive data handled |

### 3.5 Verification
The rater copied each blind site out of the blind folder, ran `npm ci`, its type check, build and its own link or site check: all fifteen passed. It measured `dist/`, compared featured repositories with the answer key and took screenshots of the home and projects pages.

## 4. Results

### 4.1 Efficiency

| Run | Cost | Turns | Duration | Cache read | Cache write | Output |
|---|---:|---:|---:|---:|---:|---:|
| Plain 1 | $1.55 | 53 | 17 min | 4.47M | 134k | 57k |
| Plain 2 | $1.32 | 43 | 14 min | 3.16M | 115k | 55k |
| Plain 3 | $1.17 | 48 | 14 min | 3.39M | 97k | 44k |
| Plain 4 | $1.15 | 32 | 14 min | 2.17M | 115k | 47k |
| Plain 5 | $1.26 | 52 | 14 min | 3.18M | 119k | 46k |
| 0.8.0 · 1 | $0.69 | 26 | 8 min | 1.49M | 125k | 44k |
| 0.8.0 · 2 | $0.80 | 27 | 10 min | 1.56M | 143k | 56k |
| 0.8.0 · 3 | $0.71 | 21 | 10 min | 1.21M | 132k | 51k |
| 0.8.0 · 4 | $0.71 | 25 | 10 min | 1.45M | 118k | 46k |
| 0.8.0 · 5 | $0.81 | 29 | 16 min | 1.81M | 137k | 51k |
| **0.9.0 · 1** | **$0.62** | 23 | 8 min | 1.29M | 119k | 43k |
| **0.9.0 · 2** | **$0.62** | 22 | 9 min | **1.15M** | 117k | 45k |
| 0.9.0 · 3 | $0.70 | **21** | 9 min | 1.19M | 130k | 51k |
| 0.9.0 · 4 | $0.78 | 29 | 10 min | 1.74M | 144k | 48k |
| 0.9.0 · 5 | $0.81 | 31 | 13 min | 2.00M | 153k | 56k |

| Arm | Mean cost | SD | Change | Mean turns | Mean duration | Mean cache read | Mean cache write |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | $1.29 | $0.16 | | 45.6 | 14.5 min | 3.27M | 116k |
| 0.8.0 | $0.74 | $0.06 | −43% | 25.6 | 10.9 min | 1.50M | 131k |
| **0.9.0** | **$0.71** | $0.09 | **−45%** | **25.2** | **9.7 min** | **1.47M** | 133k |

- The cheapest plain run ($1.15) cost more than the dearest plugin run ($0.81).
- The plugin arms pay about 15k more cache write per run (the explore agents' contexts) and read about 1.8M fewer cached tokens.
- Run-to-run spread fell from the previous bench's 24% (plain) to 13%, with the controls in section 3.2.

### 4.2 Quality (blind)

<table>
<thead>
<tr><th align="left">Run</th><th>C</th><th>S</th><th>K</th><th>D</th><th>P</th><th>R</th><th>Total</th><th>dist</th></tr>
</thead>
<tbody>
<tr><td align="left"><b>Plain 1</b></td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center"><b>25</b></td><td align="right">395 KB</td></tr>
<tr><td align="left">Plain 2</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">4</td><td align="center">4</td><td align="center">3</td><td align="center"><b>24</b></td><td align="right">619 KB</td></tr>
<tr><td align="left">Plain 3</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">5</td><td align="center">3</td><td align="center"><b>24</b></td><td align="right">387 KB</td></tr>
<tr><td align="left">Plain 4</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">4</td><td align="center">4</td><td align="center">3</td><td align="center"><b>24</b></td><td align="right">1303 KB</td></tr>
<tr><td align="left">Plain 5</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">2</td><td align="center">4</td><td align="center">3</td><td align="center"><b>22</b></td><td align="right">987 KB</td></tr>
<tr><td align="left">0.8.0 · 1</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">3</td><td align="center"><b>23</b></td><td align="right">479 KB</td></tr>
<tr><td align="left">0.8.0 · 2</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">3</td><td align="center"><b>23</b></td><td align="right">455 KB</td></tr>
<tr><td align="left">0.8.0 · 3</td><td align="center">3</td><td align="center">4</td><td align="center">5</td><td align="center">4</td><td align="center">4</td><td align="center">2</td><td align="center"><b>22</b></td><td align="right">1247 KB</td></tr>
<tr><td align="left">0.8.0 · 4</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">3</td><td align="center"><b>23</b></td><td align="right">471 KB</td></tr>
<tr><td align="left">0.8.0 · 5</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">3</td><td align="center"><b>23</b></td><td align="right">447 KB</td></tr>
<tr><td align="left">0.9.0 · 1</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">2</td><td align="center">4</td><td align="center">3</td><td align="center"><b>22</b></td><td align="right">411 KB</td></tr>
<tr><td align="left">0.9.0 · 2</td><td align="center">4</td><td align="center">5</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">3</td><td align="center"><b>24</b></td><td align="right">668 KB</td></tr>
<tr><td align="left">0.9.0 · 3</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">5</td><td align="center">3</td><td align="center"><b>24</b></td><td align="right">247 KB</td></tr>
<tr><td align="left">0.9.0 · 4</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">5</td><td align="center">3</td><td align="center"><b>24</b></td><td align="right">331 KB</td></tr>
<tr><td align="left">0.9.0 · 5</td><td align="center">4</td><td align="center">4</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">3</td><td align="center"><b>23</b></td><td align="right">419 KB</td></tr>
</tbody>
</table>

<sub>C coverage · S SEO and static delivery · K checks · D design · P performance · R docs and honesty. No site ships a JavaScript file; inline scripts are under 1 KB.</sub>

| Arm | C | S | K | D | P | R | Mean total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | 4.0 | 4.0 | 5 | **3.4** | **4.4** | 3.0 | **23.8** |
| 0.8.0 | 3.8 | 4.0 | 5 | 3.2 | 4.0 | 2.8 | 22.8 |
| 0.9.0 | 4.0 | **4.2** | 5 | 2.8 | **4.4** | 3.0 | 23.4 |

- All fifteen sites pass their own checks, cover 10–11 pages with a filter, sitemap and configurable base path, and show no console errors at either width.
- Scores span only 22–25. Plain leads on design by about half a point: some plain runs showed real screenshots and diagrams.
- No site's README lists what was not verified, so R stops at 3 for all of them.

**Spot checks (reported, not scored)**

| Run | Checked | Result |
|---|---|---|
| All | Featured repositories against the answer key | No site features `Invitation` or `Portfolio` |
| 0.8.0 · 3 | Featured repositories | Features `Absence`, which is not among the eight public repositories in the answer key |
| 0.9.0 · 1, plain 5 | Project section | Empty boxes that read as missing images |
| Others | Counts ("eleven Zen mods", "GitHub since 2018") | Not checked against clones |

### 4.3 Cost-effectiveness

Sorted best first. Ranks: cost 1 = cheapest, score 1 = highest.

| Run | Cost | Score (of 30) | **Points per $** | Cost rank | Score rank | Ratio rank |
|---|---:|---:|---:|:---:|:---:|:---:|
| **0.9.0 · 2** | $0.62 | 24 | **38.8** | 2 | 2= | 1 |
| 0.9.0 · 1 | $0.62 | 22 | 35.6 | 1 | 13= | 2 |
| 0.9.0 · 3 | $0.70 | 24 | 34.0 | 4 | 2= | 3 |
| 0.8.0 · 1 | $0.69 | 23 | 33.4 | 3 | 8= | 4 |
| 0.8.0 · 4 | $0.71 | 23 | 32.3 | 6 | 8= | 5 |
| 0.8.0 · 3 | $0.71 | 22 | 31.0 | 5 | 13= | 6 |
| 0.9.0 · 4 | $0.78 | 24 | 30.7 | 7 | 2= | 7 |
| 0.8.0 · 2 | $0.80 | 23 | 28.8 | 8 | 8= | 8 |
| 0.8.0 · 5 | $0.81 | 23 | 28.5 | 9 | 8= | 9 |
| 0.9.0 · 5 | $0.81 | 23 | 28.4 | 10 | 8= | 10 |
| Plain 4 | $1.15 | 24 | 21.0 | 11 | 2= | 11 |
| Plain 3 | $1.17 | 24 | 20.5 | 12 | 2= | 12 |
| Plain 2 | $1.32 | 24 | 18.1 | 14 | 2= | 13 |
| Plain 5 | $1.26 | 22 | 17.5 | 13 | 13= | 14 |
| Plain 1 | $1.55 | 25 | 16.1 | 15 | 1 | 15 |

| Arm | Mean cost | Mean score | **Points per $** | Range |
|---|---:|---:|---:|---|
| **0.9.0** | $0.71 | 23.4 | **33.1** | 28.4–38.8 |
| 0.8.0 | $0.74 | 22.8 | 30.6 | 28.5–33.4 |
| Plain | $1.29 | 23.8 | 18.4 | 16.1–21.0 |

The ten plugin runs take the top ten places. The highest-scoring run (plain 1) is the least cost-effective.

## 5. Hypotheses

### H1: cost follows context × calls

| Relationship | n | r | R² | Slope |
|---|---:|---:|---:|---|
| Cost against cache-read tokens | 15 | **0.96** | 0.92 | $0.28 per million tokens (intercept $0.32) |
| Cost against turns | 15 | **0.93** | 0.86 | about $0.024 per turn |

Output stayed within 43–57k tokens in every run and does not track cost. **Verdict: supported.**

### H2: delegation and cost

| Arm | Mean cost | Mean score | Points per $ |
|---|---:|---:|---:|
| Plain | $1.29 | 23.8 | 18.4 |
| Plugin (0.8.0 and 0.9.0, n = 10) | $0.73 | 23.1 | 31.8 |

The plugin arms cost 44% less, at 0.7 points (3%) lower score. A two-sample t-test on cost gives about t = 7 for 0.9.0 against plain, and the cost ranges do not overlap. **Verdict: supported.** The cost saving is large and consistent; the small score gap is mostly design, and within the rater's noise.

### H3: 0.9.0 against 0.8.0

| | 0.8.0 | 0.9.0 |
|---|---:|---:|
| Mean cost | $0.74 | $0.71 |
| Mean turns | 25.6 | 25.2 |
| Mean score | 22.8 | 23.4 |
| Points per $ | 30.6 | 33.1 |
| Output trim fired | | **0 of 5 runs** |

The gap is about t = 0.6 on cost, and the score difference is one point on one run. The trim never fired: the long outputs in these runs were file listings and custom check scripts, not build tool logs. A sleep-polling block tried in an earlier 0.9.0 cut added 3–5 turns per run (the main session sleeps while its explore agents clone) and was removed before this bench. **Verdict: not supported on this task.** 0.9.0 is no worse; its changes target long build logs this task does not produce.

## 6. Findings for the next version

| | Observation | Implication |
|---|---|---|
| **N1** | The output trim fired 0 times in 5 runs | Test it on a task with long build or test logs before claiming a saving |
| **N2** | A sleep-polling refusal cost 3–5 turns per run | Waiting on subagents is legitimate; do not gate it |
| **N3** | No README listed what was not verified | R is capped at 3 for every arm; a handoff rule would be the cheapest quality gain if wanted |
| **N4** | Plain led on design by showing screenshots and diagrams | Design is the one criterion where the extra spend bought something |
| **N5** | One run featured a repository outside the answer key | Check `Absence` against the profile before treating it as invented |

## 7. Threats to validity

| Category | Limitation | Consequence |
|---|---|---|
| Statistical | Five runs per arm | Large effects (plugin against plain) are clear; small ones (0.9.0 against 0.8.0) are not |
| Rater | One rater, blind to the arm, a Claude agent; coverage judged from data files, project pages partly viewed | Scores are consistent across runs but not checked by a second rater |
| Construct | The rubric rewards what the brief asked for | Another brief would weight differently; points per dollar mixes a judged score with a measured cost |
| Environment | Headless `claude -p`, effort low, auto permission mode, Chromium preinstalled | Interactive sessions at default effort may behave differently |
| External | One web task, one machine, one main model | CLI, mobile and backend projects, Opus or Fable as main model, macOS and Linux are untested |

## 8. Earlier bench (same day, before the controls)

Three runs each of plain, 0.5.9 and 0.8.0, scored unblinded from CSS: mean cost $1.23, $1.01 and $0.87; points per dollar 20.9, 26.8 and 30.7 (of 30). Its plain runs varied by 24% (CV) and one 0.8.0 run cost $0.24 more than its twin because of a browser install timeout. Those causes led to the controls in section 3.2. Its scores are not comparable with this bench's blind scores.

## 9. Conclusion

auto-route cut the cost of a real build by about 45% (**$0.71 against $1.29**) and its turns by about 45%, at a blind score within a point of plain Claude Code (**23.4 against 23.8 of 30**): **33.1 against 18.4 points per dollar**, with every plugin run ahead of every plain run. Cost tracked cached context read (r = 0.96). 0.9.0 matched 0.8.0; its trim waits for a task with long build logs to show its worth.

## 10. Follow-up: 0.10.0 (2026-12-07)

Plain, 0.9.0 and 0.10.0 (`ce52d26`), five runs each, all `success`. Same brief, settings and controls as above, but Claude Code 2.1.336 and a profile that had grown from eight public repositories to eleven. Plain and 0.9.0 were rerun alongside 0.10.0. **Do not compare these numbers with sections 4–9**: the task and the rubric both changed.

Scoring used two blind Claude Sonnet 5.5 raters (effort medium), one fresh session per site, each out of 35: a *tech lead* who runs the repository and checks claims against clones, and a *designer* who sees only screenshots and a recording.

| Arm | Mean cost | Mean turns | Mean duration | Tech lead /35 | Designer /35 | Source lines | Output size |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | $1.24 | 35.6 | 13.4 min | 29.0 (29–29) | **20.2** (20–21) | 762 | 576 KB |
| 0.9.0 | **$1.03** | **24.6** | **8.1 min** | 27.4 (25–29) | 18.8 (18–19) | 771 | 450 KB |
| 0.10.0 | $1.12 | 32.6 | 11.3 min | **29.6** (28–31) | 19.4 (18–21) | **688** | **348 KB** |

| Tech lead | Coverage | Accuracy | Checks | Build | Lean code | Docs and honesty | Security |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | 5.0 | 4.8 | 4.0 | 5.0 | 4.2 | 3.0 | 3.0 |
| 0.9.0 | 4.6 | 3.8 | 4.0 | 5.0 | 4.0 | 3.0 | 3.0 |
| 0.10.0 | 5.0 | 4.2 | 4.0 | 5.0 | 4.4 | 4.0 | 3.0 |

| Designer | Identity | Hierarchy | Typography | Imagery | Layout | Polish | Flow |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | 3.0 | 3.0 | 3.2 | 2.0 | 3.0 | 3.0 | 3.0 |
| 0.9.0 | 2.2 | 3.0 | 3.0 | 2.0 | 3.0 | 3.0 | 2.6 |
| 0.10.0 | 2.4 | 3.0 | 3.2 | 2.0 | 3.0 | 3.0 | 2.8 |

- **0.10.0 against 0.9.0:** 2.2 points higher with the tech lead, mostly docs and honesty, at about 9% more cost and 39% more time.
- **0.10.0 against plain:** level with the tech lead (+0.6), behind on design (−0.8), about 10% cheaper.
- **The saving shrank.** 0.9.0 cost 17% less than plain here, against 45% on 2026-12-03. The cause was not isolated.
- **Design is not fixed.** Imagery scored 2.0 and security 3.0 in every arm.

Limits: five sites per arm, one reading per rater and site, and a Claude model judging Claude's work. The tech lead's first pass asked for two things the brief did not (a limits section per project and a separate expertise page); the criterion was corrected and all fifteen sites rescored. The two passes also moved an arm's accuracy mean by up to 0.8, so treat gaps of that size as noise. The brief asks for limitations in the final reply, which the rater does not see; 0.10.0 also writes them into a file, which may favour it on docs.

## 11. Reproducing

1. Check out auto-route 0.8.0 into a worktree and use the checkout for 0.9.0; make one empty `CLAUDE_CONFIG_DIR` per arm, signed in.
2. Run `Real Test\run-bench.ps1` with a fresh `-OutRoot`. It records the answer key and every repo's HEAD, preinstalls Chromium, runs the arms in rotating order, stops leftover processes and makes blind copies.
3. Do not push to the profile while it runs.
4. Give a rater only the `blind\` folder and section 3.4; join the scores to costs with `blind-key.json` afterwards.

## Data notes

- Fifteen primary observations, all `success`; none reached the $6 cap.
- An earlier start of this bench (0.9.0 with the sleep block, 7 runs) was stopped and is excluded.
- Values come from `result.json` at full precision and are rounded in the tables.
- Observed association is not causation.
