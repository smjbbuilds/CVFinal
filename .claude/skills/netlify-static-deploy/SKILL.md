---
name: netlify-static-deploy
description: Deploy Count It to Netlify as a static site and verify it. Use when shipping a new version.
disable-model-invocation: true
---

# Deploy

1. `qa-tester` checklist passes locally.
2. Push to `main`. Netlify publishes the repo root (`netlify.toml`: `publish = "."`, no build command).
3. After deploy: open the site, wait for "OpenCV.js ready", run the two samples (26 and 34), and save, refresh and confirm the count is still listed.
4. Hard-refresh if `worker.js` looks stale (it's served with `must-revalidate`).

Sources: https://docs.netlify.com/manage/routing/headers/ · https://docs.netlify.com/build/configure-builds/file-based-configuration/
