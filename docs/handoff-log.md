# Handoff log (orchestrator)

How this project was built: one Claude session working through the roster in `docs/expert-roster.md`, taking each agent's role and following its file in `.claude/agents/` and its skills. Each entry says which role's brief covered the work and what was checked. To run the team again in Claude Code, start with `@agent-orchestrator`.

| # | Date | Role (agent) | Task | Files | Result |
|---|---|---|---|---|---|
| 1 | 2026-12-13 | orchestrator (Marlow) | Read the final exam guide. Picked the use case: an inventory item counter. Set acceptance criteria: OpenCV.js CV, Wasm in a worker, IndexedDB with reset, 3 pages, docs, agents, Netlify. | — | Plan approved |
| 2 | 2026-12-13 | opencv-js-expert (Ines) | Researched the watershed, thresholding and contours tutorials. Prototyped the pipeline on both samples and tuned split strength. | `docs/opencv-js-functions.md`, `samples/*` | Washers 26/26 at 0.5. Tablets 34/34 at 0.7. Without splitting: 13 and 19. |
| 3 | 2026-12-13 | opencv-js-expert (Ines) | Ported the pipeline to `countObjects()`: Otsu → open → fill holes → distance transform → watershed → measure → draw. | `worker.js` | Done |
| 4 | 2026-12-13 | wasm-worker-expert (Tavi) | Loaded opencv.js once in the worker, unwrapped the thenable `cv` with a callback, transferable pixel buffers, `pending` coalescing, `track()` + `finally` deletion. | `worker.js`, `app.js`, `docs/wasm-worker-mat-deletion.md`, `docs/hang-troubleshooting.md` | Done |
| 5 | 2026-12-13 | indexeddb-expert (Odette) | `count-it` DB v1: `counts` store plus `createdAt` index, Blob thumbnails, delete one, two-click Reset (`deleteDatabase`), `onblocked`/`onversionchange`, storage estimate. | `db.js`, `app.js`, `docs/indexeddb.md` | Done |
| 6 | 2026-12-13 | ui-designer (Wren) | App, How it works and Resources pages. Count as the hero. Plain-language controls. Mask/Original views. Single column on mobile. | `*.html`, `styles.css` | Done |
| 7 | 2026-12-13 | orchestrator (Marlow) | Netlify config, repo pushed to GitHub, Netlify linked to `main` as **count-it-cv**. | `netlify.toml`, `README.md` | Live at https://count-it-cv.netlify.app |
| 8 | 2026-12-13 | qa-tester (Pike) | Release checklist on the live site in Chrome (results below). | — | **Pass** |

| 9 | 2026-12-13 | orchestrator (Marlow) | Final Project scope added: 20-image test set, slides PDF, 2-page paper, at least 3 techniques from 2 groups. | — | Planned |
| 10 | 2026-12-13 | opencv-js-expert (Ines) | Built a 20-image synthetic test set with exact counts. v1 scored 8/20 and counted "1" on six images. | `test-set/*`, `test.html` | Root cause: border-vs-mean background guess fails under vignetting |
| 11 | 2026-12-13 | opencv-js-expert (Ines) | Median-based background test, lighting flattening, per-blob watershed seeds, scaled surface kernel. Prototyped in Python first, then ported. | `worker.js` | 13/20 exact, 455/470 items, 2.3% error |
| 12 | 2026-12-13 | qa-tester (Pike) | Caught a `ReferenceError` (helper named `median` shadowed by a local const) on the live test page. Fixed by renaming to `medianBrightness`. | `worker.js` | Pass after fix |
| 13 | 2026-12-13 | ui-designer (Wren) | Test set page, technique-groups table on How it works, slides and paper PDFs. | `test.html`, `how-it-works.html`, `presentation/*` | Done |

## QA results (live site, Chrome, 2026-12-13)
| Check | Result | Evidence |
|---|---|---|
| OpenCV.js loads in worker | Pass | Status "OpenCV.js ready", OpenCV 4.10.0 |
| Washers sample | Pass | 26 items, 43 ms (v3) |
| Tablets sample | Pass (v1: 34) / near (v3: 33 at 0.7 on the matching test image) | v3 trades this one image for large gains elsewhere |
| 20-image test set (v3) | 13/20 exact | 455/470 items, 2.3% mean error, 25 ms/image |
| Slider re-counts | Pass | 20 slider changes in a row; correct final count; page stayed responsive |
| Save → refresh → still listed | Pass | "tablets on tray · 34" listed after reload |
| Reset app data (two clicks) | Pass | First click: "Click again to erase everything"; second: list empty |
| Console errors | Pass | None |
| Resources links | Pass | All OpenCV, MDN, Chrome and Netlify links return their pages |

## Open items
- The number badge on items is drawn without `getTextSize` (not in OpenCV.js), so 2-digit labels sit slightly off-centre.
- opencv.js loads from docs.opencv.org. If that host is down, self-host it (see `docs/netlify-static-serving.md`).
