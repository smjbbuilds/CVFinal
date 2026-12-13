# Netlify static serving

Sources:
- Custom headers: https://docs.netlify.com/manage/routing/headers/
- File-based configuration: https://docs.netlify.com/build/configure-builds/file-based-configuration/

Count It has no build step: Netlify serves the repo root (`publish = "."`).

`netlify.toml` adds:
- `/*.wasm` → `Content-Type: application/wasm` (needed if opencv.js is ever self-hosted as `opencv.js` + `.wasm`, so the browser can stream-compile it) and a long immutable cache.
- `/*.js` → `max-age=0, must-revalidate`, so a new `worker.js` is picked up right after a deploy.
- `/*` → `X-Content-Type-Options: nosniff`, `Referrer-Policy`.

Custom headers only apply to files Netlify serves from its own storage, not proxied content or functions.

## Why opencv.js comes from docs.opencv.org
The official 4.10.0 build is ~10 MB. Loading it from the docs CDN keeps the repo small, and `importScripts` can load cross-origin scripts. The tradeoff is a dependency on that host. The fix if it ever goes down is to commit `opencv.js` and change `OPENCV_URL` in `worker.js`.

## Check after a deploy
1. Open the site in Chrome and wait for "OpenCV.js ready".
2. Network tab: `worker.js` is 200, and `opencv.js` loads once.
3. Load a sample, save it, refresh, and confirm it's still listed.
