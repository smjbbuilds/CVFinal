# Count It

Count It is a browser app that counts items in a photo: parts on a workbench, stock in a bin, tablets on a tray. It splits items that touch, numbers each one, and saves every count with a thumbnail so you can look back at it later.

**Live app:** https://count-it-cv.netlify.app
**Repo:** https://github.com/smjbbuilds/CVFinal

Built for CAI 2840 Computer Vision (Miami Dade College) as the final project.

## What it uses
| Requirement | Where |
|---|---|
| **OpenCV.js**: real computer vision | `worker.js` runs blur → lighting flattening (morphological surface estimate) → Otsu → opening → hole fill (contours) → distance transform → per-blob watershed seeds → measurement and drawing |
| **WebAssembly in a Web Worker** | `worker.js` loads opencv.js (C++ compiled to Wasm) **once** with `importScripts`. Pixels are transferred in and out. Every `cv.Mat` is deleted in `finally`. |
| **IndexedDB** | `db.js` stores saved counts (with JPEG Blob thumbnails), which persist across refreshes. **Reset app data** deletes the database. |
| **Pages** | `index.html` (app), `how-it-works.html`, `resources.html` |
| **Netlify** | `netlify.toml` (publish root, `.wasm` and `.js` headers) |
| **Samples** | `samples/washers-on-workbench.jpg` (26 items), `samples/tablets-on-tray.jpg` (34 items), plus the 20-image `test-set/` |

## Final Project deliverables
| Item | Where |
|---|---|
| Live app | https://count-it-cv.netlify.app |
| How it works page | https://count-it-cv.netlify.app/how-it-works.html |
| 20-image test set with ground truth | [`test-set/`](test-set/) (`manifest.json` has the true counts), run live at https://count-it-cv.netlify.app/test.html |
| Slides (PDF) | [`presentation/CountIt_Slides_SadeBobb.pdf`](presentation/CountIt_Slides_SadeBobb.pdf) |
| Two-page paper (PDF) | [`presentation/CountIt_Paper_SadeBobb.pdf`](presentation/CountIt_Paper_SadeBobb.pdf) |
| Techniques | 7 techniques from 4 groups: filtering (Gaussian blur), morphology (surface estimate, opening), segmentation (Otsu, distance transform + watershed), shape analysis (contours, connected components) |

**Test set results (live, Chrome, Dec 13 2026):** 13/20 exact, 455/470 items found, 2.3% mean count error, 25 ms per image. The first version scored 8/20 with 33.8% error.

## Agent team
The work is split across a Claude Code agent team in `.claude/agents/`:

| Agent | Persona | Model | Owns |
|---|---|---|---|
| orchestrator | Marlow | opus | Plan, assignments, handoff log |
| opencv-js-expert | Ines | opus | CV pipeline |
| wasm-worker-expert | Tavi | sonnet | Worker, Wasm loading, Mat deletion |
| indexeddb-expert | Odette | sonnet | Storage, Reset |
| ui-designer | Wren | sonnet | Pages, styles, copy |
| qa-tester | Pike | haiku | Release checklist |

- Skills: `.claude/skills/*/SKILL.md`
- Knowledge: `knowledge/<agent>/docs` and `knowledge/<agent>/examples`
- Why each model: [`docs/agent-brains.md`](docs/agent-brains.md) · Roster: [`docs/expert-roster.md`](docs/expert-roster.md)
- **Who did what:** [`docs/handoff-log.md`](docs/handoff-log.md)

## Research
See [`docs/README.md`](docs/README.md): OpenCV.js functions, Wasm/Worker/Mat deletion, IndexedDB, Netlify static serving, and hang troubleshooting.

## Run locally
Any static server works, for example `python3 -m http.server 8080`, then open http://localhost:8080. Opening the file directly (`file://`) won't work, because workers and module scripts need http.
