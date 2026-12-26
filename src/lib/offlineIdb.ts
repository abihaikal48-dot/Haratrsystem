/**
 * HARA TROS - Lightweight IndexedDB Offline Cache Mirror
 * Mengatasi batas kapasitas 5MB localStorage saat riwayat penilaian, bank soal, dan data cabang bertumbuh besar.
 * Bekerja secara asinkron tanpa memblokir UI (graceful fallback bila browser tidak mendukung IndexedDB).
 */

const IDB_NAME = 'hara_tros_offline_store_v1';
const IDB_VERSION = 1;
const STORE_NAME = 'tables';

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function idbSetTable<T>(key: string, value: T): Promise<boolean> {
  const database = await openOfflineDb();
  if (!database) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = database.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function idbGetTable<T>(key: string): Promise<T | null> {
  const database = await openOfflineDb();
  if (!database) return null;

  return new Promise<T | null>((resolve) => {
    try {
      const tx = database.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function idbGetAllTables(): Promise<Record<string, any>> {
  const database = await openOfflineDb();
  if (!database) return {};

  return new Promise<Record<string, any>>((resolve) => {
    try {
      const result: Record<string, any> = {};
      const tx = database.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          result[String(cursor.key)] = cursor.value;
          cursor.continue();
        } else {
          resolve(result);
        }
      };
      cursorReq.onerror = () => resolve({});
    } catch {
      resolve({});
    }
  });
}

export async function idbClearAll(): Promise<boolean> {
  const database = await openOfflineDb();
  if (!database) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = database.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
