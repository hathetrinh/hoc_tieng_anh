const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// A FIFO transaction double. Each browser tab has its own JS context.
function memoryDatabase() {
  const db = {
    open() {
      const request = { result: db };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
    transaction(name, mode) {
      assert.equal(name, 'profiles');
      assert.equal(mode, 'readwrite');
      const get = {};
      let pending,
        aborted = false;
      const tx = {
        objectStore: () => ({
          get: () => get,
          put: (value) => {
            pending = structuredClone(value);
          }
        }),
        abort: () => {
          aborted = true;
        }
      };
      queueMicrotask(() => {
        get.result = db.record;
        get.onsuccess();
        if (aborted || db.fail) tx.onabort();
        else {
          if (pending) db.record = pending;
          tx.oncomplete();
        }
      });
      return tx;
    }
  };
  return db;
}

async function tab(indexedDB, local, reverse = false) {
  const elements = {};
  const ctx = vm.createContext({
    indexedDB,
    localStorage: {
      getItem: (k) => local[k],
      removeItem: (k) => delete local[k],
      setItem: () => assert.fail('IndexedDB should be used')
    },
    document: { querySelector: (key) => (elements[key] ??= { showModal() {} }) }
  });
  const run = (code) => vm.runInContext(code, ctx);
  for (const [, path] of fs
    .readFileSync('index.html', 'utf8')
    .matchAll(/script src="([^"]+)"/g)) {
    let code = fs.readFileSync(path, 'utf8');
    if (reverse && path === 'scenes.js')
      code = code.replace(
        'buildCourse(course);',
        'buildCourse(course.reverse());'
      );
    await run(code);
  }
  return run;
}

(async () => {
  const db = memoryDatabase();
  const old = {
    goal: 1,
    hard: 1,
    dates: ['2026-12-25'],
    studio: { 27: true },
    errors: { m0: true },
    cards: Object.fromEntries(
      Array.from({ length: 28 }, (_, i) => [
        i,
        { level: i % 5, date: '2026-12-' + String(i + 1).padStart(2, '0') }
      ])
    )
  };
  const local = { daylish1: JSON.stringify(old) };
  const first = await tab(db, local);
  const migrated = JSON.parse(db.record.snapshot);
  assert.equal(migrated.version, 2);
  assert.equal(migrated.data.studio['close.summary'], true);
  assert.deepEqual(migrated.data.cards['greet.morning'], old.cards[0]);
  assert.deepEqual(migrated.data.errors, old.errors);
  const run = await tab(db, local, true);
  assert.equal(db.record.revision, 1);
  assert.equal(run('course[0].slot'), 27);
  for (let i = 0; i < 28; i++) {
    assert.equal(run('phrase(' + i + ')'), first('phrase(' + i + ')'));
    assert.equal(run('cues[' + i + ']'), first('cues[' + i + ']'));
    assert.equal(run('state.cards[' + i + '].date'), old.cards[i].date);
    for (const path of ['kok-' + i, 'kok-' + (i + 28), 'vi-' + i])
      assert(fs.statSync('audio/' + path + '.mp3').size);
  }
  run(
    "practice(2);check('secret answer');hint();check(phrase(2));check(phrase(2))"
  );
  run("launch(0);grade('');grade('');meet(0,true)");
  const loaded = await tab(db, local);
  const rows = JSON.parse(db.record.snapshot).attempts;
  assert.deepEqual(
    rows.map((r) => r.result),
    ['incorrect', 'correct', 'correct', 'skipped', 'ungraded']
  );
  assert.equal(rows[2].support, 'hint');
  assert.equal(rows[4].source, 'none');
  assert.equal(loaded('state.attempts.length'), rows.length);
  assert(!db.record.snapshot.includes('secret answer'));
  assert(loaded('historyView()').includes('Chưa chấm'));
  assert.equal(
    loaded('progress.decode(progress.original()).attempts.length'),
    0
  );
  assert.equal(local.daylish1, JSON.stringify(old));
  const v1 = JSON.stringify({ format: 'daylish', version: 1, data: old });
  assert.equal(loaded('progress.decode(' + JSON.stringify(v1) + ').goal'), 1);
  assert.throws(() =>
    loaded(
      'progress.encode({...state,attempts:[state.attempts[0],state.attempts[0]]})'
    )
  );
  await assert.rejects(first('progress.write(state)'), /thẻ khác/);
  const last = db.record;
  db.fail = true;
  await assert.rejects(loaded('progress.write(state)'));
  assert.equal(db.record, last);
  db.fail = false;
  await loaded('progress.clear()');
  const cleared = await tab(db, local);
  assert.equal(
    cleared('state.attempts.length + Object.keys(state.cards).length'),
    0
  );
  assert(!local.daylish1);
  const bad = memoryDatabase();
  const broken = await tab(bad, { daylish1: '{' });
  assert(!bad.record);
  assert(broken('main.innerHTML').includes('Khôi phục'));
  const partial = await tab(memoryDatabase(), { daylish1: '{"goal":2}' });
  assert.equal(partial('state.goal'), 2);
  console.log('Progress migration and transaction tests passed');
})();
