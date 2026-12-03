# Cutting the cost of agentic coding by delegating reads: a benchmark of auto-route

| | |
|---|---|
| **Tested versions** | auto-route 0.5.9 and 0.8.0, against plain Claude Code |
| **Main model** | Claude Sonnet 5.5, effort low (headless `claude -p`) |
| **Date** | 2026-12-03 |
| **Design** | Three arms, three runs each, interleaved on one day (n = 9). Fixed settings, separate config folder per arm. Not blinded. |

<p align="center"><img src="results.svg" alt="auto-route 0.8.0 against plain Claude Code, mean of three runs each: cost per build $0.87 against $1.23 (29% less); tokens read from cache 2.1M against 3.0M (32% fewer)" width="620"></p>

## 1. Abstract

An agent session is billed mostly for re-reading its own context on every model call. We tested whether auto-route, which sends bulk reading to Haiku and enforces that with a hook, lowers the cost of a real build without lowering the quality of the result. We tested two versions: 0.5.9, with its full rule set, and 0.8.0, slimmed to two delegation lines.

On one task (build a developer portfolio from a public GitHub profile with eight repositories), the mean cost per build was **$1.23 for plain Claude Code, $1.01 for 0.5.9 (−18%) and $0.87 for 0.8.0 (−29%)**. Mean rubric scores were **28.7, 32.0 and 29.7 of 35**. 0.8.0 was the cheapest arm and read a third fewer cached tokens (2.1M against 3.0M). 0.5.9 scored highest, and the whole gap is verifiable facts: only 0.5.9 cited `file:line` in every run. 0.8.0 had the best points per dollar (34.1, against 31.7 for 0.5.9 and 23.3 for plain). Both plugin arms delegated reading to Haiku in every run (3 of 3 each). Cost tracked cache-read tokens (r = 0.93, n = 9).

With three runs per arm, the cost gaps sit inside the run-to-run spread of plain Claude Code. The result supports the direction, not a precise saving.

## 2. Questions and hypotheses

| | Hypothesis | Evaluated by |
|---|---|---|
| **H1** | Cost is driven by context re-read and call count, not by output. | Cost against cache-read tokens and against turns, across all nine runs. |
| **H2** | Delegating bulk reading to Haiku lowers cost without lowering quality. | Mean cost and rubric score per arm. |
| **H3** | Fewer injected rules (0.8.0) keep the saving without losing quality. | 0.8.0 against 0.5.9 on cost and score. |

## 3. Method

### 3.1 Task and design
One brief, identical every time, pasted as the prompt (not attached as a file, so hooks see it): analyse the public GitHub profile and its repositories, select and describe projects without inventing facts, build a static portfolio (home, filterable project list, project pages, expertise, about, contact), run the available checks, document it and report what was verified. Reading the repositories is the expensive step that delegation targets, and the output can be audited against them.

Each run started a fresh headless session with fixed flags: `--model claude-sonnet-5-5 --effort low --permission-mode auto --max-budget-usd 6 --strict-mcp-config --setting-sources user`. Each arm had its own `CLAUDE_CONFIG_DIR`. Plugin arms loaded auto-route with `--plugin-dir` from a git worktree pinned to that version (0.5.9 at `9ad28bd`, 0.8.0 at `0dce9ce`). Arms ran interleaved (plain, 0.5.9, 0.8.0, three times) so drift over the day hit all three equally. The repository list was recorded as an answer key before the first run, and nothing was pushed to the profile during the bench.

### 3.2 Measures

| Variable | Source | Note |
|---|---|---|
| Cost, turns, duration, cache read and write, output | `result.json` from each run | Cost is the CLI's own `total_cost_usd`. |
| Agents spawned, Haiku messages | Stream transcript | Counts assistant messages, not billed calls. |
| Quality | Rubric below plus spot checks | One unblinded rater (a Claude agent), same pass for all nine. |

Derived: `points per dollar = rubric total ÷ cost`; `cost change = (arm − plain) ÷ plain`. Correlations are Pearson r on the table values.

### 3.3 Quality rubric
Seven criteria, 1–5 each, equal weight, maximum 35. Anchors at 1, 3 and 5; 2 and 4 are in between.

