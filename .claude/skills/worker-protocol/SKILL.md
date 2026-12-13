---
name: worker-protocol
description: The message contract between app.js and worker.js in Count It. Use when adding a message type, changing what the worker returns, or debugging a stuck status line.
---

# Worker protocol

| Direction | type | Payload | Transfer |
|---|---|---|---|
| page → worker | `count` | `width, height, pixels (ArrayBuffer), settings {separate, separation, minFraction, minArea, background}` | `[pixels]` |
| worker → page | `ready` | `version` | — |
| worker → page | `result` | `width, height, pixels, mask, count, items[{n, area, x, y}], avgArea, background, removedAsNoise, ms` | `[pixels.buffer, mask.buffer]` |
| worker → page | `error` | `message` | — |

## Rules
1. The page must send a **copy** of its pixels (transfer empties the sender's buffer).
2. Only one job in flight. If another is requested, set `pending = true` and run once when the result lands.
3. Every worker failure becomes an `error` message, so the status line never sticks on "Counting…".
4. Adding a field: update this table, `docs/wasm-worker-mat-deletion.md`, and both files in one change.

Source: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
