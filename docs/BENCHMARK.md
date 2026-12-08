# Does auto-route lower the cost of a real build? Two benchmarks

| | Bench A | Bench B |
|---|---|---|
| **Date** | 2026-12-03 | 2026-12-07 |
| **Claude Code** | 2.1.323 | 2.1.336 |
| **Public repositories in the profile** | 8 | 11 |
| **Arms, five runs each** | plain, 0.8.0, 0.9.0 | plain, 0.9.0, 0.10.0 (unreleased) |
| **Raters** | one, out of 30 | tech lead and designer, each out of 35 |

Both: Claude Sonnet 5.5 at effort low as the main model, headless `claude -p`, one brief (build a portfolio site from a GitHub profile), arm order rotated, a separate config folder per arm, repository HEADs frozen, sites scored blind.

<p align="center"><img src="results.svg" alt="auto-route 0.9.0 against plain Claude Code, five runs each. Cost per build: $0.71 against $1.29 on 3 December, $1.03 against $1.24 on 7 December. Quality points per dollar: 33.1 against 18.4 on 3 December; on 7 December 26.5 against 23.3 (tech lead rater) and 18.2 against 16.3 (designer rater)." width="620"></p>

## 1. Answer

**auto-route 0.9.0, the released version, beat plain Claude Code on cost and on quality per dollar in both benches. How much depends on the bench.**

| | 3 December | 7 December |
|---|---|---|
| Cost per build | 45% less | 17% less |
| Quality points per dollar | 80% more | 14% more (code), 12% more (design) |
| Quality score itself | 0.4 of 30 behind plain | 1.6 (code) and 1.4 (design) of 35 behind plain |

Quote the range, not either number alone. The gain per dollar comes from the lower price, not from better sites.

## 2. Cost per build (top two charts)

| | A: plain | A: 0.9.0 | A: change | B: plain | B: 0.9.0 | B: change |
|---|---:|---:|---:|---:|---:|---:|
| Mean cost | $1.29 | $0.71 | **−45%** | $1.24 | $1.03 | **−17%** |
| Cost range | $1.15–1.55 | $0.62–0.81 | | $1.18–1.31 | $0.78–1.25 | |
| Mean turns | 45.6 | 25.2 | −45% | 35.6 | 24.6 | −31% |
| Mean duration | 14.5 min | 9.7 min | −33% | 13.4 min | 8.1 min | −40% |
| Mean cache read | 3.27M | 1.47M | −55% | 2.06M | 1.85M | −10% |

- In bench A every 0.9.0 run was cheaper than every plain run. In bench B the ranges overlap.
- Every auto-route run in both benches sent its survey to Haiku explore agents.

## 3. Quality per dollar (bottom two charts)

Mean score divided by mean cost. The scales differ, so compare plain with 0.9.0 inside a row, never rows with each other.

| Bench and rater | Plain score | Plain per $ | 0.9.0 score | 0.9.0 per $ | Change per $ |
|---|---:|---:|---:|---:|---:|
| 3 December, one rater, out of 30 | 23.8 | 18.4 | 23.4 | 33.1 | +80% |
| 7 December, code rater (tech lead), out of 35 | 29.0 | 23.3 | 27.4 | 26.5 | +14% |
| 7 December, design rater, out of 35 | 20.2 | 16.3 | 18.8 | 18.2 | +12% |

A cheaper but worse site can still win this measure, so read it next to the score.

## 4. Quality scores

The two rubrics are different instruments. Compare arms within a bench, never scores across benches.

**Bench A** (one rater, out of 30)

| Arm | Coverage | SEO | Checks | Design | Performance | Docs and honesty | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| Plain | 4.0 | 4.0 | 5.0 | 3.4 | 4.4 | 3.0 | **23.8** |
| 0.8.0 | 3.8 | 4.0 | 5.0 | 3.2 | 4.0 | 2.8 | 22.8 |
| 0.9.0 | 4.0 | 4.2 | 5.0 | 2.8 | 4.4 | 3.0 | 23.4 |

**Bench B** (two raters, out of 35 each)

| Tech lead | Coverage | Accuracy | Checks | Build | Lean code | Docs and honesty | Security | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Plain | 5.0 | 4.8 | 4.0 | 5.0 | 4.2 | 3.0 | 3.0 | 29.0 |
| 0.9.0 | 4.6 | 3.8 | 4.0 | 5.0 | 4.0 | 3.0 | 3.0 | 27.4 |
| 0.10.0 | 5.0 | 4.2 | 4.0 | 5.0 | 4.4 | 4.0 | 3.0 | **29.6** |

| Designer | Identity | Hierarchy | Typography | Imagery | Layout | Polish | Flow | Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Plain | 3.0 | 3.0 | 3.2 | 2.0 | 3.0 | 3.0 | 3.0 | **20.2** |
| 0.9.0 | 2.2 | 3.0 | 3.0 | 2.0 | 3.0 | 3.0 | 2.6 | 18.8 |
| 0.10.0 | 2.4 | 3.0 | 3.2 | 2.0 | 3.0 | 3.0 | 2.8 | 19.4 |

## 5. Why the saving shrank

The two benches differ in Claude Code version and in the size of the profile, so the cause is not isolated. What changed in the 0.9.0 runs from A to B: turns held at 25, while cache read rose from 1.47M to 1.85M tokens, cache write from 133k to 184k and output from 48k to 71k. The main session opened about ten times as many screenshots (4.2 a run against 0.4) and read more repository text itself. Plain moved too: 46 turns to 36 at about the same cost. Bench A's 0.9.0 also ran from the working checkout before its release commit.

## 6. Other versions

| Version | Bench | Mean cost | Against plain that day | Note |
|---|---|---:|---:|---|
| 0.8.0 | A | $0.74 | −43% | Within noise of 0.9.0 |
| 0.10.0 | B | $1.12 | −10% | Not released: better documentation, but 9% dearer and 39% slower than 0.9.0 |

## 7. What held in both benches

- auto-route cost less and took fewer turns than plain.
- Plain led on design.
- No arm was strong on imagery or evidence.

## 8. Limits

| Category | Limitation |
|---|---|
| Statistical | Five runs per arm. Score gaps of about a point are noise |
| Rater | Claude agents judging Claude's work. Bench B's accuracy mean moved by up to 0.8 between two readings of the same sites |
| Instrument | Bench B's tech lead first asked for two things the brief did not; the criterion was corrected and all fifteen sites rescored |
| Environment | Headless, effort low, auto permission mode. The saving moved a lot between two environments four days apart |
| External | One web task, one machine, one main model, auto-route alone. Other project types, Opus or Fable as main model, other skills installed, macOS and Linux are untested |

## 9. Detail and reproducing

Bench A's full report, with every run, its hypotheses and its method, is [this file as of c58077e](https://github.com/ITMERowe/exiles/blob/c58077e/docs/BENCHMARK.md). The bench script, brief, rubric and outputs are kept out of this repository.
