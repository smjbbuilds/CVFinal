# Expert roster

| Agent file | Name | Owns | Hands off to |
|---|---|---|---|
| `.claude/agents/orchestrator.md` | Marlow | Plan, assignments, `docs/handoff-log.md` | everyone |
| `.claude/agents/opencv-js-expert.md` | Ines | `countObjects()` in `worker.js`, `docs/opencv-js-functions.md` | wasm-worker-expert (memory), qa-tester |
| `.claude/agents/wasm-worker-expert.md` | Tavi | Worker startup and messaging, Mat deletion, `docs/wasm-worker-mat-deletion.md`, `docs/hang-troubleshooting.md` | qa-tester |
| `.claude/agents/indexeddb-expert.md` | Odette | `db.js`, Saved counts and Reset in `app.js`, `docs/indexeddb.md` | ui-designer, qa-tester |
| `.claude/agents/ui-designer.md` | Wren | `index.html`, `how-it-works.html`, `resources.html`, `styles.css` | qa-tester |
| `.claude/agents/qa-tester.md` | Pike | Release checklist and sign-off | orchestrator |

Skills (`.claude/skills/`): `opencv-mat-hygiene`, `worker-protocol`, `indexeddb-store`, `netlify-static-deploy`.
Knowledge (`knowledge/<agent>/docs`, `knowledge/<agent>/examples`): source-linked notes and runnable snippets per agent.
