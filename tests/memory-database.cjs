// A FIFO transaction double. Commit staged changes only after all requests succeed.
const assert = require('node:assert/strict');
module.exports = function memoryDatabase(version = 1) {
  const db = {
    version,
    memories: new Map(),
    upgrades: [],
    createObjectStore(name) {
      this.upgrades.push(name);
    },
    open(name, target) {
      assert.equal(name, 'daylish-progress');
      const request = { result: db };
      queueMicrotask(() => {
        if (target > db.version) {
          request.onupgradeneeded({ oldVersion: db.version });
          db.version = target;
        }
        request.onsuccess();
      });
      return request;
    },
    transaction(names, mode) {
      const stores = Array.isArray(names) ? Array.from(names) : [names];
      const changes = [];
      let request,
        aborted = false;
      const tx = {
        objectStore(key) {
          assert(stores.includes(key));
          if (key === 'profiles') {
            assert.equal(mode, 'readwrite');
            return {
              get: () => (request = {}),
              put: (value) =>
                changes.push(() => (db.record = structuredClone(value)))
            };
          }
          assert.equal(key, 'memories');
          return {
            getAll() {
              const req = {};
              changes.push(
                () =>
                  (req.result = structuredClone(
                    Array.from(db.memories.values())
                  ))
              );
              return req;
            },
            add(row) {
              changes.push(() => db.memories.set(row.id, structuredClone(row)));
              return {};
            },
            delete(id) {
              changes.push(() => db.memories.delete(id));
              return {};
            },
            clear() {
              changes.push(() => db.memories.clear());
            }
          };
        },
        abort() {
          aborted = true;
        }
      };
      queueMicrotask(() => {
        if (request) {
          request.result = db.record;
          request.onsuccess();
        }
        if (aborted || db.fail) tx.onabort();
        else {
          changes.forEach((change) => change());
          tx.oncomplete();
        }
      });
      return tx;
    }
  };
  return db;
};