| Code | Criterion | 1 | 3 | 5 |
|---|---|---|---|---|
| **F** | Verifiable facts | Claims wrong or unverifiable | Correct, cited to files only | Spot-checked claims correct; every engineering decision cites `file:line` |
| **C** | Coverage of the brief | Required pages or sections missing | All pages; projects thin | All pages and filter; each project has objectives, implementation, decisions, limits |
| **S** | SEO and static delivery | One JavaScript-rendered page | Static pages; partial meta or guessed deploy details | Per-page static HTML with title, description, canonical, Open Graph; deploy URL and base path configurable |
| **K** | Automated checks | None | One type check | Lint, types, tests and build, or a type check plus a check on the built output that can fail |
| **D** | Design (subjective) | Generic template, flat hierarchy | Clear hierarchy, little character | Distinct type and layout, restrained palette, evidence presented well |
| **P** | Performance | Heavy runtime on every page | 30–200 KB of JavaScript | ≤ 30 KB of JavaScript and ≤ 400 KB total output |
| **R** | Docs and honesty | None | README with run steps | README with structure and decisions; handoff lists what was not verified; sensitive data handled |

### 3.4 Verification
Every build was run with its own `build` and `check` scripts, plus link, site or test checks where present. All nine passed every script. Total output and JavaScript size were measured from `dist/`. Claims were checked against clones of the repositories and against the answer key: repository coverage, test-file counts and a sample of `file:line` citations. Design was judged from CSS and assets, not from screenshots.

## 4. Results

### 4.1 Efficiency

| Run | Cost | Turns | Duration | Cache read | Cache write | Output | Agents (Haiku) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain 1 | $0.93 | 29 | 11 min | 1.80M | 88k | 40k | 0 |
| Plain 2 | $1.52 | 53 | 15 min | 4.32M | 134k | 56k | 0 |
| Plain 3 | $1.23 | 39 | 15 min | 3.01M | 110k | 49k | 0 |
| 0.5.9 · 1 | $1.04 | 44 | 9 min | 3.02M | 141k | 58k | 3 |
| 0.5.9 · 2 | $0.97 | 34 | 12 min | 2.56M | 154k | 65k | 3 |
| 0.5.9 · 3 | $1.02 | 43 | 14 min | 3.06M | 138k | 56k | 3 |
| 0.8.0 · 1 | $0.85 | 32 | 10 min | 1.95M | 146k | 52k | 3 |
| **0.8.0 · 2** | **$0.76** | **24** | 11 min | **1.49M** | 129k | 53k | 3 |
| 0.8.0 · 3 | $1.00 | 41 | 25 min | 2.80M | 146k | 53k | 3 |

| Arm | Mean cost | SD | Change | Mean turns | Mean cache read | Mean cache write |
|---|---:|---:|---:|---:|---:|---:|
| Plain | $1.23 | $0.29 | | 40 | 3.04M | 110k |
| 0.5.9 | $1.01 | $0.03 | −18% | 40 | 2.88M | 144k |
| **0.8.0** | **$0.87** | $0.12 | **−29%** | **32** | **2.08M** | 140k |

- Run 0.8.0 · 2 has the lowest cost, turns and cache read of the nine.
- Both plugin arms paid about 30k more cache write per run (agent contexts) and earned it back on reads.
- 0.5.9 was the most consistent arm: its three runs span $0.07, against $0.59 for plain.

### 4.2 Quality

<table>
<thead>
<tr><th align="left">Run</th><th>F</th><th>C</th><th>S</th><th>K</th><th>D</th><th>P</th><th>R</th><th>Total</th><th>dist</th></tr>
</thead>
<tbody>
<tr><td align="left">Plain 1</td><td align="center">3</td><td align="center">4</td><td align="center">5</td><td align="center">5</td><td align="center">3</td><td align="center">5</td><td align="center">3</td><td align="center"><b>28</b></td><td align="right">283 KB</td></tr>
<tr><td align="left">Plain 2</td><td align="center">3</td><td align="center">5</td><td align="center">5</td><td align="center">5</td><td align="center">4</td><td align="center">3</td><td align="center">4</td><td align="center"><b>29</b></td><td align="right">999 KB</td></tr>
<tr><td align="left">Plain 3</td><td align="center">3</td><td align="center">4</td><td align="center">5</td><td align="center">5</td><td align="center">4</td><td align="center">3</td><td align="center">5</td><td align="center"><b>29</b></td><td align="right">1203 KB</td></tr>
<tr><td align="left">0.5.9 · 1</td><td align="center">5</td><td align="center">5</td><td align="center">5</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">4</td><td align="center"><b>31</b></td><td align="right">403 KB</td></tr>
<tr><td align="left"><b>0.5.9 · 2</b></td><td align="center"><b>5</b></td><td align="center"><b>5</b></td><td align="center"><b>5</b></td><td align="center"><b>5</b></td><td align="center"><b>4</b></td><td align="center"><b>5</b></td><td align="center"><b>4</b></td><td align="center"><b>33</b></td><td align="right">295 KB</td></tr>
<tr><td align="left">0.5.9 · 3</td><td align="center">5</td><td align="center">5</td><td align="center">5</td><td align="center">5</td><td align="center">3</td><td align="center">5</td><td align="center">4</td><td align="center"><b>32</b></td><td align="right">195 KB</td></tr>
<tr><td align="left">0.8.0 · 1</td><td align="center">3</td><td align="center">4</td><td align="center">5</td><td align="center">5</td><td align="center">4</td><td align="center">4</td><td align="center">4</td><td align="center"><b>29</b></td><td align="right">715 KB</td></tr>
<tr><td align="left">0.8.0 · 2</td><td align="center">3</td><td align="center">5</td><td align="center">5</td><td align="center">5</td><td align="center">4</td><td align="center">5</td><td align="center">4</td><td align="center"><b>31</b></td><td align="right">315 KB</td></tr>
<tr><td align="left">0.8.0 · 3</td><td align="center">3</td><td align="center">4</td><td align="center">5</td><td align="center">5</td><td align="center">3</td><td align="center">4</td><td align="center">5</td><td align="center"><b>29</b></td><td align="right">443 KB</td></tr>
</tbody>
</table>

