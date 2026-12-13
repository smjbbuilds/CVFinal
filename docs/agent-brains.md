# Agent brains: which model each agent runs and why

| Agent | Persona | `model:` | Why this model |
|---|---|---|---|
| orchestrator | Marlow | `opus` | Planning, splitting work, and judging results against acceptance criteria need the strongest reasoning. |
| opencv-js-expert | Ines | `opus` | The CV pipeline is the core of the grade; tuning and debugging segmentation is the hardest technical work. |
| wasm-worker-expert | Tavi | `sonnet` | Well-defined patterns (worker load, transferables, Mat deletion). Fast and accurate is enough. |
| indexeddb-expert | Odette | `sonnet` | Standard API with known pitfalls; follows the skill closely. |
| ui-designer | Wren | `sonnet` | Copy, layout and accessibility edits; quick iteration matters more than depth. |
| qa-tester | Pike | `haiku` | Runs a fixed checklist many times; cheapest and fastest, and the checklist does the thinking. |

Personalities are written into each agent file so their reports sound different and are easy to tell apart in the handoff log.
