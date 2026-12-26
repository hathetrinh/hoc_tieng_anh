const assert = require('node:assert/strict');
const device = require('./device.cjs');

const A = { id: 'aaaa-1111', email: 'a@example.com' };
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const failure = (kind) => Object.assign(new Error(kind), { kind });

function clock() {
  let now = 1000;
  let timers = [];
  return {
    now: () => now,
    setTimeout: (run, ms) => {
      const timer = { run, at: now + ms };
      timers.push(timer);
      return timer;
    },
    clearTimeout: (timer) => (timers = timers.filter((t) => t !== timer)),
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        const [timer] = timers
          .filter((t) => t.at <= end)
          .sort((a, b) => a.at - b.at);
        if (!timer) break;
        timers = timers.filter((t) => t !== timer);
        now = timer.at;
        timer.run();
        await settle();
      }
      now = end;
    }
  };
}

// The cloud row, with the same compare-and-swap rule as the real table.
function cloud() {
  const calls = [];
  const remote = {
    row: null,
    calls,
    async fetch() {
      calls.push('fetch');
      return structuredClone(remote.row);
    },
    async insert(snapshot) {
      calls.push('insert');
      if (remote.row) return false;
      remote.row = { snapshot: structuredClone(snapshot), revision: 1 };
      return true;
    },
    async update(snapshot, revision) {
      calls.push('update');
      if (remote.row.revision !== revision) return false;
      remote.row = {
        snapshot: structuredClone(snapshot),
        revision: revision + 1
      };
      return true;
    },
    writes: () => calls.filter((name) => name !== 'fetch').length
  };
  return remote;
}

async function open(remote, phone = device()) {
  phone.store.set('daylish-account', JSON.stringify(A));
  const statuses = [];
  const timers = clock();
  let pending = false;
  const tab = await phone.tab({
    remote,
    timers,
    onStatus: (status) => statuses.push(status.name),
    pending: { get: () => pending, set: (value) => (pending = value) }
  });
  tab.run(
    'var sync=createSync({remote,getState:()=>state,adopt:adoptProgress,onStatus,pending,timers})'
  );
  return {
    ...tab,
    phone,
    timers,
    statuses,
    pending: () => pending,
    sync: async () => (await tab.run('sync.run()')).name,
    learn: async (k) => {
      tab.run(`practice(${k});state.hard=1;check(phrase(${k}));box.close()`);
      await settle();
      tab.run('sync.changed()');
    },
    count: () => tab.run('state.attempts.length'),
    canonical: () =>
      tab.run("canonicalJson(JSON.parse(progress.encode(state,'cloud')))")
  };
}

