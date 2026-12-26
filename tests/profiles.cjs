const assert = require('node:assert/strict');
const device = require('./device.cjs');

const A = { id: 'aaaa-1111', email: 'a@example.com' };
const B = { id: 'bbbb-2222', email: 'b@example.com' };
const use = (value) => `progress.setAccount(${JSON.stringify(value)})`;
const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const answer = (tab, k) =>
  tab.run(`practice(${k});state.hard=1;check(phrase(${k}));box.close()`);
const items = (tab) => tab.read('state.attempts.map((row) => row.item)');
const memory = (id) =>
  `progress.memories('add',{id:'${id}',kind:'write',content:'private'})`;
const warned = (tab) => tab.elements['#storage-error']?.hidden === false;
const stored = (db) => JSON.parse(db.record.snapshot);

const cases = {
  async accounts_are_isolated() {
    const phone = device();
    let tab = await phone.tab();
    assert.equal(tab.run('progress.account()'), null);
    answer(tab, 0);
    await tab.run(memory('guest-entry'));
    await settle();
    for (const [account, k] of [[A, 1], [B, 2]]) {
      tab.run(use(account));
      tab = await phone.tab();
      assert.deepEqual(tab.read('progress.account()'), account);
      assert.deepEqual(items(tab), []);
      assert.equal((await tab.run('progress.memories()')).length, 0);
      answer(tab, k);
      await tab.run(memory('entry-' + k));
      await settle();
    }
    tab.run(use(A));
    tab = await phone.tab();
    assert.deepEqual(items(tab), ['greet.meet']);
    tab.run('progress.setAccount(null)');
    tab = await phone.tab();
    assert.deepEqual(items(tab), ['greet.morning']);
    assert.equal((await tab.run('progress.memories()'))[0].id, 'guest-entry');
    for (const bad of ['{', '{"id":5}', '{"id":"../x","email":"a"}']) {
      phone.store.set('daylish-account', bad);
      assert.equal(tab.run('progress.account()'), null);
    }
  },

  async new_account_ignores_legacy_storage() {
    const phone = device();
    const old = '{"goal":2,"hard":1,"dates":["2026-12-25"],"cards":{}}';
    phone.store.set('daylish1', old);
    phone.store.set('daylish-account', JSON.stringify(A));
    const tab = await phone.tab();
    assert.equal(tab.run('state.goal'), 0);
    assert.equal(tab.run('progress.original()'), null);
    await tab.run('progress.clear()');
    assert.equal(phone.store.get('daylish1'), old);
  },

  async reload_during_a_save_keeps_the_answer() {
    for (const account of [null, A]) {
      const { phone, db, tab } = await profile(account);
      await interrupted(db, () => {
        answer(tab, 0);
        answer(tab, 1);
      });
      assert.equal(stored(db).attempts.length, 0);
      const next = await phone.tab();
      // Answers within one millisecond have no fixed order after a merge.
      assert.deepEqual(items(next).sort(), ['greet.meet', 'greet.morning']);
      assert.equal(stored(db).attempts.length, 2);
      answer(next, 2);
      await settle();
      assert(!warned(next));
      assert.equal(stored(db).attempts.length, 3);
      assert.deepEqual(unsaved(phone), []);
    }
  },

  async reload_after_a_partial_save_keeps_the_latest_answer() {
    const { phone, db, tab } = await profile(null);
    answer(tab, 0);
    await settle();
    assert.deepEqual(unsaved(phone), []);
    await interrupted(db, () => answer(tab, 1));
    assert.equal(items(await phone.tab()).length, 2);
  },

  async interrupted_save_never_replaces_another_tab() {
    const { phone, db, tab } = await profile(null);
    const other = await phone.tab();
    await interrupted(db, () => answer(tab, 0));
    answer(other, 1);
    await settle();
    // Even a leftover copy from the closed tab must lose to newer progress.
    await interrupted(db, () => answer(tab, 2));
    const next = await phone.tab();
    assert.deepEqual(items(next), ['greet.meet']);
    assert.deepEqual(unsaved(phone), []);
  },

  async cleared_progress_does_not_come_back() {
    for (const account of [null, A]) {
      const { phone, db, tab } = await profile(account);
      await interrupted(db, () => answer(tab, 0));
      await tab.run('progress.clear()');
      assert.deepEqual(items(await phone.tab()), []);
    }
  },

  async unusable_unsaved_copy_is_ignored() {
    const { phone, db, tab } = await profile(null);
    answer(tab, 0);
    await settle();
    for (const bad of ['{', 'null', '{"base":2,"snapshot":"{}"}']) {
      phone.store.set('daylish-unsaved', bad);
      assert.equal(items(await phone.tab()).length, 1);
      assert.deepEqual(unsaved(phone), []);
    }
    // A full localStorage must not stop the normal save.
    phone.localStorage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const full = await phone.tab();
    answer(full, 1);
    await settle();
    assert(!warned(full));
    assert.equal(stored(db).attempts.length, 2);
  },

  async two_tabs_keep_both_attempts() {
    const phone = device();
    phone.store.set('daylish-account', JSON.stringify(A));
    const [one, two] = [await phone.tab(), await phone.tab()];
    answer(one, 0);
    await settle();
    answer(two, 1);
    await settle();
    assert.equal(stored(phone.db(A.id)).attempts.length, 2);
    assert.equal(items(two).length, 2);
    // The first tab has not seen the second attempt and must not erase it.
    answer(one, 2);
    await settle();
    assert.equal(stored(phone.db(A.id)).attempts.length, 3);
    assert.equal(items(one).length, 3);
    assert(!warned(one) && !warned(two));
  },

  async guest_tabs_still_reject() {
    const phone = device();
    const [one, two] = [await phone.tab(), await phone.tab()];
    answer(one, 0);
    await settle();
    answer(two, 1);
    await settle();
    assert(warned(two));
    assert.equal(stored(phone.db()).attempts.length, 1);
  },

  async adopt_waits_for_dialog() {
    const phone = device();
    phone.store.set('daylish-account', JSON.stringify(A));
    const [one, two] = [await phone.tab(), await phone.tab()];
    answer(one, 0);
    await settle();
    two.run('practice(1);state.hard=1;check("wrong")');
    await settle();
    assert.equal(items(two).length, 1);
    two.run('box.close()');
    assert.equal(items(two).length, 2);
  },

  async claim_moves_guest() {
    const phone = device();
    let tab = await phone.tab();
    assert.equal(await tab.run('progress.guest()'), null);
    answer(tab, 0);
    await tab.run(memory('entry'));
    await settle();
    phone.store.set('daylish1', '{}');
    tab.run(use(A));
    tab = await phone.tab();
    const guest = await tab.run('progress.guest()');
    assert.deepEqual(
      [guest.days, guest.attempts, guest.memories],
      [1, 1, 1]
    );
    assert(guest.revision > 0);
    const claimed = await tab.run('progress.claimGuest()');
    assert.equal(claimed.attempts.length, 1);
    assert.equal(stored(phone.db(A.id)).attempts.length, 1);
    assert.equal(phone.db(A.id).memories.size, 1);
    assert.equal(await tab.run('progress.guest()'), null);
    assert(!phone.store.has('daylish1'));
    tab.run('progress.setAccount(null)');
    tab = await phone.tab();
    assert.deepEqual(items(tab), []);
    assert.equal((await tab.run('progress.memories()')).length, 0);
  },

  async claim_survives_interruption() {
    const { phone, tab } = await guestWithProgress();
    phone.db().failNext = (draft) => draft.memories.size === 0;
    await assert.rejects(tab.run('progress.claimGuest()'));
    assert.equal(stored(phone.db()).attempts.length, 1);
    assert.equal(phone.db().memories.size, 1);
    phone.db().failNext = undefined;
    await tab.run('progress.claimGuest()');
    assert.equal(stored(phone.db(A.id)).attempts.length, 1);
    assert.equal(phone.db(A.id).memories.size, 1);
    assert.equal(phone.db().memories.size, 0);
  },

  async claim_twice() {
    const { phone, tab } = await guestWithProgress();
    const other = await phone.tab();
    await Promise.all([
      tab.run('progress.claimGuest()'),
      other.run('progress.claimGuest()'),
      tab.run('progress.claimGuest()')
    ]);
    assert.equal(stored(phone.db(A.id)).attempts.length, 1);
    assert.equal(phone.db(A.id).memories.size, 1);
    assert.equal(await tab.run('progress.guest()'), null);
  },

  async claim_retries_when_guest_changes() {
    const { phone, tab, guest } = await guestWithProgress();
    let raced = false;
    phone.db(A.id).failNext = () => {
      if (!raced) {
        raced = true;
        answer(guest, 1);
        guest.run(memory('late-entry'));
      }
    };
    await tab.run('progress.claimGuest()');
    assert(raced);
    assert.equal(stored(phone.db(A.id)).attempts.length, 2);
    assert.equal(phone.db(A.id).memories.size, 2);
  },

  async clear_sets_reset() {
    const phone = device();
    phone.store.set('daylish-account', JSON.stringify(A));
    const [one, two] = [await phone.tab(), await phone.tab()];
    answer(one, 0);
    await settle();
    two.run('persist()');
    await settle();
    assert.equal(items(two).length, 1);
    await one.run('progress.clear()');
    const cleared = stored(phone.db(A.id));
    assert(cleared.resetAt > 0);
    assert.deepEqual(cleared.attempts, []);
    two.run('persist()');
    await settle();
    assert.deepEqual(stored(phone.db(A.id)).attempts, []);
    assert.deepEqual(items(two), []);
  },

  async remove_account_keeps_guest() {
    const { phone, tab } = await guestWithProgress();
    answer(tab, 3);
    await settle();
    phone.store.set('daylish-pending-' + A.id, '1');
    phone.store.set('daylish-declined-' + B.id, '4');
    await tab.run(`progress.removeAccount('${A.id}')`);
    assert.equal(phone.db(A.id), undefined);
    assert.equal(stored(phone.db()).attempts.length, 1);
    assert(!phone.store.has('daylish-pending-' + A.id));
    assert(phone.store.has('daylish-declined-' + B.id));
  }
};

const unsaved = (phone) =>
  [...phone.store.keys()].filter((name) => name.startsWith('daylish-unsaved'));

async function profile(account) {
  const phone = device();
  if (account) phone.store.set('daylish-account', JSON.stringify(account));
  const tab = await phone.tab();
  return { phone, tab, db: phone.db(account?.id) };
}

// Run an action whose saves never reach the database, as when a page unloads.
async function interrupted(db, action) {
  db.lost = true;
  action();
  await settle();
  db.lost = false;
}

async function guestWithProgress() {
  const phone = device();
  const guest = await phone.tab();
  answer(guest, 0);
  await guest.run(memory('entry'));
  await settle();
  guest.run(use(A));
  return { phone, guest, tab: await phone.tab() };
}

(async () => {
  for (const [name, test] of Object.entries(cases)) {
    try {
      await test();
    } catch (error) {
      console.error(name);
      throw error;
    }
  }
  console.log('Account profile tests passed');
})();
