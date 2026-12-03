---
name: route-check
description: Says which auto-route agent and model a task would go to, and why. Use when the user asks "which agent would handle X", "why did it delegate", or "what model runs Y".
---

Pick one row, answer in two lines: agent and model, then the reason.

| Agent | Model | Takes |
|---|---|---|
| (main session) | session model | small reads, edits, builds, steps that depend on each other |
| `auto-route:explore` | haiku | broad search across many files or repos; "where is X", "what calls Y" |
| `auto-route:reader` | haiku | reading a doc, post or long file and returning what matters |
| `auto-route:verifier` | haiku | build, lint, typecheck and test runs with long output |
| `auto-route:heavy` | opus | messy code, root-cause debugging, multi-file invariants |
| `auto-route:reviewer` | opus | review of risky diffs: auth, money, migrations, deletion, security |
| `auto-route:fable` | fable | only when the user asks for Fable |

The survey gate refuses the main session cloning or listing many repos until an explore agent (`auto-route:explore` or built-in `Explore`) has run. A model the caller names beats the pin; forks inherit the session model.