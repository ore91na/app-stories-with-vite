const DB_NAME = 'app-db-v1';
const STORE = 'savedStories';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getCurrentUser() {
  try { return localStorage.getItem('user_email') || ''; } catch (_) { return ''; }
}

export async function saveStory(story) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const owner = getCurrentUser();
    tx.objectStore(STORE).put({ ...story, owner });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllStories() {
  const db = await openDb();
  const owner = getCurrentUser();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => {
      const all = req.result || [];
      // Only return current user's items. If logged out (no owner), return empty.
      const filtered = owner ? all.filter((it) => it.owner === owner) : [];
      resolve(filtered);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteStory(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(String(id));
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

export async function isSaved(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(String(id));
    req.onsuccess = () => {
      const owner = getCurrentUser();
      const rec = req.result;
      resolve(!!rec && (!!owner ? rec.owner === owner : false));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function clearAllStories() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    const req = store.clear();
    req.onsuccess = () => resolve(true);
    req.onerror = () => reject(req.error);
  });
}
