const vm = require('node:vm');
const fs = require('node:fs');

async function open(storage, day = 1, entry = 'index.html') {
  const nodes = {};
  const ctx = vm.createContext({
    Date: class extends Date {
      static now() {
        return new Date(2026, 0, day, 12).getTime();
      }
      constructor(...args) {
        super(...(args.length ? args : [2026, 0, day, 12]));
      }
    },
    document: {
      querySelector: (k) =>
        (nodes[k] ??= {
          showModal() {},
          close() {},
          pause() {},
          querySelector: () => null
        })
    },
    localStorage: {
      getItem: (k) => storage[k],
      setItem: (k, v) => (storage[k] = v)
    },
    window: { MediaRecorder: true },
    navigator: {
      mediaDevices: {
        getUserMedia: async () => {
          throw Error('Denied');
        }
      }
    },
    Audio: class {
      constructor(path) {
        this.path = path;
      }
      play() {
        return Promise.resolve();
      }
      pause() {}
    }
  });
  const run = (code) => vm.runInContext(code, ctx);
  for (const [, path] of fs
    .readFileSync(entry, 'utf8')
    .matchAll(/script src="([^"]+)"/g))
    await run(fs.readFileSync(path, 'utf8'));
  const answer = (text) =>
    run(
      `scoreMeet({elements:{alias:{value:'Mai Anh'},answer:{value:${JSON.stringify(text)}}},querySelector:()=>({})})`
    );
  return { run, answer, nodes };
}

module.exports = open;
