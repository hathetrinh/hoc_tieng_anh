const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const memoryDatabase = require('./memory-database.cjs');
const db = memoryDatabase();
const activeURLs = new Set();
let now = new Date(2026, 11, 26, 12).getTime();
class Clock extends Date {
  constructor(...args) {
    super(...(args.length ? args : [now]));
  }
  static now() {
    return now;
  }
}
async function boot(database = db) {
  const elements = {};
  const ctx = vm.createContext({
    indexedDB: database,
    crypto,
    Date: Clock,
    Blob,
    confirm: () => true,
    setTimeout: () => {},
    localStorage: { getItem: () => null, removeItem() {} },
    document: {
      querySelector: (k) =>
        (elements[k] ??= {
          showModal() {},
          classList: { add() {}, remove() {} },
          pause() {}
        })
    },
    window: { MediaRecorder: true },
    navigator: {
      mediaDevices: {
        getUserMedia: async () => {
          throw Error('No microphone');
        }
      }
    },
    URL: {
      createObjectURL(blob) {
        assert(blob.size);
        const url = 'blob:' + crypto.randomUUID();
        activeURLs.add(url);
        return url;
      },
      revokeObjectURL(url) {
        activeURLs.delete(url);
      }
    }
  });
  const run = (code) => vm.runInContext(code, ctx);
  for (const [, file] of fs
    .readFileSync('index.html', 'utf8')
    .matchAll(/script src="([^"]+)"/g))
    await run(fs.readFileSync(file, 'utf8'));
  return run;
}
(async () => {
  let run = await boot();
  assert.deepEqual(db.upgrades, ['memories']);
  await run('openMachine()');
  assert.match(run('box.innerHTML'), /Chưa có mốc/);
  const write = async (text) => {
    run("document.querySelector('#memory-name').value='Mai Anh'");
    run(
      "document.querySelector('#memory-response').value=" + JSON.stringify(text)
    );
    await run('saveMemory({})');
  };
  run("newMemory('write',day())");
  await write("I'm Mai Anh.");
  assert.equal(db.memories.size, 1);
  assert(!db.record.snapshot.includes('Mai Anh'));
  assert.equal(run('displayedMemories[0].result'), 'incorrect');
  run("newMemory('voice',day())");
  await run('recordMemory({})');
  await run('saveMemory({})');
  assert.equal(db.memories.size, 1);
  assert.match(
    run("document.querySelector('#memory-status').textContent"),
    /thu âm/
  );
  run(`let released = false;
    navigator.mediaDevices.getUserMedia=async()=>({getTracks:()=>[{stop(){released=true;}}]});
    window.MediaRecorder=globalThis.MediaRecorder=class {
      mimeType='audio/webm';
      start(){this.state='recording';}
      stop(){
        this.state='inactive';
        this.ondataavailable({data:new Blob(['test-clip'])});
        this.onstop();
      }
    };`);
  await run('recordMemory({})');
  await run('recordMemory({})');
  assert(run('released'));
  assert.equal(db.memories.size, 1);
  run("document.querySelector('#memory-rating').value='self:incorrect'");
  await run('saveMemory({})');
  assert.equal(activeURLs.size, 1);
  assert.equal(await run('displayedMemories[0].content.text()'), 'test-clip');
  assert(!db.record.snapshot.includes('test-clip'));
  run('stopAudio()');
  assert.equal(activeURLs.size, 0);
  now += 6 * 86400000;
  run = await boot();
  await run("openMachine('voice')");
  assert(activeURLs.has(run("document.querySelector('#entry-0').src")));
  run(
    "newMemory('voice',displayedMemories[0].start);memoryDraft.content=new Blob(['second']);document.querySelector('#memory-rating').value='listener:correct'"
  );
  await run('saveMemory({})');
  assert.equal(activeURLs.size, 2);
  assert.match(run('compareMemories(...displayedMemories)'), /tự đối chiếu/);
  assert.match(
    run(
      "compareMemories({...displayedMemories[0],source:'listener'},displayedMemories[1])"
    ),
    /Lần này/
  );
  await run('openMachine()');
  assert.equal(activeURLs.size, 0);
  run("newMemory('write',displayedMemories[0].start)");
  await write("I'm Mai Anh. And you?");
  assert.equal(run('displayedMemories[1].number'), 7);
  assert.match(run('box.innerHTML'), /Lần này/);
  assert.equal(
    run("document.querySelector('#entry-0').textContent"),
    "I'm Mai Anh."
  );
  for (const override of [
    { help: true },
    { kind: 'voice' },
    { prompt: 0 },
    { fresh: false },
    { number: 3 },
    { level: 'other' },
    { source: 'self' },
    { result: 'ungraded' }
  ]) {
    assert(
      !run(
        'compareMemories(displayedMemories[0],{...displayedMemories[1],...' +
          JSON.stringify(override) +
          '})'
      ).includes('Lần này')
    );
  }
  assert.match(
    run(
      "compareMemories({...displayedMemories[0],result:'correct'},displayedMemories[1])"
    ),
    /đã làm được từ ngày đầu/
  );
  await run('deleteMemory(0)');
  assert.equal(db.memories.size, 3);
  run = await boot();
  await run('openMachine()');
  assert.match(run('box.innerHTML'), /Chưa có mốc độc lập/);
  await run("openMachine('voice');");
  await run('deleteMemory(1)');
  assert.equal(db.memories.size, 2);
  run('stopAudio()');
  db.fail = true;
  await assert.rejects(run('progress.clear()'));
  assert.equal(db.memories.size, 2);
  db.fail = false;
  await run('progress.clear()');
  assert.equal(db.memories.size, 0);
  assert.equal(run("memoryDay('2026-12-26','2027-01-01')"), 7);
  for (const n of [1, 7, 30, 60, 90]) {
    run("newMemory('write',day(-" + (n - 1) + '))');
    assert.equal(run('milestones[memoryDraft.prompt]'), n);
  }
  await run('progress.clear()');
  run = await boot();
  run("newMemory('write',day());showMemoryHelp({})");
  await write('Mai Anh. And you?');
  assert.match(run('box.innerHTML'), /Chưa có mốc độc lập/);
  run("newMemory('write',day());stopAudio()");
  assert.equal(db.memories.size, 1);
  const laterDb = memoryDatabase(0);
  run = await boot(laterDb);
  const firstDay = run('day()');
  for (const n of [1, 7, 30]) {
    now += (n === 7 ? 6 : n === 30 ? 23 : 0) * 86400000;
    run(`newMemory('write','${firstDay}')`);
    await write('Mai Anh. And you?');
  }
  const ids = [...laterDb.memories.keys()];
  await run(`openMachine('write','${ids[2]}','${ids[1]}')`);
  assert.equal(run('displayedMemories[0].number'), 7);
  assert.equal(run('displayedMemories[1].number'), 30);
  assert.match(run('box.innerHTML'), /hai lượt sau ngày 1/);
  const fresh = memoryDatabase(0);
  await boot(fresh);
  assert.deepEqual(fresh.upgrades, ['profiles', 'memories']);
  console.log('T07 time machine tests passed');
})();
