---
name: opencv-mat-hygiene
description: Rules and a code pattern for creating, using and deleting OpenCV.js Mats without leaking WebAssembly memory. Use whenever writing or reviewing code that calls cv.*.
---

# OpenCV.js Mat hygiene

Mats live in the Emscripten (WebAssembly) heap, which JavaScript never garbage-collects. Source: https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html

## Pattern
```js
const mats = [];
const track = (m) => { mats.push(m); return m; };
try {
  const src = track(cv.matFromImageData(imageData));
  const gray = track(new cv.Mat());
  cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
  const out = new Uint8ClampedArray(gray.data); // copy BEFORE delete
  return out;
} finally {
  for (const m of mats) m.delete();
}
```

## Checklist
- [ ] Every `new cv.Mat()`, `cv.Mat.zeros()`, `.clone()`, `new cv.MatVector()`, `cv.getStructuringElement()` and `cv.matFromImageData()` is wrapped in `track()`.
- [ ] Nothing reads `.data` after `delete()`.
- [ ] `cv.Size`, `cv.Point`, `cv.Scalar` are value objects, so they aren't tracked.
- [ ] In-place ops (`cv.GaussianBlur(gray, gray, …)`) are fine.