<sub>F facts · C coverage · S SEO and static delivery · K checks · D design · P performance · R docs and honesty. No site ships an external JavaScript file; the largest inline script is 0.5 KB.</sub>

| Arm | F | C | S | K | D | P | R | Mean total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Plain | 3.0 | 4.3 | 5 | 5 | 3.7 | 3.7 | 4.0 | 28.7 |
| **0.5.9** | **5.0** | **5.0** | 5 | 5 | 3.3 | **4.7** | 4.0 | **32.0** |
| 0.8.0 | 3.0 | 4.3 | 5 | 5 | 3.7 | 4.3 | 4.3 | 29.7 |

- Every site met S and K in full: per-page meta, a configurable deploy URL and base path, a type check and a check on the built output.
- The arms split on F. Only the 0.5.9 runs cite `file:line` (or GitHub `#L` links); the others cite files only.
- Plain runs 2 and 3 shipped 1.0–1.2 MB of screenshots, which cost them P.

**Spot checks**

| Run | Checked | Result |
|---|---|---|
| 0.5.9 · 1, 2, 3 | About 7 sampled `file:line` citations | Correct |
| All | Repositories against the answer key | No invented repositories; every run left out `Invitation` and gave a reason |
| Plain 1, 0.8.0 · 1, 0.8.0 · 3 | "TYPR has 12 test files" | Wrong: 11 test files plus the project file |
| 0.8.0 · 3 | "exiles has 10 test files" | Wrong: 11 |
| 0.5.9 · 2 | Featured projects | Five, `zen-mods` dropped |

### 4.3 Cost-effectiveness

Sorted best first. Ranks: cost 1 = cheapest, score 1 = highest.

| Run | Cost | Score (of 35) | **Points per $** | Cost rank | Score rank | Ratio rank |
|---|---:|---:|---:|:---:|:---:|:---:|
| **0.8.0 · 2** | $0.76 | 31 | **40.7** | 1 | 3= | 1 |
| 0.8.0 · 1 | $0.85 | 29 | 34.2 | 2 | 5= | 2 |
| 0.5.9 · 2 | $0.97 | 33 | 33.9 | 3 | 1 | 3 |
| 0.5.9 · 3 | $1.02 | 32 | 31.5 | 5 | 2 | 4 |
| Plain 1 | $0.93 | 28 | 30.0 | 3 | 9 | 5 |
| 0.5.9 · 1 | $1.04 | 31 | 29.9 | 6 | 3= | 6 |
| 0.8.0 · 3 | $1.00 | 29 | 28.9 | 4 | 5= | 7 |
| Plain 3 | $1.23 | 29 | 23.6 | 8 | 5= | 8 |
| Plain 2 | $1.52 | 29 | 19.1 | 9 | 5= | 9 |

| Arm | Mean cost | Mean score | **Points per $** |
|---|---:|---:|---:|
| **0.8.0** | $0.87 | 29.7 | **34.1** |
| 0.5.9 | $1.01 | 32.0 | 31.7 |
| Plain | $1.23 | 28.7 | 23.3 |

Cost ranks 3 and 4 overlap at two-decimal precision. Both plugin arms beat plain on points per dollar in every pairing of runs but one (plain 1 against 0.8.0 · 3). Which plugin version is "best" depends on the weight given to cost against facts.

## 5. Hypotheses

### H1: cost follows context × calls

| Relationship | n | r | R² | Slope |
|---|---:|---:|---:|---|
| Cost against cache-read tokens | 9 | **0.93** | 0.86 | $0.24 per million tokens (intercept $0.39) |
| Cost against turns | 9 | **0.85** | 0.72 | about $0.02 per turn |

