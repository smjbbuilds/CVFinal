// Load opencv.js once inside a dedicated worker and report readiness.
importScripts('https://docs.opencv.org/4.10.0/opencv.js');
function ready() { postMessage({ type: 'ready' }); }
if (cv.getBuildInformation) ready();
else if (typeof cv.then === 'function') cv.then((m) => { self.cv = m; ready(); }); // callback, NOT resolve(cv)
else cv.onRuntimeInitialized = ready;
