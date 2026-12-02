const DB_NAME = 'lifevault_db';
const DB_VERSION = 1;

export const STORES = {
  DOCUMENTS: 'documents',
  SETTINGS: 'settings',
  ACTIVITIES: 'activities',
};

let dbPromise = null;

function mapDbError(err, fallbackMsg) {
  if (!err) return new Error(fallbackMsg);
  if (err.name === 'QuotaExceededError') {
    return new Error(
      'Browser storage quota exceeded. Please export a backup and remove unused documents to free local space.'
    );
  }
  return new Error(err.message || fallbackMsg);
}

export function openDatabase() {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not supported in this browser.'));
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      if (!db.objectStoreNames.contains(STORES.DOCUMENTS)) {
        const docStore = db.createObjectStore(STORES.DOCUMENTS, { keyPath: 'id' });
        docStore.createIndex('sha256Hash', 'sha256Hash', { unique: false });
        docStore.createIndex('category', 'category', { unique: false });
        docStore.createIndex('uploadTimestamp', 'uploadTimestamp', { unique: false });
        docStore.createIndex('confirmedExpiryDate', 'confirmedExpiryDate', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
      }

      if (!db.objectStoreNames.contains(STORES.ACTIVITIES)) {
        const actStore = db.createObjectStore(STORES.ACTIVITIES, { keyPath: 'id' });
        actStore.createIndex('timestamp', 'timestamp', { unique: false });
        actStore.createIndex('type', 'type', { unique: false });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      dbPromise = null;
      reject(mapDbError(request.error, 'Failed to open local IndexedDB vault.'));
    };

    request.onblocked = () => {
      dbPromise = null;
      reject(new Error('IndexedDB upgrade blocked by another open tab. Please close other LifeVault tabs.'));
    };
  });

  return dbPromise;
}

async function runTx(storeName, mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    let result;

    try {
      const req = operation(store);
      if (req && typeof req === 'object' && 'onsuccess' in req) {
        req.onsuccess = () => {
          result = req.result;
        };
        req.onerror = () => {
          reject(mapDbError(req.error, `IndexedDB operation failed on ${storeName}.`));
        };
      }
    } catch (err) {
      reject(mapDbError(err, `IndexedDB transaction error on ${storeName}.`));
      return;
    }

    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(mapDbError(tx.error, `IndexedDB transaction failed on ${storeName}.`));
    tx.onabort = () => reject(mapDbError(tx.error, `IndexedDB transaction aborted on ${storeName}.`));
  });
}

export const dbApi = {
  getAll(storeName) {
    return runTx(storeName, 'readonly', (store) => store.getAll()).then((rows) => rows || []);
  },
  getByKey(storeName, key) {
    return runTx(storeName, 'readonly', (store) => store.get(key));
  },
  put(storeName, record) {
    return runTx(storeName, 'readwrite', (store) => store.put(record));
  },
  delete(storeName, key) {
    return runTx(storeName, 'readwrite', (store) => store.delete(key));
  },
  clear(storeName) {
    return runTx(storeName, 'readwrite', (store) => store.clear());
  },
  async clearAllStores() {
    await this.clear(STORES.DOCUMENTS);
    await this.clear(STORES.SETTINGS);
    await this.clear(STORES.ACTIVITIES);
  },
  async getStorageEstimate() {
    if (navigator?.storage?.estimate) {
      try {
        const est = await navigator.storage.estimate();
        return {
          supported: true,
          usage: est.usage || 0,
          quota: est.quota || 0,
        };
      } catch {
        return { supported: false, usage: 0, quota: 0 };
      }
    }
    return { supported: false, usage: 0, quota: 0 };
  },
};
