// Page side: send a COPY of the pixels and transfer it (zero-copy hand-off).
const copy = new Uint8ClampedArray(imageData.data);
worker.postMessage({ type: 'count', width, height, pixels: copy.buffer }, [copy.buffer]);
// copy.buffer.byteLength === 0 now; imageData is untouched for re-runs.
