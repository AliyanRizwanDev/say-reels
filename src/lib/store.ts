// Everything is stored in this browser with IndexedDB: reels in one store, media files in another.
// Nothing leaves the device.
import type { Reel } from './reel.ts';

const DB = 'say-reels';
const VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains('reels')) d.createObjectStore('reels', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function run<T>(store: 'reels' | 'blobs', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (d) =>
      new Promise<T>((resolve, reject) => {
        const tx = d.transaction(store, mode);
        const req = fn(tx.objectStore(store));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error ?? new Error('The browser stopped the save. Is the disk full?'));
      }),
  );
}

export const listReels = async (): Promise<Reel[]> =>
  ((await run('reels', 'readonly', (s) => s.getAll())) as Reel[]).sort((a, b) => b.updatedAt - a.updatedAt);

export const getReel = (id: string) => run('reels', 'readonly', (s) => s.get(id)) as Promise<Reel | undefined>;

export const saveReel = (r: Reel) => run('reels', 'readwrite', (s) => s.put(r)).then(() => r);

export async function deleteReel(r: Reel) {
  const keys = [r.voice?.blob, ...Object.values(r.visuals).map((v) => (v.kind === 'media' ? v.blob : undefined))].filter(Boolean) as string[];
  for (const k of keys) await deleteBlob(k);
  await run('reels', 'readwrite', (s) => s.delete(r.id));
}

export async function putBlob(blob: Blob): Promise<string> {
  const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 6)}`;
  await run('blobs', 'readwrite', (s) => s.put(blob, key));
  return key;
}

export const getBlob = (key: string) => run('blobs', 'readonly', (s) => s.get(key)) as Promise<Blob | undefined>;

export const deleteBlob = (key: string) => run('blobs', 'readwrite', (s) => s.delete(key));

/** Object URLs for blobs, cached for the session so previews do not reload. */
const urls = new Map<string, string>();
export async function blobUrl(key: string): Promise<string | null> {
  const cached = urls.get(key);
  if (cached) return cached;
  const b = await getBlob(key);
  if (!b) return null;
  const url = URL.createObjectURL(b);
  urls.set(key, url);
  return url;
}
