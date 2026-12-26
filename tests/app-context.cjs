// Load the scripts of index.html into one vm context, like a browser tab.
const fs = require('node:fs');
const vm = require('node:vm');

module.exports = async function appContext(globals = {}) {
  const elements = {};
  const ctx = vm.createContext({
    localStorage: {
      getItem: () => null,
      setItem() {},
      removeItem() {}
    },
    document: {
      querySelector: (key) =>
        (elements[key] ??= {
          showModal() {
            this.open = true;
          },
          close() {
            this.open = false;
            this.onclose?.();
          }
        }),
      getElementById: (key) => (elements['#' + key] ??= {})
    },
    ...globals
  });
  const run = (code) => vm.runInContext(code, ctx);
  for (const [, path] of fs
    .readFileSync('index.html', 'utf8')
    .matchAll(/script src="([^"]+)"/g))
    await run(fs.readFileSync(path, 'utf8'));
  // Copy values out of the context so deepEqual can compare plain objects.
  const read = (code) => {
    const text = run('JSON.stringify(' + code + ')');
    return text === undefined ? undefined : JSON.parse(text);
  };
  return { run, read, elements };
};