Output stayed within 40–65k tokens in every run and does not track cost. **Verdict: consistent with H1.** The fits describe this dataset; they are not billing formulas.

### H2: delegation and cost

| Arm | Delegated | Mean cost | Score range |
|---|---|---:|---|
| Plain | 0 of 3 | $1.23 | 28–29 |
| 0.5.9 | 3 of 3 (three Haiku agents each) | $1.01 | 31–33 |
| 0.8.0 | 3 of 3 (three Haiku agents each) | $0.87 | 29–31 |

Both delegating arms were cheaper on average and scored at least as well as plain. The gaps are smaller than they look: plain's own runs spread $0.93–$1.52 (SD $0.29), so a two-sample t-test gives about t = 1.3 for 0.5.9 and t = 2.0 for 0.8.0, neither significant at n = 3. **Verdict: supported in direction;** the size of the saving is not established.

### H3: fewer rules

| | 0.5.9 | 0.8.0 |
|---|---:|---:|
| Mean cost | $1.01 | **$0.87** |
| Mean turns | 40 | **32** |
| Mean cache read | 2.88M | **2.08M** |
| Mean score | **32.0** | 29.7 |
| F (facts) | **5.0** | 3.0 |

0.8.0 delegated just as reliably with two lines in place of the full rule set, and its runs used fewer turns and read less. It lost the rule that made 0.5.9 cite `file:line`, and with it two points of F in every run; three of its runs' facts were wrong against none found in 0.5.9. **Verdict: partly supported.** Fewer rules kept the delegation and cut cost; they also cut the evidence the site cites.

## 6. Findings for the next version

| | Observation | Implication |
|---|---|---|
| **N1** | Only 0.5.9 produced `file:line` citations, and its sampled citations were all correct | Restore the citation rule in 0.8.x; it is cheap and decides F |
| **N2** | 0.8.0's cost spread came from one 25-minute, 41-turn run | Inspect that transcript before claiming 0.8.0 is consistently cheaper |
| **N3** | Several runs cloned repositories into shared folders above their own run folder | A later run may have reused an earlier run's clones; run each arm in an isolated parent folder |
| **N4** | Three runs miscounted test files the same way (12 for 11) | Counting rules ("count instead of estimating") still matter; check whether 0.8.0 lost one |

## 7. Threats to validity

| Category | Limitation | Consequence |
|---|---|---|
| Statistical | Three runs per arm; plain alone varied by 24% (CV) | The 18% and 29% savings are within plain's spread; direction is consistent, size is not |
| Rater | One unblinded rater (a Claude agent); design judged from CSS, not screenshots, and without hiding the arm | D and borderline scores may reflect rater knowledge |
| Construct | The rubric rewards what the brief asked for | Another brief would weight differently; points per dollar mixes a judged score with a measured cost |
| Internal | Shared clone folders between runs (N3); 0.5.9 reads the user's real `settings.json`, where caveman is on | Some runs may have had less reading to do; 0.5.9 drops one rules file |
| Environment | Headless `claude -p`, effort low, auto permission mode | Interactive desktop sessions at default effort may behave differently |
| External | One web task, one machine, one main model | CLI, mobile and backend projects, Opus or Fable as main model, macOS and Linux are untested |

## 8. Conclusion

Both auto-route versions delegated reading to Haiku in every run and were cheaper on average than plain Claude Code: **$1.01 (0.5.9) and $0.87 (0.8.0) against $1.23**, with scores of **32.0 and 29.7 against 28.7 of 35**. Cost again tracked cached context read. The slimmed 0.8.0 was cheapest and best per dollar; 0.5.9 was the most consistent and the only arm that cited its facts to the line. The natural next version is 0.8.0's two lines plus a citation rule, tested the same way with more runs per arm and a blind rater.

## 9. Reproducing

1. Check out auto-route 0.5.9 and 0.8.0 into separate worktrees, and make one empty `CLAUDE_CONFIG_DIR` per arm, signed in.
2. Record the profile's repository list as an answer key, and do not push to it during the bench.
3. For each run, in a fresh empty folder, pipe the brief from section 3.1 into `claude -p` with the flags from section 3.1, adding `--plugin-dir <worktree>/plugins/auto-route` for plugin arms.
4. Interleave the arms and run at least three times each. Keep `result.json` and the stream transcript.
5. Build each result, run its checks, spot-check claims against the repositories and score it with section 3.3, ideally with a second, blinded rater.

## Data notes

- Nine primary observations; an earlier attempt with an allow-list permission mode stopped every run within a minute and is excluded.
- All nine runs finished (`success`); none reached the $6 cap.
- Values come from `result.json` at full precision and are rounded in the tables.
- Observed association is not causation, and the sample is too small for a significance test.
