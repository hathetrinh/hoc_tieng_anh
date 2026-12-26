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

// Every case also proves that order and repetition do not matter.
async function mergeRules() {
  const { run, read } = await appContext();
  const json = JSON.stringify;
  const base = { goal: 0, hard: 0, dates: [], cards: {}, attempts: [] };
  const at = (n) => 1766700000000 + n;
  const attempt = (n, item = 'greet.morning', extra = {}) => ({
    id: 'attempt-' + String(n).padStart(4, '0'),
    at: at(n),
    item,
    version: 1,
    response: 'write',
    input: 'text',
    support: 'none',
    fresh: false,
    result: 'correct',
    source: 'rules',
    ...extra
  });
  const merge = (left, right, fn = 'mergeProgress') => {
    const a = json({ ...base, ...left });
    const b = json({ ...base, ...right });
    const result = read(`${fn}(${a},${b})`);
    const same = (code, label) =>
      assert.equal(
        run(`canonicalJson(${code})`),
        run(`canonicalJson(${json(result)})`),
        label
      );
    if (fn === 'mergeProgress') same(`mergeProgress(${b},${a})`, 'order');
    same(`${fn}(${json(result)},${b})`, 'repeat right');
    if (fn === 'mergeProgress')
      same(`mergeProgress(${json(result)},${a})`, 'repeat left');
    run(`progress.encode(${json(result)})`);
    return result;
  };
  const ids = (state) => state.attempts.map((row) => row.at - at(0));
  const today = run(`attemptDay(${at(0)})`);

  assert.equal(run('canonicalJson({b:[{d:1,c:2}],a:null})'), '{"a":null,"b":[{"c":2,"d":1}]}');

  // Attempts, days, prompts and word puzzles are united.
  let out = merge(
    { attempts: [attempt(1), attempt(2)], dates: ['2026-12-25'], seen: { 'greet.meet': true } },
    { attempts: [attempt(2), attempt(3)], dates: ['2026-12-24', '2026-12-25'], studio: { 4: true } }
  );
  assert.deepEqual(ids(out), [1, 2, 3]);
  assert.deepEqual(out.dates, ['2026-12-24', '2026-12-25']);
  assert.deepEqual(out.seen, { 'greet.meet': true });
  assert.deepEqual(out.studio, { 4: true });

  // The schedule follows the device that practised the sentence last.
  const strong = { level: 3, date: '2027-01-10' };
  const weak = { level: 0, date: '2026-12-27' };
  out = merge(
    { cards: { 0: strong }, attempts: [attempt(100)] },
    { cards: { 0: weak }, attempts: [attempt(200)] }
  );
  assert.deepEqual(out.cards[0], weak);
  for (const extra of [{ warmup: true }, { response: 'order' }]) {
    out = merge(
      { cards: { 0: strong }, attempts: [attempt(200)] },
      { cards: { 0: weak }, attempts: [attempt(300, 'greet.morning', extra)] }
    );
    assert.deepEqual(out.cards[0], strong);
  }
  out = merge(
    { cards: { 0: { level: 2, date: '2026-12-20' }, 5: weak } },
    { cards: { 0: { level: 3, date: '2026-12-25' } } }
  );
  assert.deepEqual(out.cards, { 0: { level: 2, date: '2026-12-20' }, 5: weak });

  // A mistake disappears only when the latest attempt is correct.
  const wrong = { result: 'incorrect' };
  out = merge(
    { errors: { m0: true, m1: true }, attempts: [attempt(1, 'challenge.m0', wrong)] },
    { attempts: [attempt(2, 'challenge.m0')] }
  );
  assert.deepEqual(out.errors, { m1: true });
  out = merge(
    { attempts: [attempt(1, 'challenge.m0')] },
    { errors: { m0: true }, attempts: [attempt(2, 'challenge.m0', wrong)] }
  );
  assert.deepEqual(out.errors, { m0: true });

  out = merge({ best: { repair: '9/12', exam: '2/9' } }, { best: { repair: '10/12' } });
  assert.deepEqual(out.best, { repair: '10/12', exam: '2/9' });

  // Stories keep the furthest point unless one side started again later.
  const story = (stage, misses = 0) => ({ key: { stage, misses } });
  assert.deepEqual(merge({ stories: story(2, 9) }, { stories: story(5) }).stories, story(5));
  assert.deepEqual(merge({ stories: story(5, 1) }, { stories: story(5, 2) }).stories, story(5, 2));
  assert.deepEqual(
    merge({ stories: story(6, 2) }, { stories: story(0), stamps: { stories: { key: at(50) } } }).stories,
    story(0)
  );

  // Undoing a postponement is not reverted by the other device.
  const item = 'greet.morning';
  const deferred = { deferred: { [item]: today }, stamps: { deferred: { [item]: at(10) } } };
  out = merge(deferred, { stamps: { deferred: { [item]: at(20) } } });
  assert.equal(out.deferred, undefined);
  assert.deepEqual(merge(deferred, {}).deferred, { [item]: today });
  out = merge({ hints: { [item]: '2026-12-24' } }, { hints: { [item]: '2026-12-26' } });
  assert.deepEqual(out.hints, { [item]: '2026-12-26' });

  // Goal and difficulty move together.
  out = merge(
    { goal: 1, hard: 0, stamps: { settings: at(10) } },
    { goal: 2, hard: 1, stamps: { settings: at(5) }, attempts: [attempt(9)] }
  );
  assert.deepEqual([out.goal, out.hard], [1, 0]);
  out = merge({ goal: 1, attempts: [attempt(1)] }, { goal: 2, attempts: [attempt(2)] });
  assert.equal(out.goal, 2);
  out = merge({ goal: 1, hard: 0 }, { goal: 0, hard: 1 });
  assert([out.goal, out.hard].join() === '1,0' || [out.goal, out.hard].join() === '0,1');
  const plan = (minutes) => ({ selected: 'meet', minutes, step: 0, stage: 'ready', sample: false, first: 'pending' });
  assert.equal(merge({ today: plan(1), stamps: { today: at(2) } }, { today: plan(3), stamps: { today: at(1) } }).today.minutes, 1);
  assert.equal(merge({ today: plan(1) }, { attempts: [attempt(2)] }).today.minutes, 1);

  // After a reset, an old device only contributes what it did afterwards.
  const stale = {
    goal: 2,
    dates: ['2026-01-01', today],
    attempts: [attempt(50, 'greet.meet'), attempt(150)],
    cards: { 0: weak, 1: strong },
    studio: { 1: true },
    errors: { m0: true },
    best: { exam: '9/9' },
    stories: story(6),
    hints: { [item]: today },
    deferred: { [item]: today },
    today: plan(1),
    seen: { 'greet.meet': true, [item]: true, 'memory.0': true },
    stamps: { today: at(20), settings: at(30), deferred: { [item]: at(40) } }
  };
  out = merge({ resetAt: at(100) }, stale);
  assert.deepEqual(ids(out), [150]);
  assert.deepEqual(out.dates, [today]);
  assert.deepEqual(out.cards, { 0: weak });
  assert.deepEqual(out.seen, { [item]: true, 'memory.0': true });
  assert.equal(out.goal, 0);
  assert.equal(out.resetAt, at(100));
  for (const key of ['studio', 'errors', 'best', 'stories', 'hints', 'deferred', 'today', 'stamps'])
    assert.equal(out[key], undefined, key);
  // Settings chosen after the reset still count.
  out = merge({ resetAt: at(100) }, { ...stale, stamps: { settings: at(130) } });
  assert.equal(out.goal, 2);

  // Added data ignores its own reset time, survives the account's reset time,
  // and stays when a device that missed the reset comes back.
  const old = { attempts: [attempt(50)], cards: { 0: strong } };
  out = merge({ resetAt: at(100) }, old, 'addProgress');
  assert.deepEqual([ids(out), out.resetAt, out.cards[0]], [[50], at(100), strong]);
  assert.deepEqual(ids(merge(out, { attempts: [attempt(60)] })), [50]);
  out = merge(old, { resetAt: at(999) }, 'addProgress');
  assert.deepEqual([ids(out), out.resetAt], [[50], undefined]);
}

(async () => {
  await snapshotFormat();
  await mergeRules();
  console.log('Snapshot format and merge tests passed');
})();
