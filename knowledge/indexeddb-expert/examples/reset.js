// Reset app data: close our connection, then delete the whole database.
function reset(db) {
  db.close();
  return new Promise((res, rej) => {
    const r = indexedDB.deleteDatabase('count-it');
    r.onsuccess = res; r.onerror = () => rej(r.error); r.onblocked = () => rej(new Error('blocked'));
  });
}
