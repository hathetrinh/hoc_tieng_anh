const assert = require('node:assert/strict');
const appContext = require('./app-context.cjs');

async function snapshotFormat() {
  const { run, read, elements } = await appContext();
  // Change times and the reset time survive a round trip.
  run(
    "state.stamps={settings:5,today:6,stories:{key:7},deferred:{'greet.morning':8}};state.resetAt=9"
  );
  assert.deepEqual(read('progress.decode(progress.encode(state)).stamps'), {
    settings: 5,
    today: 6,
    stories: { key: 7 },
    deferred: { 'greet.morning': 8 }
  });
  assert.equal(run('progress.decode(progress.encode(state)).resetAt'), 9);

  // A backup file has no reset time. The cloud copy has no Time Machine marks.
  run("state.seen={'memory.0':true,'greet.morning':true}");
  const encoded = (target) =>
    JSON.parse(run(`progress.encode(state,${JSON.stringify(target)})`));
  assert.equal(encoded('export').resetAt, undefined);
  assert.equal(encoded('export').seen['memory.0'], true);
  assert.deepEqual(Object.keys(encoded('cloud').seen), ['greet.morning']);
  assert.equal(encoded('cloud').resetAt, 9);
  assert.equal(encoded('local').seen['memory.0'], true);

  for (const bad of [
    '{other:1}',
    '{settings:-1}',
    "{settings:'5'}",
    '{stories:{nope:1}}',
    '{stories:5}',
    '{deferred:{nope:1}}'
  ])
    assert.throws(() => run(`progress.encode({...state,stamps:${bad}})`), bad);
  assert.throws(() => run('progress.encode({...state,resetAt:1.5})'));

  // Older v2 backups have neither field, and unchanged profiles stay compact.
  run('delete state.stamps;delete state.resetAt');
  const old = encoded('local');
  assert(!('stamps' in old) && !('resetAt' in old));
  assert.equal(
    run(`progress.decode(${JSON.stringify(JSON.stringify(old))}).stamps`),
    undefined
  );

  // Every action that can lower or remove a value records when it happened.
  run("postpone('greet.morning')");
  assert(run("state.stamps.deferred['greet.morning']") > 0);
  run("delete state.stamps;undoPostpone('greet.morning')");
  assert(run("state.stamps.deferred['greet.morning']") > 0);
  run('changePlan({minutes:1})');
  assert(run('state.stamps.today') > 0);
  run("state.stories={key:{stage:6,misses:2}};replayStory('key')");
  assert(run('state.stamps.stories.key') > 0);
  run('delete state.stamps');
  elements['#goal'] = { value: '2' };
  elements['#hard'] = { value: '1' };
  run('applySettings()');
  assert(run('state.stamps.settings') > 0 && run('state.stamps.today') > 0);
  run('progress.encode(state)');
}

(async () => {
  await snapshotFormat();
  console.log('Snapshot format and merge tests passed');
})();
