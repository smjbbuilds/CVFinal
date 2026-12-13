# Hang and "never loads" troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Tab freezes at 100% CPU right after opencv.js loads | `cv` is a thenable; resolving a Promise with it (or `await`ing it from an async function that returns it) recurses forever | Unwrap with `cv.then(m => {...})` and don't return `m` from an async function |
| Page stutters while counting | OpenCV running on the main thread | Do all `cv.*` work in `worker.js` |
| Status stuck on "Loading OpenCV.js" | CDN blocked or offline; `importScripts` throws | Worker posts `{type:'error'}`; check the Network tab; self-host opencv.js |
| Memory climbs with every slider move | Mats not deleted | `track()` + `finally { m.delete() }` |
| Result image is blank or garbage | Read `mat.data` after `delete()` | Copy into a new `Uint8ClampedArray` first |
| `cv.watershed` throws | Image not 8-bit 3-channel, or markers not CV_32S | `cvtColor(RGBA2RGB)`; markers come from `connectedComponents` |
| Everything is one blob | Background guessed wrong | Set Background manually; check the Mask view |
| Old `worker.js` after deploy | Browser cache | `must-revalidate` header for `*.js`; hard refresh |
| Reset does nothing | Another tab holds the DB open | `onversionchange` closes connections; the app reports `onblocked` |
| Native `confirm()` freezes automation | Modal dialogs block the event loop | Two-click confirm pattern |

Sources: https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html · https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers · https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB
