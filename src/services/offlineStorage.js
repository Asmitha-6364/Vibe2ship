const DB_NAME = 'CommunityHeroOfflineDB';
const STORE_NAME = 'offline_reports';
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineReport(reportData) {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);

  // Check quota limit (max 10 items)
  const count = await new Promise((res) => {
    const req = store.count();
    req.onsuccess = () => res(req.result);
  });

  if (count >= 10) {
    throw new Error('Offline storage quota exceeded (Max 10 queued reports allowed offline). Please reconnect to sync.');
  }

  const id = 'offline-' + Date.now() + '-' + Math.random().toString(36).substring(2);
  const item = {
    ...reportData,
    id,
    client_nonce: id,
    client_timestamp: new Date().toISOString()
  };

  await store.put(item);
  return id;
}

export async function getOfflineReports() {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const store = tx.objectStore(STORE_NAME);
  return new Promise((resolve) => {
    const req = store.getAll();
    req.onsuccess = () => resolve(req.result);
  });
}

export async function removeOfflineReport(id) {
  const db = await openDB();
  const tx = db.transaction(STORE_NAME, 'readwrite');
  const store = tx.objectStore(STORE_NAME);
  await store.delete(id);
}
