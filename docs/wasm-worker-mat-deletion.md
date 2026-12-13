# WebAssembly, the Web Worker, and Mat deletion

Sources:
- Using OpenCV.js: https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html
- Build OpenCV.js (Emscripten): https://docs.opencv.org/4.x/d4/da1/tutorial_js_setup.html
- MDN WebAssembly concepts: https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Concepts
- MDN Using Web Workers: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
- MDN Transferable objects: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects

## What WebAssembly is doing here
OpenCV is C++. Emscripten compiles it to a WebAssembly module plus JavaScript glue; `opencv.js` bundles both. Wasm runs at near-native speed in a sandbox and can't touch the DOM — it only works through JS. That's why pixels go in as `ImageData` and come back as a byte array.

## Load once, in a worker
```js
// worker.js
importScripts('https://docs.opencv.org/4.10.0/opencv.js'); // cross-origin importScripts is allowed
if (cv.getBuildInformation) ready();
else if (typeof cv.then === 'function') cv.then((m) => { self.cv = m; ready(); });
else cv.onRuntimeInitialized = ready;
```
- The worker is created once (`new Worker('worker.js')`) when the page loads and reused for every count. The ~10 MB download and Wasm compile happen once.
- **Gotcha:** in 4.x `cv` is a *thenable*. Never `resolve(cv)` or `await` it inside a Promise you return — the Promise machinery keeps calling `.then` on the module and the tab locks up. Use the callback form above.
- Version is pinned (4.10.0) so a CDN update can't change behavior mid-semester.

## Message protocol
| Direction | Message | Transfer list |
|---|---|---|
| page → worker | `{type:'count', width, height, pixels: ArrayBuffer, settings}` | `[pixels]` |
| worker → page | `{type:'ready', version}` | — |
| worker → page | `{type:'result', pixels, mask, count, items, avgArea, background, removedAsNoise, ms}` | `[pixels.buffer, mask.buffer]` |
| worker → page | `{type:'error', message}` | — |

Transferring moves the buffer with no copy (the sender's copy becomes empty), so the page sends a *copy* of the original pixels and keeps the original for re-runs when a slider moves. If a count is running when a slider changes, the page sets `pending` and runs once more when the result arrives (no queue pile-up).

## Mat deletion
Mats live in the Emscripten heap, which JavaScript's garbage collector never frees. Pattern used in `worker.js`:
```js
const mats = []; const track = (m) => { mats.push(m); return m; };
try {
  const gray = track(new cv.Mat());
  // ...every Mat, MatVector and kernel goes through track()
  return { pixels: new Uint8ClampedArray(rgba.data) }; // copy out BEFORE deleting
} finally {
  for (const m of mats) m.delete();
}
```
`cv.Size`, `cv.Point` and `cv.Scalar` are plain value objects and don't need deleting.

## Checking for leaks
Run the same photo 30 times (move a slider back and forth) and watch the worker's memory in Chrome Task Manager — it should stay flat.
