// Open with a version and create the schema only in onupgradeneeded.
const req = indexedDB.open('count-it', 1);
req.onupgradeneeded = () => {
  const store = req.result.createObjectStore('counts', { keyPath: 'id', autoIncrement: true });
  store.createIndex('createdAt', 'createdAt', { unique: false });
};
req.onsuccess = () => { const db = req.result; db.onversionchange = () => db.close(); };
req.onblocked = () => console.warn('Close other tabs of this app.');