const cases = {
  async two_devices_converge() {
    const remote = cloud();
    const [one, two] = [await open(remote), await open(remote)];
    await one.learn(0);
    await two.learn(1);
    assert.equal(await one.sync(), 'synced');
    assert.equal(await two.sync(), 'synced');
    assert.equal(await one.sync(), 'synced');
    assert.deepEqual([one.count(), two.count()], [2, 2]);
    assert.equal(one.canonical(), two.canonical());
    assert(!one.pending() && !two.pending());
    // The merged copy is also stored on the device.
    const again = await open(remote, one.phone);
    assert.equal(again.count(), 2);
  },

  async conflict_retries() {
    const remote = cloud();
    const one = await open(remote);
    await one.learn(0);
    await one.sync();
    const { update } = remote;
    let refusals = 2;
    remote.update = async (...args) =>
      refusals-- > 0 ? false : update(...args);
    await one.learn(1);
    assert.equal(await one.sync(), 'synced');
    refusals = 3;
    await one.learn(2);
    assert.equal(await one.sync(), 'error');
    assert.equal(one.pending(), true);
  },

  async first_insert_race() {
    const remote = cloud();
    const [one, two] = [await open(remote), await open(remote)];
    await one.learn(0);
    await two.learn(1);
    const { insert } = remote;
    remote.insert = async (snapshot) => {
      remote.insert = insert;
      await two.sync();
      return insert(snapshot);
    };
    assert.equal(await one.sync(), 'synced');
    assert.equal(remote.row.snapshot.attempts.length, 2);
  },

  async no_upload_when_equal() {
    const remote = cloud();
    const one = await open(remote);
    await one.learn(0);
    await one.sync();
    const writes = remote.writes();
    const flip = (value) =>
      value && typeof value === 'object' && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value)
              .reverse()
              .map(([k, v]) => [k, flip(v)])
          )
        : Array.isArray(value)
          ? value.map(flip)
          : value;
    remote.row.snapshot = flip(remote.row.snapshot);
    assert.equal(await one.sync(), 'synced');
    assert.equal(remote.writes(), writes);
  },

  async bad_cloud_is_untouched() {
    for (const snapshot of [{ format: 'daylish', version: 99 }, { junk: true }]) {
      const remote = cloud();
      remote.row = { snapshot, revision: 4 };
      const one = await open(remote);
      await one.learn(0);
      const before = one.phone.db(A.id).record;
      assert.equal(await one.sync(), 'update');
      assert.deepEqual(remote.row, { snapshot, revision: 4 });
      assert.equal(one.phone.db(A.id).record, before);
      assert.equal(one.count(), 1);
    }
  },

  async offline_and_auth() {
    for (const [kind, name] of [['offline', 'offline'], ['auth', 'signin']]) {
      const remote = cloud();
      const one = await open(remote);
      await one.learn(0);
      remote.fetch = async () => {
        throw failure(kind);
      };
      assert.equal(await one.sync(), name);
      assert.equal(one.pending(), true);
    }
  },

  async hung_request() {
    const remote = cloud();
    const one = await open(remote);
    // No scheduled run, so the timeout alone ends this one.
    one.run('practice(0);state.hard=1;check(phrase(0));box.close()');
    await settle();
    const { fetch } = remote;
    let release;
    remote.fetch = () => new Promise((resolve) => (release = resolve));
    const run = one.run('sync.run()');
    await one.timers.advance(14999);
    assert.equal(one.statuses.at(-1), 'syncing');
    await one.timers.advance(1);
    assert.equal((await run).name, 'error');
    await one.learn(1);
    remote.fetch = fetch;
    assert.equal(await one.sync(), 'synced');
    const writes = remote.writes();
    release(null);
    await settle();
    assert.equal(remote.writes(), writes);
    assert.equal(one.statuses.at(-1), 'synced');
  },

  async rejected_size() {
    const remote = cloud();
    const one = await open(remote);
    await one.learn(0);
    remote.insert = async () => {
      remote.calls.push('insert');
      throw failure('other');
    };
    const before = one.canonical();
    assert.equal(await one.sync(), 'error');
    await one.timers.advance(600000);
    // One manual run and the one already scheduled by the change.
    assert(remote.writes() <= 2);
    const writes = remote.writes();
    await one.timers.advance(600000);
    assert.equal(remote.writes(), writes);
    assert.equal(one.canonical(), before);
    await one.learn(1);
    await one.timers.advance(10000);
    assert.equal(remote.writes(), writes + 1);
  },

  async debounce() {
    const remote = cloud();
    const one = await open(remote);
    await one.learn(0);
    await one.timers.advance(9999);
    assert.equal(remote.calls.length, 0);
    await one.timers.advance(1);
    assert.equal(remote.writes(), 1);
    remote.calls.length = 0;
    await one.learn(1);
    for (let second = 5; second < 60; second += 5) {
      await one.timers.advance(5000);
      one.run('sync.changed()');
    }
    assert.equal(remote.calls.length, 0);
    await one.timers.advance(5000);
    assert.equal(remote.writes(), 1);
  },

  async change_during_run() {
    const remote = cloud();
    const one = await open(remote);
    await one.learn(0);
    const { insert } = remote;
    remote.insert = async (snapshot) => {
      await one.learn(1);
      return insert(snapshot);
    };
    assert.equal(await one.sync(), 'synced');
    assert.equal(one.pending(), true);
    await one.timers.advance(10000);
    assert.equal(one.pending(), false);
    assert.equal(remote.row.snapshot.attempts.length, 2);
  },

  async lesson_is_not_replaced() {
    const remote = cloud();
    const [one, two] = [await open(remote), await open(remote)];
    await one.learn(0);
    await one.sync();
    two.run('practice(1)');
    assert.equal(await two.sync(), 'synced');
    assert.equal(two.count(), 0);
    two.run('state.hard=1;check(phrase(1));box.close()');
    await settle();
    assert.equal(two.count(), 2);
    await two.sync();
    assert.equal(remote.row.snapshot.attempts.length, 2);
  },

  async reset_propagates() {
    const remote = cloud();
    let one = await open(remote);
    const two = await open(remote);
    await one.learn(0);
    await one.sync();
    await two.sync();
    assert.equal(two.count(), 1);
    await one.run('progress.clear()');
    one = await open(remote, one.phone);
    await two.sync();
    await one.sync();
    assert.deepEqual(remote.row.snapshot.attempts, []);
    await two.sync();
    assert.deepEqual([one.count(), two.count()], [0, 0]);
  },

  async payload_is_private() {
    const remote = cloud();
    const one = await open(remote);
    one.run("practice(2);state.hard=1;check('secret answer')");
    one.run("box.close();expose('memory.3')");
    await one.run(
      "progress.memories('add',{id:'m',kind:'write',content:'secret memory'})"
    );
    await settle();
    assert.equal(await one.sync(), 'synced');
    const sent = JSON.stringify(remote.row);
    assert(sent.includes('introduce.name'));
    assert(!/secret|memory\./.test(sent));
    // The device itself still remembers the Time Machine prompt.
    assert.equal(one.run("isNewItem('memory.3')"), false);
  }
};

(async () => {
  for (const [name, test] of Object.entries(cases)) {
    try {
      await test();
    } catch (error) {
      console.error(name);
      throw error;
    }
  }
  console.log('Progress sync tests passed');
  finished = true;
})();
let finished = false;
// A promise that never settles would otherwise end the process silently.
process.on('exit', () => {
  if (!finished) process.exitCode ||= 1;
});
