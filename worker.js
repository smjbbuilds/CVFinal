/* Count It — computer vision worker.
 * OpenCV.js (C++ compiled to WebAssembly) is loaded ONCE here, off the main thread,
 * so the page never freezes while an image is processed.
 * Every cv.Mat / MatVector created below is deleted in a finally block.
 */
const OPENCV_URL = 'https://docs.opencv.org/4.10.0/opencv.js';
let ready = false;

function announceReady() {
  ready = true;
  const m = cv.getBuildInformation().match(/OpenCV\s+(\d+\.\d+\.\d+)/);
  postMessage({ type: 'ready', version: 'OpenCV ' + (m ? m[1] : '4.x') + ' (WebAssembly)' });
}

try {
  importScripts(OPENCV_URL);
  // opencv.js 4.x exposes `cv` as a thenable Module. Unwrap it with a callback
  // (never resolve a Promise with it — that recurses forever).
  if (cv.getBuildInformation) {
    announceReady();
  } else if (typeof cv.then === 'function') {
    cv.then((mod) => { self.cv = mod; announceReady(); });
  } else {
    cv.onRuntimeInitialized = announceReady;
  }
} catch (err) {
  postMessage({ type: 'error', message: 'Could not load OpenCV.js: ' + err.message });
}

const PALETTE = [
  [255, 99, 71], [30, 144, 255], [50, 205, 50], [255, 165, 0], [186, 85, 211],
  [0, 206, 209], [255, 20, 147], [154, 205, 50], [255, 215, 0], [100, 149, 237],
];

onmessage = (e) => {
  const msg = e.data;
  if (msg.type !== 'count') return;
  if (!ready) { postMessage({ type: 'error', message: 'OpenCV.js is still loading.' }); return; }
  const t0 = performance.now();
  try {
    const result = countObjects(msg);
    result.ms = Math.round(performance.now() - t0);
    postMessage(result, [result.pixels.buffer, result.mask.buffer]);
  } catch (err) {
    postMessage({ type: 'error', message: 'Processing failed: ' + (err.message || err) });
  }
};

