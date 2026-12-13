---
name: indexeddb-store
description: How Count It stores saved counts in IndexedDB (schema, add/list/delete/reset helpers, versioning rules). Use before changing anything in db.js or what a saved count contains.
---

# IndexedDB store

- DB `count-it`, version **1**. Store `counts` (`keyPath: 'id'`, autoIncrement). Index `createdAt`.
- Helpers in `db.js`: `saveCount(record)`, `listCounts()` (newest first), `deleteCount(id)`, `resetAllData()`.

## Changing the schema
1. Bump `DB_VERSION`.
2. In `onupgradeneeded`, branch on `event.oldVersion` and migrate. Never delete user data unless asked.
3. Note the change in `docs/indexeddb.md`.

## Must keep
- `onversionchange → close()`; `onblocked → readable error`.
- Thumbnails as Blobs. Revoke object URLs.
- Reset = `deleteDatabase`, two-click confirm.

Source: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB
