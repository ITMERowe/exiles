---
name: crew-legend
description: Explains what hideout's band and crew panel show. Use when the user asks what a bar, pill, colour, crab or number in the band or the /agents-info panel means.
---

Answer from this legend, in one or two lines. Point to `/agents-info` to toggle the panel.

- **Band, usage row:** `5H` and `7D` pills show `% left` of each plan window; `↻` is the time to reset. Red below 20% left.
- **Band, flow row:** task progress of the current plan; `Tasks n/m`.
- **Crew button:** `▸ N running`, or `▸ crew` when idle. Opens the panel.
- **Panel, main row:** the main session: `ctx N%` of its context window, then session-wide cost, tokens and time (subagents included), on the last line beside the last action.
- **Panel, agent rows:** one per subagent. Colour is its model (or tier); tag is its agent type. The bar shows only while it runs and reports steps; the step leads its second line. `ctx N%` is that agent's context.
- **Panel, tasks:** one line each: ◐ running, ○ pending, done ticked.
- **Tavern:** crabs are agents; a crab out of the tavern is working.