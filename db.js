/* Count It — IndexedDB storage.
 * Saved counts (number, settings, a thumbnail Blob) survive page refreshes and restarts.
 */
const DB_NAME = 'count-it';
const DB_VERSION = 1;
const STORE = 'counts';
let dbPromise = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      // If another tab upgrades or deletes the database, let go so it can proceed.
      db.onversionchange = () => { db.close(); dbPromise = null; };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Close other Count It tabs and try again.'));
  });
  return dbPromise;
}

function tx(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    let out;
    Promise.resolve(fn(store)).then((v) => { out = v; });
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Transaction aborted'));
  }));
}

const reqP = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export function saveCount(record) {
  return tx('readwrite', (s) => reqP(s.add({ ...record, createdAt: Date.now() })));
}

export function listCounts() {
  return tx('readonly', (s) => reqP(s.index('createdAt').getAll())).then((rows) => rows.reverse());
}

export function deleteCount(id) {
  return tx('readwrite', (s) => reqP(s.delete(id)));
}

export function resetAllData() {
  return openDb().then((db) => {
    db.close();
    dbPromise = null;
    return new Promise((resolve, reject) => {
      const r = indexedDB.deleteDatabase(DB_NAME);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      r.onblocked = () => reject(new Error('Close other Count It tabs, then reset again.'));
    });
  });
}
