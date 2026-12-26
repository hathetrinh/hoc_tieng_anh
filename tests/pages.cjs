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
for (const file of ['pilot', 'src/pilot', 'assets/assessment', 'preview.html', 'src/pathways.js', 'src/preview-data.js']) {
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
  run("expose('memory.0');expose('memory.7')");
  await restore(backup);
  run = await profile(second);
  assert.equal(run("isNewItem('memory.0')"), false);
  assert.equal(run("isNewItem('memory.7')"), false);
  assert.equal(run("isNewItem('memory.1')"), true);
  console.log('Pages package and backup tests passed');
})();

assert(!fs.existsSync('dist/daylish/assets/assessment'));
for (const turn of ['welcome', 'partner']) {
  for (const field of ['cue', 'sample', 'followUp'])
    asset('audio/meet-' + turn + '-' + field + '.mp3');
}

async function verifyReleaseChecks() {
  const check = require('./live-pages.cjs');
  const sha = process.env.GITHUB_SHA || '1'.repeat(40);
  const marker = `<meta name="daylish-revision" content="${sha}" />`;
  if (process.env.GITHUB_SHA) assert(html.includes(marker));
  const site = 'https://example.org/hoc_tieng_anh';
  const serve = (bad = '') => async url => {
    assert(url.href.startsWith(site + '/'));
    const path = url.href.slice(site.length + 1);
    if (bad === 'missing' && path.endsWith('.mp3')) return new Response('', { status: 404 });
    if (bad === 'old' && path === 'style.css') return new Response('old');
    return new Response(path ? asset(path) : marker);
  };
  assert.equal(await check(site, sha, serve()), site + '/');
  await assert.rejects(check(site, sha, serve('old')), /style.css/);
  await assert.rejects(check(site, sha, serve('missing')), /mp3/);
  await assert.rejects(check(site, sha.replace(/^./, sha[0] === 'f' ? 'a' : 'f'), serve()), /commit/);
  await assert.rejects(check('http://example.org', sha, serve()));
  console.log('Live release checks passed with fixture responses');
}
verifyReleaseChecks();

// Without this guard a lost file leaves a normal page whose buttons do nothing.
function verifyMissingFiles() {
  for (const page of [html, fs.readFileSync('preview.html', 'utf8')]) {
    const guard = page.match(/<script>([^]*?)<\/script>/);
    assert(guard && guard.index < page.indexOf('<script src='));
    const stored = new Map();
    const visit = (failed, blocked) => {
      const on = {}, alert = { hidden: true };
      let reloads = 0;
      const refuse = () => { throw new Error('SecurityError'); };
      const document = { readyState: 'loading', querySelector: () => alert };
      vm.runInNewContext(guard[1], {
        document,
        location: { reload: () => reloads++ },
        sessionStorage: {
          getItem: blocked ? refuse : key => stored.get(key) ?? null,
          setItem: blocked ? refuse : (key, value) => stored.set(key, value),
          removeItem: blocked ? refuse : key => stored.delete(key)
        },
        addEventListener: (type, listener, capture) => {
          if (type === 'error') assert.equal(capture, true);
          on[type] = listener;
        }
      });
      if (failed) for (let i = 0; i < 2; i++) on.error({ target: { tagName: 'SCRIPT' } });
      on.error({ target: { tagName: 'IMG' } });
      on.error({ target: {}, message: 'Runtime error' });
      document.readyState = 'complete';
      on.load();
      // Files requested later report their own failures.
      on.error({ target: { tagName: 'SCRIPT' } });
      return { reloads, warned: !alert.hidden && /tải lại/i.test(alert.textContent) };
    };
    assert.deepEqual(visit(false), { reloads: 0, warned: false });
    assert.deepEqual(visit(true), { reloads: 1, warned: false });
    assert.deepEqual(visit(true), { reloads: 0, warned: true });
    // A complete visit allows one automatic retry again.
    assert.deepEqual(visit(false), { reloads: 0, warned: false });
    assert.deepEqual(visit(true), { reloads: 1, warned: false });
    assert.deepEqual(visit(true, true), { reloads: 0, warned: true });
  }
  assert.match(html, /<link rel="icon" href="favicon.svg"/);
  console.log('Missing file recovery tests passed');
}
verifyMissingFiles();
