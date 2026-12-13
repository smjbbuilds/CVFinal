// Minimal watershed split, following https://docs.opencv.org/4.x/d7/d1c/tutorial_js_watershed.html
// rgb: 8-bit 3-channel Mat; bw: binary mask (items = 255). Caller deletes returned markers.
function splitTouching(rgb, bw, strength = 0.5) {
  const k = cv.getStructuringElement(cv.MORPH_ELLIPSE, new cv.Size(3, 3));
  const sureBg = new cv.Mat(), dist = new cv.Mat(), fg32 = new cv.Mat(), fg = new cv.Mat(), unknown = new cv.Mat();
  const markers = new cv.Mat();
  try {
    cv.dilate(bw, sureBg, k, new cv.Point(-1, -1), 3);
    cv.distanceTransform(bw, dist, cv.DIST_L2, 5);
    cv.threshold(dist, fg32, strength * cv.minMaxLoc(dist).maxVal, 255, cv.THRESH_BINARY);
    fg32.convertTo(fg, cv.CV_8U);
    cv.subtract(sureBg, fg, unknown);
    cv.connectedComponents(fg, markers);
    const m = markers.data32S, u = unknown.data;
    for (let i = 0; i < m.length; i++) m[i] = u[i] === 255 ? 0 : m[i] + 1;
    cv.watershed(rgb, markers); // boundaries = -1, background = 1, items >= 2
    return markers;
  } finally {
    [k, sureBg, dist, fg32, fg, unknown].forEach((x) => x.delete());
  }
}
