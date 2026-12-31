/** Remembers the customer's work in their own browser. If the browser refuses, the shop still works. */
const DB = "teecraft";
const STORE = "shop";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function recall<T>(key: string): Promise<T | undefined> {
  if (typeof indexedDB === "undefined") return undefined;
  try {
    const db = await open();
    return await new Promise<T | undefined>((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(key);
      request.onsuccess = () => resolve(request.result as T | undefined);
      request.onerror = () => reject(request.error);
    }).finally(() => db.close());
  } catch {
    return undefined;
  }
}

export async function remember(key: string, value: unknown): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  try {
    const db = await open();
    await new Promise<void>((resolve, reject) => {
      const change = db.transaction(STORE, "readwrite");
      change.objectStore(STORE).put(value, key);
      change.oncomplete = () => resolve();
      change.onerror = () => reject(change.error);
    }).finally(() => db.close());
  } catch {
    // Private windows and full disks can refuse. The page keeps working without it.
  }
}
