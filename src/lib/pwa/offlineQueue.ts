/**
 * IndexedDB-backed offline practice progress queue.
 * Stores completed practice records safely when offline and syncs when connectivity returns.
 * Never writes keystrokes — only completed test/lesson summaries.
 */

export interface OfflinePracticeRecord {
  id: string;
  type: 'test' | 'lesson' | 'drill' | 'exam';
  wpm: number;
  accuracy: number;
  errors: number;
  timeSpent: number;
  title?: string;
  language: 'en' | 'hi';
  layout?: string;
  createdAt: number;
  synced: boolean;
}

const DB_NAME = 'typing-master-offline-db';
const DB_VERSION = 1;
const STORE_NAME = 'pending_records';

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function queueOfflineRecord(
  record: Omit<OfflinePracticeRecord, 'id' | 'createdAt' | 'synced'>
): Promise<OfflinePracticeRecord | null> {
  try {
    const db = await openOfflineDb();
    const item: OfflinePracticeRecord = {
      ...record,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      synced: false,
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return item;
  } catch {
    return null;
  }
}

export async function getPendingOfflineRecords(): Promise<OfflinePracticeRecord[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const all = (req.result || []) as OfflinePracticeRecord[];
        resolve(all.filter((r) => !r.synced));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function markOfflineRecordsSynced(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    const db = await openOfflineDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const id of ids) {
        store.delete(id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore cleanup errors
  }
}
