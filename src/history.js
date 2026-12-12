function transaction(mode, operation) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("falsify-history", 1);
    request.onupgradeneeded = () =>
      request.result
        .createObjectStore("runs", { keyPath: "id", autoIncrement: true })
        .createIndex("problem", "idx");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result,
        tx = db.transaction("runs", mode);
      const result = operation(tx.objectStore("runs"));
      tx.oncomplete = () => {
        db.close();
        resolve(result?.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export function record(entry) {
  return transaction("readwrite", (store) => {
    const added = store.add(entry);
    const keys = store.index("problem").getAllKeys(entry.idx);
    keys.onsuccess = () =>
      keys.result.slice(0, -8).forEach((id) => store.delete(id));
    return added;
  });
}
export const listRuns = (idx) =>
  transaction("readonly", (store) => store.index("problem").getAll(idx));
