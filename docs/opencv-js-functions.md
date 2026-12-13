# OpenCV.js functions used in Count It

Sources:
- Using OpenCV.js: https://docs.opencv.org/4.x/d0/d84/tutorial_js_usage.html
- Thresholding: https://docs.opencv.org/4.x/d7/dd0/tutorial_js_thresholding.html
- Morphological ops: https://docs.opencv.org/4.x/d4/d76/tutorial_js_morphological_ops.html
- Contours: https://docs.opencv.org/4.x/d5/daa/tutorial_js_contours_begin.html
- Watershed: https://docs.opencv.org/4.x/d7/d1c/tutorial_js_watershed.html

| Step | Call | Notes |
|---|---|---|
| Pixels in | `cv.matFromImageData(imageData)` | Worker has no DOM, so `cv.imread` (which takes an `<img>`/canvas) isn't available. ImageData is built from the transferred buffer. |
| Color | `cv.cvtColor(src, dst, cv.COLOR_RGBA2GRAY)` / `COLOR_RGBA2RGB` | `cv.watershed` needs an 8-bit **3-channel** image. |
| Smooth | `cv.GaussianBlur(src, dst, new cv.Size(5,5), 0)` | Calms surface texture before thresholding. |
| Threshold | `cv.threshold(src, dst, 0, 255, cv.THRESH_BINARY_INV + cv.THRESH_OTSU)` | Otsu picks the value; input must be single channel. `_INV` when the surface is lighter than the items. |
| Clean | `cv.morphologyEx(src, dst, cv.MORPH_OPEN, kernel, anchor, 2)` with `cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(3,3))` | Opening = erode then dilate; removes white specks. |
| Fill holes | `cv.findContours(bw, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE)` then `cv.drawContours(filled, contours, -1, white, -1)` | Negative thickness fills the interior, so washer holes disappear. |
| Sure background | `cv.dilate(filled, sureBg, kernel, anchor, 3)` | |
| Distance | `cv.distanceTransform(filled, dist, cv.DIST_L2, 5)` | Output is CV_32F. |
| Sure foreground | `cv.threshold(dist, fg, k * max, 255, cv.THRESH_BINARY)` then `convertTo(CV_8U)` | `k` is the "split strength" slider (0.2–0.9). `max` from `cv.minMaxLoc(dist).maxVal`. |
| Unknown | `cv.subtract(sureBg, fg, unknown)` | |
| Markers | `cv.connectedComponents(fg, markers)` | Labels are CV_32S. Add 1 so background is 1, not 0 — watershed treats 0 as "unknown". Set unknown pixels to 0. |
| Split | `cv.watershed(rgb, markers)` | Boundaries become -1. |
| Draw | `cv.circle`, `cv.putText(img, text, org, cv.FONT_HERSHEY_SIMPLEX, scale, color, thickness, cv.LINE_AA)` | |
| Out | `cv.cvtColor(out, rgba, cv.COLOR_RGB2RGBA)`; copy `rgba.data` into a `Uint8ClampedArray` | Copy **before** `delete()` — `.data` is a view into Wasm memory. |

## v2/v3 additions (after the test set exposed failures)
| Step | Call | Why |
|---|---|---|
| Background side | `cv.threshold(gray, tmp, 0, 255, THRESH_BINARY + THRESH_OTSU)` returns the Otsu value; compare it to the **median** brightness | v1 compared the border to the mean, and vignetting made the border darker than the mean, so it guessed wrong |
| Flatten lighting | `cv.resize` to ¼ size → `cv.morphologyEx(MORPH_CLOSE or MORPH_OPEN, MORPH_RECT k×k)` → `cv.GaussianBlur(σ=3)` → `cv.resize` back → `cv.subtract` | Removes light falloff before Otsu. k ≈ 45% of the short side (81 px at 960×720), tuned over 31/45/61/81 |
| Per-blob seeds | `cv.connectedComponents(filled)` then, in JS, the max distance per blob; seed = dist > k × own max | A global max erased seeds for small items next to big ones |

## Test-set results (live worker)
| Version | Exact /20 | Items /470 | Mean error |
|---|---|---|---|
| v1 | 8 | 344 | 33.8% |
| v2 | 12 | 449 | 3.3% |
| v3 (final) | 13 | 455 | 2.3% |

## Tuning on the two samples (v1, Python prototype with the same steps)
| Sample | Real items | No split | Split 0.5 | Split 0.7 |
|---|---|---|---|---|
| washers-on-workbench.jpg | 26 | 13 | **26** | 21 |
| tablets-on-tray.jpg | 34 | 19 | 21 | **34** |

So the default is 0.5, and the tablets sample button sets 0.7.
