// One browser profile: tabs share storage and named databases.
const memoryDatabase = require('./memory-database.cjs');
const appContext = require('./app-context.cjs');

module.exports = function device() {
  const store = new Map();
  const localStorage = {
    get length() {
      return store.size;
    },
    key: (i) => [...store.keys()][i] ?? null,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => void store.set(k, String(v)),
    removeItem: (k) => void store.delete(k)
  };
  const indexedDB = memoryDatabase.device();
  return {
    store,
    localStorage,
    indexedDB,
    db: (id) =>
      indexedDB.databases.get('daylish-progress' + (id ? '-' + id : '')),
    tab: (globals, setup) =>
      appContext({ localStorage, indexedDB, ...globals }, setup)
  };
};