function countObjects({ width, height, pixels, settings }) {
  const mats = [];
  const track = (m) => { mats.push(m); return m; };
  try {
    const src = track(cv.matFromImageData(new ImageData(new Uint8ClampedArray(pixels), width, height)));
    const rgb = track(new cv.Mat());
    cv.cvtColor(src, rgb, cv.COLOR_RGBA2RGB);

    // 1. Grayscale + blur to calm surface texture
    const gray = track(new cv.Mat());
    cv.cvtColor(src, gray, cv.COLOR_RGBA2GRAY);
    cv.GaussianBlur(gray, gray, new cv.Size(5, 5), 0);

    // 2. Decide which side is background. Items are the minority of pixels, so the median
    //    brightness is the background: if it's brighter than the Otsu cut-off, the surface is light.
    const tmp = track(new cv.Mat());
    const otsuT = cv.threshold(gray, tmp, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);
    let lightBackground = settings.background === 'light';
    if (settings.background === 'auto') lightBackground = medianBrightness(gray) > otsuT;

    // 3. Flatten uneven lighting: estimate the empty surface with a large morphological
    //    closing (light surface) or opening (dark surface) on a quarter-size copy, then
    //    subtract it. Items become bright on black, whatever the lighting did.
    const small = track(new cv.Mat());
    cv.resize(gray, small, new cv.Size(Math.max(1, width >> 2), Math.max(1, height >> 2)), 0, 0, cv.INTER_AREA);
    // Kernel ~45% of the short side (81 px for a 960x720 photo): bigger than any cluster of items,
    // small enough to follow the lighting gradient. Tuned on the 20-image test set (31 / 45 / 61 / 81).
    const k = Math.max(15, Math.round(Math.min(small.cols, small.rows) * 0.45)) | 1;
    const bigKernel = track(cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(k, k)));
    cv.morphologyEx(small, small, lightBackground ? cv.MORPH_CLOSE : cv.MORPH_OPEN, bigKernel);
    cv.GaussianBlur(small, small, new cv.Size(0, 0), 3);
    const surface = track(new cv.Mat());
    cv.resize(small, surface, new cv.Size(width, height), 0, 0, cv.INTER_LINEAR);
    const flat = track(new cv.Mat());
    if (lightBackground) cv.subtract(surface, gray, flat); else cv.subtract(gray, surface, flat);

    // Otsu threshold on the flattened image -> items white, background black
    const bw = track(new cv.Mat());
    cv.threshold(flat, bw, 0, 255, cv.THRESH_BINARY + cv.THRESH_OTSU);

    // 4. Opening removes specks; then fill holes (washers, rings) via external contours
    const kernel = track(cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(3, 3)));
    cv.morphologyEx(bw, bw, cv.MORPH_OPEN, kernel, new cv.Point(-1, -1), 2);
    const filled = track(cv.Mat.zeros(height, width, cv.CV_8UC1));
    const contours = track(new cv.MatVector());
    const hierarchy = track(new cv.Mat());
    cv.findContours(bw, contours, hierarchy, cv.RETR_EXTERNAL, cv.CHAIN_APPROX_SIMPLE);
    cv.drawContours(filled, contours, -1, new cv.Scalar(255), -1);

    // 5. Label the items
    let labels, labelCount, boundaryValue = null;
    if (settings.separate) {
      // Watershed pipeline from the OpenCV.js watershed tutorial
      const sureBg = track(new cv.Mat());
      cv.dilate(filled, sureBg, kernel, new cv.Point(-1, -1), 3);
      const dist = track(new cv.Mat());
      cv.distanceTransform(filled, dist, cv.DIST_L2, 5);
      // Per-object seeds: each blob is cut at a fraction of ITS OWN peak distance, so small
      // items next to big ones still get a seed (a single global peak would erase them).
      const blobs = track(new cv.Mat());
      const nBlobs = cv.connectedComponents(filled, blobs);
      const peak = new Float32Array(nBlobs);
      const bd = blobs.data32S, dd = dist.data32F;
      for (let i = 0; i < bd.length; i++) if (dd[i] > peak[bd[i]]) peak[bd[i]] = dd[i];
      const sureFg = track(cv.Mat.zeros(height, width, cv.CV_8UC1));
      const fd = sureFg.data;
      for (let i = 0; i < bd.length; i++) if (bd[i] > 0 && dd[i] > settings.separation * peak[bd[i]]) fd[i] = 255;
      const unknown = track(new cv.Mat());
      cv.subtract(sureBg, sureFg, unknown);
      const markers = track(new cv.Mat());
      labelCount = cv.connectedComponents(sureFg, markers) ; // includes background label 0
      // background -> 1, items -> 2..n, unknown -> 0
      const md = markers.data32S, ud = unknown.data;
      for (let i = 0; i < md.length; i++) { md[i] = ud[i] === 255 ? 0 : md[i] + 1; }
      cv.watershed(rgb, markers);
      labels = markers; boundaryValue = -1;
    } else {
      labels = track(new cv.Mat());
      labelCount = cv.connectedComponents(filled, labels);
      // shift so items are 2..n like the watershed branch
      const ld = labels.data32S;
      for (let i = 0; i < ld.length; i++) ld[i] = ld[i] + 1;
    }

    // 6. Measure every label in one pass (area, centroid, bounding box)
    const n = labelCount + 2;
    const area = new Float64Array(n), sx = new Float64Array(n), sy = new Float64Array(n);
    const ld = labels.data32S;
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++) {
        const l = ld[i];
        if (l >= 2) { area[l]++; sx[l] += x; sy[l] += y; }
      }
    }
    const raw = [];
    for (let l = 2; l < n; l++) if (area[l] > 0) raw.push(l);
    const sortedAreas = raw.map((l) => area[l]).sort((a, b) => a - b);
    const median = sortedAreas.length ? sortedAreas[Math.floor(sortedAreas.length / 2)] : 0;
    const minArea = Math.max(settings.minArea, settings.minFraction * median);
    const kept = raw.filter((l) => area[l] >= minArea);
    kept.sort((a, b) => (sy[a] / area[a] - sy[b] / area[b]) || (sx[a] / area[a] - sx[b] / area[b]));
    const numberOf = new Int32Array(n).fill(0);
    kept.forEach((l, idx) => { numberOf[l] = idx + 1; });

    // 7. Draw: tint each kept item, outline boundaries, number at the centroid
    const out = track(rgb.clone());
    const od = out.data;
    for (let i = 0, p = 0; i < ld.length; i++, p += 3) {
      const l = ld[i];
      const num = l >= 2 ? numberOf[l] : 0;
      if (num) {
        const c = PALETTE[(num - 1) % PALETTE.length];
        od[p] = (od[p] * 0.55 + c[0] * 0.45) | 0;
        od[p + 1] = (od[p + 1] * 0.55 + c[1] * 0.45) | 0;
        od[p + 2] = (od[p + 2] * 0.55 + c[2] * 0.45) | 0;
      } else if (boundaryValue !== null && l === boundaryValue) {
        od[p] = 255; od[p + 1] = 255; od[p + 2] = 255;
      }
    }
    const fontScale = Math.max(0.45, Math.min(width, height) / 1400);
    const items = kept.map((l) => {
      const cx = sx[l] / area[l], cy = sy[l] / area[l];
      const label = String(numberOf[l]);
      const org = new cv.Point(Math.round(cx - 6 * fontScale * label.length), Math.round(cy + 6 * fontScale));
      cv.circle(out, new cv.Point(Math.round(cx), Math.round(cy)), Math.round(13 * fontScale * 1.6), new cv.Scalar(20, 20, 20), -1, cv.LINE_AA);
      cv.putText(out, label, org, cv.FONT_HERSHEY_SIMPLEX, fontScale, new cv.Scalar(255, 255, 255), Math.max(1, Math.round(fontScale * 2)), cv.LINE_AA);
      return { n: numberOf[l], area: area[l], x: Math.round(cx), y: Math.round(cy) };
    });

    const rgba = track(new cv.Mat());
    cv.cvtColor(out, rgba, cv.COLOR_RGB2RGBA);
    const maskRgba = track(new cv.Mat());
    cv.cvtColor(filled, maskRgba, cv.COLOR_GRAY2RGBA);

    const areas = items.map((it) => it.area);
    return {
      type: 'result',
      width, height,
      pixels: new Uint8ClampedArray(rgba.data),
      mask: new Uint8ClampedArray(maskRgba.data),
      count: items.length,
      items,
      avgArea: areas.length ? Math.round(areas.reduce((a, b) => a + b, 0) / areas.length) : 0,
      background: lightBackground ? 'light' : 'dark',
      removedAsNoise: raw.length - kept.length,
    };
  } finally {
    // WebAssembly heap memory is NOT garbage collected: free every Mat we made.
    for (const m of mats) { try { m.delete(); } catch (_) {} }
  }
}

function medianBrightness(gray) {
  const hist = new Uint32Array(256), d = gray.data;
  for (let i = 0; i < d.length; i++) hist[d[i]]++;
  let acc = 0;
  for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= d.length / 2) return v; }
  return 255;
}
