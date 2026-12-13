# IndexedDB in Count It

Sources:
- MDN Using IndexedDB: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB
- MDN Storage quotas and eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- Chrome DevTools IndexedDB: https://developer.chrome.com/docs/devtools/storage/indexeddb

## Schema (`db.js`)
- Database `count-it`, version 1.
- Object store `counts`, `keyPath: 'id'`, `autoIncrement: true`.
- Index `createdAt` (not unique), used to list newest first.
- Record: `{ id, name, source, count, avgArea, settings, thumb: Blob (JPEG, ≤360 px), createdAt }`.

Schema changes only happen in `onupgradeneeded`. To change the store later, bump the version and handle it there.

## Operations
| Action | Code |
|---|---|
| Save | `store.add(record)` in a `readwrite` transaction |
| List | `store.index('createdAt').getAll()` then reverse |
| Delete one | `store.delete(id)` |
| Reset app data | close the connection, then `indexedDB.deleteDatabase('count-it')` |

## Multi-tab safety
- `db.onversionchange = () => db.close()` so another tab's reset or upgrade isn't blocked forever.
- `onblocked` on open and on delete shows "Close other Count It tabs".

## Why Blobs instead of data URLs
IndexedDB stores Blobs directly via structured clone. A JPEG Blob is ~25% smaller than its base64 string and is shown with `URL.createObjectURL` (revoked on every re-render).

## Reset button
Two clicks within 4 seconds ("Click again to erase everything") instead of `confirm()`, because native dialogs block the page and test automation.

## Quotas
Chrome lets an origin use up to ~60% of disk. Data is "best-effort" and can be evicted under storage pressure, least-recently-used origin first. The app shows `navigator.storage.estimate()` usage next to the reset button. Each saved count is roughly 20–40 KB.

## Verify by hand
DevTools → Application → IndexedDB → `count-it` → `counts`. The panel doesn't refresh itself; click Refresh.
