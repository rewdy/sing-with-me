import type { Settings } from "./score";

export type SavedScore = {
  version: 1;
  id: string;
  name: string;
  bytes: ArrayBuffer;
  settings: Settings;
};

let queue: Promise<unknown> = Promise.resolve();
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("sing-with-me", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("scores");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Score storage is blocked."));
  });
}

function operation<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const result = queue.then(async () => {
    const db = await database();
    try {
      return await new Promise<T>((resolve, reject) => {
        const transaction = db.transaction("scores", mode);
        const request = action(transaction.objectStore("scores"));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = transaction.onerror = () =>
          reject(transaction.error || request.error);
      });
    } finally {
      db.close();
    }
  });
  queue = result.catch(() => {});
  return result;
}

export function restore() {
  return operation<SavedScore | undefined>("readonly", (store) =>
    store.get("latest"),
  );
}
export function save(score: SavedScore) {
  return operation("readwrite", (store) => store.put(score, "latest"));
}
export function clear() {
  return operation("readwrite", (store) => store.delete("latest"));
}
