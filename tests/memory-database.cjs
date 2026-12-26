// An IndexedDB double. Read-write transactions run one at a time and commit
// only after all requests succeed, like the real thing.
const assert = require('node:assert/strict');

function memoryDatabase(version = 1) {
  let queue = Promise.resolve();
  const connections = new Set();
  const db = {
    version,
    record: undefined,
    memories: new Map(),
    upgrades: [],
    connections,
    open(name, target) {
      assert.equal(name, 'daylish-progress');
      return db.connect(target);
    },
    connect(target) {
      const connection = {
        createObjectStore: (name) => db.upgrades.push(name),
        close: () => connections.delete(connection),
        transaction(names, mode) {
          if (!connections.has(connection)) throw new Error('InvalidStateError');
          return transaction([names].flat(), mode);
        }
      };
      connections.add(connection);
      const request = { result: connection };
      queueMicrotask(() => {
        if (target > db.version) {
          request.onupgradeneeded({ oldVersion: db.version });
          db.version = target;
        }
        request.onsuccess();
      });
      return request;
    }
  };

  function transaction(stores, mode) {
    const requests = [];
    let draft,
      aborted = false;
    const ask = (work, write) => {
      if (write) assert.equal(mode, 'readwrite');
      const request = {};
      requests.push(() => {
        request.result = work();
        request.onsuccess?.();
      });
      return request;
    };
    const tx = {
      objectStore(key) {
        assert(stores.includes(key));
        if (key === 'profiles')
          return {
            get: () => ask(() => structuredClone(draft.record)),
            put: (value) => {
              const copy = structuredClone(value);
              return ask(() => void (draft.record = copy), true);
            }
          };
        assert.equal(key, 'memories');
        const put = (row) => {
          const copy = structuredClone(row);
          return ask(() => void draft.memories.set(copy.id, copy), true);
        };
        return {
          getAll: () =>
            ask(() => structuredClone(Array.from(draft.memories.values()))),
          add: put,
          put,
          delete: (id) => ask(() => void draft.memories.delete(id), true),
          clear: () => ask(() => draft.memories.clear(), true)
        };
      },
      abort() {
        aborted = true;
      }
    };
    queue = queue.then(async () => {
      // The page went away before the database answered.
      if (db.lost) return;
      draft = { record: db.record, memories: new Map(db.memories) };
      while (requests.length && !aborted) {
        requests.shift()();
        await null;
      }
      if (aborted || db.fail || db.failNext?.(draft)) return tx.onabort();
      if (mode === 'readwrite') Object.assign(db, draft);
      tx.oncomplete();
    });
    return tx;
  }
  return db;
}

// Several named databases on one device.
memoryDatabase.device = function () {
  const databases = new Map();
  return {
    databases,
    open(name, target) {
      if (!databases.has(name)) databases.set(name, memoryDatabase(0));
      return databases.get(name).connect(target);
    },
    deleteDatabase(name) {
      const request = {};
      queueMicrotask(() => {
        const db = databases.get(name);
        for (const connection of [...(db?.connections ?? [])])
          connection.onversionchange?.();
        if (db?.connections.size) return request.onblocked?.();
        databases.delete(name);
        request.onsuccess();
      });
      return request;
    }
  };
};

module.exports = memoryDatabase;
