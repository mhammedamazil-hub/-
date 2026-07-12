const DB_NAME = 'siraat-ul-ilm-db';
const DB_VERSION = 2;

const STORE_DEFINITIONS = {
  settings: { keyPath: 'id' },
  admins: { keyPath: 'id', indexes: [{ name: 'username', keyPath: 'username', options: { unique: true } }] },
  reciters: { keyPath: 'id', indexes: [{ name: 'createdAt', keyPath: 'createdAt' }] },
  teams: {
    keyPath: 'id',
    indexes: [
      { name: 'reciterId', keyPath: 'reciterId' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  students: {
    keyPath: 'id',
    indexes: [
      { name: 'teamId', keyPath: 'teamId' },
      { name: 'reciterId', keyPath: 'reciterId' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  attendance: {
    keyPath: 'id',
    indexes: [
      { name: 'date', keyPath: 'date' },
      { name: 'studentId', keyPath: 'studentId' },
      { name: 'teamId', keyPath: 'teamId' },
    ],
  },
  progress: {
    keyPath: 'id',
    indexes: [
      { name: 'date', keyPath: 'date' },
      { name: 'studentId', keyPath: 'studentId' },
      { name: 'teamId', keyPath: 'teamId' },
    ],
  },
  reviews: {
    keyPath: 'id',
    indexes: [
      { name: 'scope', keyPath: 'scope' },
      { name: 'entityId', keyPath: 'entityId' },
      { name: 'reviewDate', keyPath: 'reviewDate' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  feedback: {
    keyPath: 'id',
    indexes: [
      { name: 'scope', keyPath: 'scope' },
      { name: 'entityId', keyPath: 'entityId' },
      { name: 'status', keyPath: 'status' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  notes: {
    keyPath: 'id',
    indexes: [
      { name: 'scope', keyPath: 'scope' },
      { name: 'entityId', keyPath: 'entityId' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  complaints: {
    keyPath: 'id',
    indexes: [
      { name: 'scope', keyPath: 'scope' },
      { name: 'entityId', keyPath: 'entityId' },
      { name: 'status', keyPath: 'status' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  achievements: {
    keyPath: 'id',
    indexes: [
      { name: 'scope', keyPath: 'scope' },
      { name: 'entityId', keyPath: 'entityId' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  points: {
    keyPath: 'id',
    indexes: [
      { name: 'entityType', keyPath: 'entityType' },
      { name: 'entityId', keyPath: 'entityId' },
      { name: 'createdAt', keyPath: 'createdAt' },
    ],
  },
  announcements: { keyPath: 'id', indexes: [{ name: 'createdAt', keyPath: 'createdAt' }] },
  activity: { keyPath: 'id', indexes: [{ name: 'createdAt', keyPath: 'createdAt' }] },
};

let dbPromise;

function promisifyRequest(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function getStoreNames() {
  return Object.keys(STORE_DEFINITIONS);
}

export function openDatabase() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      Object.entries(STORE_DEFINITIONS).forEach(([name, definition]) => {
        let store;
        if (!db.objectStoreNames.contains(name)) {
          store = db.createObjectStore(name, { keyPath: definition.keyPath });
        } else {
          store = request.transaction.objectStore(name);
        }

        (definition.indexes || []).forEach((index) => {
          if (!store.indexNames.contains(index.name)) {
            store.createIndex(index.name, index.keyPath, index.options || {});
          }
        });
      });
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

async function withStore(storeName, mode, runner) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);

    let output;
    try {
      output = runner(store, tx);
    } catch (error) {
      reject(error);
      return;
    }

    tx.oncomplete = async () => {
      try {
        if (output instanceof IDBRequest) {
          resolve(output.result);
        } else if (output instanceof Promise) {
          resolve(await output);
        } else {
          resolve(output);
        }
      } catch (error) {
        reject(error);
      }
    };

    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error(`Transaction aborted for ${storeName}`));
  });
}

export async function getAll(storeName) {
  return withStore(storeName, 'readonly', (store) => promisifyRequest(store.getAll()));
}

export async function getById(storeName, id) {
  return withStore(storeName, 'readonly', (store) => promisifyRequest(store.get(id)));
}

export async function put(storeName, value) {
  return withStore(storeName, 'readwrite', (store) => {
    const request = store.put(value);
    return promisifyRequest(request);
  });
}

export async function add(storeName, value) {
  return withStore(storeName, 'readwrite', (store) => {
    const request = store.add(value);
    return promisifyRequest(request);
  });
}

export async function remove(storeName, id) {
  return withStore(storeName, 'readwrite', (store) => {
    store.delete(id);
    return id;
  });
}

export async function bulkPut(storeName, values = []) {
  return withStore(storeName, 'readwrite', (store) => {
    values.forEach((value) => store.put(value));
    return values.length;
  });
}

export async function clearStore(storeName) {
  return withStore(storeName, 'readwrite', (store) => {
    store.clear();
    return true;
  });
}

export async function clearAllStores(exclude = []) {
  const stores = getStoreNames().filter((storeName) => !exclude.includes(storeName));
  for (const storeName of stores) {
    await clearStore(storeName);
  }
}

export async function getEverything() {
  const data = {};
  const storeNames = getStoreNames();
  const all = await Promise.all(storeNames.map((name) => getAll(name)));
  storeNames.forEach((name, index) => {
    data[name] = all[index];
  });
  return data;
}
