const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const base = new URL('https://example.org/daylish/');
function asset(path) {
  const url = new URL(path, base);
  assert(url.href.startsWith(base.href));
  const bytes = fs.readFileSync('dist' + url.pathname);
  assert(bytes.length);
  return bytes;
}
const html = asset('index.html').toString();
for (const [, path] of html.matchAll(/(?:src|href)="([^"]+)"/g)) asset(path);
asset('trail.svg');
for (const file of ['pilot', 'src/pilot', 'assets/assessment']) {
  assert(!fs.existsSync('dist/daylish/' + file));
}
for (let i = 0; i < 80; i++) asset('audio/kok-' + i + '.mp3');
async function profile(storage) {
  const nodes = {};
  const ctx = vm.createContext({
    location: { protocol: 'https:', reload() {} },
    localStorage: {
      getItem: key => storage[key],
      setItem: (key, value) => { storage[key] = value; }
    },
    document: {
      querySelector: key => nodes[key] ??= { showModal() {}, isConnected: true }
    },
    confirm: () => true,
    fetch: async path => ({ ok: true, json: () => JSON.parse(asset(path)) }),
    console: { warn: message => assert.fail(message) }
  });
  const run = code => vm.runInContext(code, ctx);
  for (const [, path] of html.matchAll(/script src="([^"]+)"/g))
    await run(asset(path).toString());
  assert(nodes.main.innerHTML.includes('Chào hỏi'));
  return run;
}
(async () => {
  const first = {}, second = {};
  let run = await profile(first);
  run('start(0); ask(); check("Good morning!")');
  run = await profile(first);
  assert.equal(run('start(0);queue[0]'), 1);
  const backup = run('progress.encode(state)');
  assert.deepEqual(Object.keys(JSON.parse(backup).data).sort(), ['cards', 'dates', 'goal', 'hard']);
  run = await profile(second);
  const restore = text => run('importProgress({files:[{text: async () => ' +
    JSON.stringify(text) + '}]})');
  await restore(backup);
  assert.deepEqual(first, second);
  run = await profile(second);
  assert.equal(run('start(0);queue[0]'), 1);
  for (const bad of ['{', backup.replace('"version":2', '"version":99'),
    backup.replace('"goal":0', '"goal":99'), backup.replace('"level":0', '"level":8'),
    backup.replace('"goal":0', '"goal":0,"audio":"private"')]) {
    await restore(bad);
    assert.deepEqual(first, second);
  }
  console.log('Pages package and backup tests passed');
})();

assert(!fs.existsSync('dist/daylish/assets/assessment'));
for (const turn of ['welcome', 'partner']) {
  for (const field of ['cue', 'sample', 'followUp'])
    asset('audio/meet-' + turn + '-' + field + '.mp3');
}
