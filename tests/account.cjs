const assert = require('node:assert/strict');
const fs = require('node:fs');
const device = require('./device.cjs');

const A = { id: 'aaaa-1111', email: 'a@example.com' };
const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

// Records a query builder chain and answers with the next prepared reply.
function database(replies) {
  const queries = [];
  return {
    queries,
    from(table) {
      const query = { table, steps: [] };
      queries.push(query);
      const chain = new Proxy(
        {},
        {
          get: (_, name) =>
            name === 'then'
              ? (resolve, reject) => {
                  const reply = replies.shift();
                  return (
                    reply instanceof Error
                      ? Promise.reject(reply)
                      : Promise.resolve(reply)
                  ).then(resolve, reject);
                }
              : (...args) => {
                  query.steps.push([name, ...args]);
                  return chain;
                }
        }
      );
      return chain;
    }
  };
}

// A Supabase project with one Google user, shared by several devices.
function project(user = A) {
  const server = { row: null, online: true, session: null, log: [], user };
  const reply = (data, error = null, status = 200) => ({ data, error, status });
  const table = () => {
    const call = { filters: {} };
    const chain = {
      select: () => chain,
      maybeSingle: () => chain,
      insert: (values) => Object.assign(call, { kind: 'insert', values }) && chain,
      update: (values) => Object.assign(call, { kind: 'update', values }) && chain,
      eq: (name, value) => ((call.filters[name] = value), chain),
      then: (resolve, reject) => answer().then(resolve, reject)
    };
    async function answer() {
      server.log.push(call.kind ?? 'fetch');
      if (server.hang) return new Promise(() => {});
      if (!server.online) return reply(null, { message: 'Failed to fetch' }, 0);
      if (!server.session) return reply(null, { code: '42501' }, 401);
      const { row } = server;
      if (call.kind === 'insert') {
        if (row) return reply(null, { code: '23505' }, 409);
        if (server.full) return reply(null, { code: '23514' }, 400);
        server.row = { snapshot: structuredClone(call.values.snapshot), revision: 1 };
        return reply(null, null, 201);
      }
      if (call.kind === 'update') {
        if (row.revision !== call.filters.revision) return reply([]);
        if (server.full) return reply(null, { code: '23514' }, 400);
        server.row = structuredClone(call.values);
        return reply([{ revision: call.values.revision }]);
      }
      return reply(structuredClone(row));
    }
    return chain;
  };
  server.client = {
    from: table,
    auth: {
      async getSession() {
        return { data: { session: server.session }, error: null };
      },
      async signInWithOAuth(options) {
        server.log.push(JSON.parse(JSON.stringify(options)));
        return { data: {}, error: null };
      },
      async signOut(options) {
        server.log.push(['signOut', options.scope]);
        server.session = null;
        return { error: null };
      }
    },
    async rpc(name) {
      server.log.push(name);
      if (!server.online) return { error: { message: 'Failed to fetch' } };
      if (server.refuse) return { error: { message: 'refused' } };
      server.row = null;
      return { error: null };
    }
  };
  server.signedIn = () => (server.session = { user: { ...server.user } });
  return server;
}

const home = 'https://example.org/daylish/';
// Open the app like a page load. reloads counts location.reload() calls.
async function visit(server, phone = device(), options = {}) {
  const { url = home, config = true, globals = {}, setup = '', waits, silentScript } = options;
  const page = { phone, server, scripts: 0, reloads: 0, listeners: {}, urls: [], asked: [], agree: true };
  const { origin, pathname, protocol } = new URL(url);
  const listen = (name, run) => (page.listeners[name] ??= []).push(run);
  Object.assign(
    page,
    await phone.tab(
      {
        URL,
        URLSearchParams,
        // Browsers reject timers that are called as a method of another object.
        setTimeout(run, ms) {
          'use strict';
          if (this !== undefined) throw new TypeError('Illegal invocation');
          const timer = setTimeout(run, ms >= 15000 ? (waits ?? ms) : ms);
          // Short waits must keep Node running until they end.
          if (!waits || ms < 15000) timer.unref();
          return timer;
        },
        clearTimeout(timer) {
          'use strict';
          if (this !== undefined) throw new TypeError('Illegal invocation');
          clearTimeout(timer);
        },
        addEventListener: listen,
        location: {
          href: url,
          origin: origin === 'null' ? 'file://' : origin,
          pathname,
          protocol,
          reload: () => page.reloads++
        },
        history: { replaceState: (_, __, to) => page.urls.push(to) },
        fetch: async () => ({ ok: false, status: 404 }),
        supabase: { createClient: (...args) => ((page.client = args), server.client) },
        console: { warn() {} },
        confirm: (text) => {
          page.asked.push(text);
          return page.answers?.length ? page.answers.shift() : page.agree;
        },
        ...globals,
        document: {
          visibilityState: 'visible',
          addEventListener: listen,
          createElement: () => ({}),
          head: {
            append(script) {
              page.scripts++;
              if (silentScript) return;
              if (!server.online) return queueMicrotask(() => script.onerror());
              queueMicrotask(() => {
                script.onload();
              });
            }
          }
        }
      },
      (config
        ? "accountConfig.url='https://x.supabase.co';accountConfig.key='sb_publishable_x';"
        : '') +
        setup
    )
  );
  await settle();
  page.fire = async (name) => {
    for (const run of page.listeners[name] ?? []) run({ key: 'daylish-account', persisted: true });
    await settle();
  };
  page.learn = async (k) => {
    page.run(`practice(${k});state.hard=1;check(phrase(${k}));box.close()`);
    await settle();
  };
  page.panel = () => page.run('account.panel()');
  page.count = () => page.run('state.attempts.length');
  return page;
}

const cases = {
  async remote_queries() {
    const client = database([
      { data: null, error: null, status: 200 },
      { data: { snapshot: { a: 1 }, revision: 3 }, error: null, status: 200 },
      { data: null, error: null, status: 201 },
      { data: null, error: { code: '23505' }, status: 409 },
      { data: [{ revision: 4 }], error: null, status: 200 },
      { data: [], error: null, status: 200 }
    ]);
    const { run } = await device().tab({ client });
    run(`var remote=createRemote(client,'${A.id}')`);
    assert.equal(await run('remote.fetch()'), null);
    assert.equal((await run('remote.fetch()')).revision, 3);
    assert.equal(await run('remote.insert({b:2})'), true);
    assert.equal(await run('remote.insert({b:2})'), false);
    assert.equal(await run('remote.update({c:3},3)'), true);
    assert.equal(await run('remote.update({c:3},3)'), false);
    const [read, , insert, , update] = client.queries.map(({ table, steps }) => {
      assert.equal(table, 'progress');
      return JSON.parse(JSON.stringify(steps));
    });
    assert.deepEqual(read, [
      ['select', 'snapshot,revision'],
      ['eq', 'user_id', A.id],
      ['maybeSingle']
    ]);
    assert.deepEqual(insert[0], ['insert', { user_id: A.id, snapshot: { b: 2 } }]);
    const { updated_at, ...values } = update[0][1];
    assert.deepEqual(values, { snapshot: { c: 3 }, revision: 4 });
    assert(Date.parse(updated_at) > 0);
    assert.deepEqual(update.slice(1), [
      ['eq', 'user_id', A.id],
      ['eq', 'revision', 3],
      ['select', 'revision']
    ]);
  },

  async remote_errors() {
    const expected = [
      [new TypeError('Failed to fetch'), 'offline'],
      [{ error: { message: 'TypeError: Failed to fetch', code: '' }, status: 0 }, 'offline'],
      [{ error: { code: 'PGRST301' }, status: 401 }, 'auth'],
      [{ error: { code: '42501' }, status: 403 }, 'auth'],
      // The user was deleted on another device while this session lived on.
      [{ error: { code: '23503' }, status: 409 }, 'auth'],
      [{ error: { code: '23514' }, status: 400 }, 'other'],
      [{ error: { code: '' }, status: 503 }, 'other']
    ];
    const client = database(expected.map(([reply]) => reply));
    const { run } = await device().tab({ client });
    run(`var remote=createRemote(client,'${A.id}')`);
    for (const [, kind] of expected)
      await assert.rejects(run('remote.insert({})'), (error) => {
        assert.equal(error.kind, kind);
        return true;
      });
  },

  async config_is_safe() {
    const { read } = await device().tab();
    const { url, key } = read('accountConfig');
    assert.equal(!url, !key);
    if (!key) return;
    assert.match(url, /^https:\/\/[a-z0-9-]+\.supabase\.co$/);
    const role = () =>
      JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role;
    assert(key.startsWith('sb_publishable_') || role() === 'anon');
    // Signing in needs the vendored library, in the repository and the package.
    for (const root of ['', 'dist/daylish/'])
      assert(fs.statSync(root + 'assets/vendor/supabase.js').size);
  },

  async disabled_is_silent() {
    const variants = [
      { config: false },
      { url: 'file:///Users/x/index.html' },
      { globals: { indexedDB: undefined } }
    ];
    for (const options of variants) {
      const page = await visit(project(), device(), options);
      assert.equal(page.panel(), '');
      await page.learn(0);
      assert.equal(page.scripts, 0);
      assert.deepEqual(page.server.log, []);
    }
  },

  async signed_out_loads_nothing() {
    const page = await visit(project());
    assert.match(page.panel(), /Lưu tiến độ với Google/);
    for (const text of ['email', 'ảnh đại diện', 'Supabase', 'người quản trị', 'xóa'])
      assert(page.panel().toLowerCase().includes(text.toLowerCase()), text);
    await page.learn(0);
    assert.equal(page.scripts, 0);
    assert(!page.panel().includes('Đồng bộ ngay'));
  },

  async sign_in_starts_at_this_page() {
    const page = await visit(project(), device(), { url: home + 'index.html' });
    await page.run('account.signIn()');
    assert.equal(page.scripts, 1);
    const [url, key, options] = page.client;
    assert.deepEqual([url, key], ['https://x.supabase.co', 'sb_publishable_x']);
    assert.equal(options.auth.flowType, 'pkce');
    assert.equal(options.auth.storageKey, 'daylish-auth');
    assert.equal(page.server.log[0].provider, 'google');
    assert.equal(page.server.log[0].options.redirectTo, home);
  },

  async callback_switches_profile() {
    const server = project();
    const page = await signIn(server);
    assert.deepEqual(page.read('progress.account()'), A);
    await page.learn(0);
    await page.run('account.syncNow()');
    assert.equal(server.row.snapshot.attempts.length, 1);
    assert.match(page.panel(), /Đã đồng bộ lúc \d\d:\d\d/);
    assert(page.panel().includes(A.email));
    // The same account on a phone continues where the computer stopped.
    const phone = await signIn(server, device());
    assert.equal(phone.count(), 1);
  },

  async offline_start_opens_account() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    server.online = false;
    const later = await visit(server, page.phone);
    assert.equal(later.count(), 1);
    assert.match(later.panel(), /Chưa có mạng · Đã lưu trên máy này/);
    await later.learn(1);
    server.online = true;
    await later.fire('online');
    assert.equal(server.row.snapshot.attempts.length, 2);
  },

  async cancelled_consent() {
    for (const suffix of ['?error=access_denied', '#error=access_denied']) {
      const server = project();
      const first = await visit(server);
      await first.learn(0);
      const page = await visit(server, first.phone, { url: home + suffix });
      assert.equal(page.run('progress.account()'), null);
      assert.equal(page.count(), 1);
      assert.deepEqual(page.urls, ['/daylish/']);
      assert.match(page.panel(), /Bạn chưa đăng nhập\. Tiến độ vẫn ở trên máy này\./);
      assert.equal(page.scripts, 0);
    }
  },

  async failed_exchange_stays_guest() {
    const page = await visit(project(), device(), { url: home + '?code=expired' });
    assert.equal(page.run('progress.account()'), null);
    assert.equal(page.reloads, 0);
    assert.deepEqual(page.urls, ['/daylish/']);
    assert.match(page.panel(), /Không đăng nhập được/);
  },

  async escapes_email() {
    const email = '"<img src=x onerror=alert(1)>"@x.vn';
    const page = await signIn(project({ ...A, email }));
    assert(!page.panel().includes('<img'));
    assert(page.panel().includes('&lt;img'));
  },

  async claim_before_sync() {
    const server = project();
    const guest = await visit(server);
    await guest.learn(0);
    const page = await signIn(server, guest.phone);
    assert.deepEqual(server.row.snapshot.attempts, []);
    assert.equal(page.count(), 0);
    const question = /Máy này có tiến độ 1 ngày học chưa thuộc tài khoản nào\. Đây là của bạn\?/;
    assert.match(page.elements.dialog.innerHTML, question);
    assert.match(page.panel(), question);
    // A double tap must not run the claim twice or lose anything.
    await Promise.all([page.run('account.claim(true)'), page.run('account.claim(true)')]);
    await settle();
    assert.equal(page.count(), 1);
    assert.equal(server.row.snapshot.attempts.length, 1);
    assert(!question.test(page.panel()));
  },

  async failed_claim_can_be_repeated() {
    const server = project();
    const guest = await visit(server);
    await guest.learn(0);
    const page = await signIn(server, guest.phone);
    guest.phone.db(A.id).fail = true;
    await page.run('account.claim(true)');
    assert.match(page.panel(), /Chưa chuyển được/);
    assert.deepEqual(server.row.snapshot.attempts, []);
    guest.phone.db(A.id).fail = false;
    await page.run('account.claim(true)');
    assert.equal(page.count(), 1);
  },

  async claim_survives_an_earlier_reset() {
    const server = project();
    const phone = await visit(server);
    await phone.learn(0);
    const computer = await signIn(server, device());
    await computer.run('clearProgress()');
    await visit(server, computer.phone);
    assert(server.row.snapshot.resetAt > 0);
    const page = await signIn(server, phone.phone);
    // Offline, this device cannot know about the reset, so nothing moves.
    const { online } = server;
    server.online = false;
    await page.run('account.claim(true)');
    assert.match(page.panel(), /Cần có mạng/);
    assert.equal(JSON.parse(phone.phone.db().record.snapshot).attempts.length, 1);
    server.online = online;
    await page.run('account.claim(true)');
    assert.equal(page.count(), 1);
    assert.equal(server.row.snapshot.attempts.length, 1);
    assert.equal((await visit(server, phone.phone)).count(), 1);
  },

  async import_needs_a_connection() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    const file = page.run("progress.encode(state,'export')");
    server.online = false;
    await importFile(page, file);
    assert.match(page.elements['#backup-status'].textContent, /Cần có mạng/);
    assert.equal(page.reloads, 0);
  },

  async declined_is_remembered() {
    const server = project();
    let guest = await visit(server);
    await guest.learn(0);
    let page = await signIn(server, guest.phone);
    await page.run('account.claim(false)');
    assert.equal(page.count(), 0);
    assert.equal(server.row.snapshot.attempts.length, 0);
    page = await visit(server, guest.phone);
    assert(!page.panel().includes('Đây là của bạn'));
    // New guest work after signing out is asked about again.
    page.run('progress.setAccount(null)');
    guest = await visit(server, guest.phone);
    assert.equal(guest.count(), 1);
    await guest.learn(1);
    page = await signIn(server, guest.phone);
    assert(page.panel().includes('Đây là của bạn'));
  },

  async status_copy() {
    const page = await signIn(project());
    const texts = {
      syncing: 'Đang đồng bộ…',
      offline: 'Chưa có mạng · Đã lưu trên máy này',
      signin: 'Cần đăng nhập lại',
      update: 'Tải lại trang để cập nhật Daylish rồi đồng bộ tiếp',
      error: 'Chưa đồng bộ được · Đã lưu trên máy này'
    };
    for (const [name, text] of Object.entries(texts))
      assert.equal(page.run(`account.describe({name:'${name}'})`), text);
    assert.match(
      page.run(`account.describe({name:'synced',at:${new Date(2026, 0, 1, 20, 5).getTime()}})`),
      /^Đã đồng bộ lúc 20:05$/
    );
  },

  async lesson_survives_sync_failure() {
    const server = project();
    const page = await signIn(server);
    server.session = null;
    await page.learn(0);
    await page.run('account.syncNow()');
    assert.match(page.panel(), /Cần đăng nhập lại/);
    assert.notEqual(page.elements['#storage-error']?.hidden, false);
    assert.equal((await visit(server, page.phone)).count(), 1);
  },

  async hidden_page_sends_pending_work() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    assert.equal(server.row.snapshot.attempts.length, 0);
    page.run("document.visibilityState='hidden'");
    await page.fire('visibilitychange');
    assert.equal(server.row.snapshot.attempts.length, 1);
    const calls = server.log.length;
    await page.fire('visibilitychange');
    assert.equal(server.log.length, calls);
  },

  async other_tab_reloads() {
    const page = await visit(project());
    await page.fire('storage');
    assert.equal(page.reloads, 1);
  },

  async progress_page_text() {
    const server = project();
    const page = await visit(server);
    page.run('page=3;render()');
    const text = 'Tiến độ chỉ lưu trên trình duyệt này';
    assert(page.elements.main.innerHTML.includes(text));
    assert(page.elements.main.innerHTML.includes('Lưu tiến độ với Google'));
    const signed = await signIn(server, page.phone);
    signed.run('page=3;render()');
    assert(!signed.elements.main.innerHTML.includes(text));
  },

  async sign_out_keeps_data() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    await page.run(entry('mine'));
    page.phone.store.set('daylish-auth', 'token');
    await page.run('account.signOut(false)');
    // The last work is sent before the session ends.
    assert.equal(server.row.snapshot.attempts.length, 1);
    assert.deepEqual(server.log.at(-1), ['signOut', 'local']);
    assert(!page.phone.store.has('daylish-auth'));
    assert.equal(page.reloads, 1);
    const guest = await visit(server, page.phone);
    assert.equal(guest.count(), 0);
    const back = await signIn(server, page.phone);
    assert.equal(back.count(), 1);
    assert.equal((await back.run('progress.memories()')).length, 1);
  },

  async sign_out_removes_data() {
    const server = project();
    const guest = await visit(server);
    await guest.learn(5);
    const page = await signIn(server, guest.phone);
    await page.run('account.claim(false)');
    await page.learn(0);
    await page.run(entry('one'));
    await page.run(entry('two'));
    server.online = false;
    await page.run('account.askSignOut()');
    const dialog = page.elements.dialog.innerHTML;
    assert.match(dialog, /Giữ trên máy này/);
    assert.match(dialog, /2 bài Time Machine/);
    assert.match(dialog, /Còn tiến độ chưa đồng bộ/);
    page.agree = false;
    await page.run('account.signOut(true)');
    assert.equal(page.reloads, 0);
    assert(page.phone.db(A.id).record);
    page.agree = true;
    await page.run('account.signOut(true)');
    assert.equal(page.phone.db(A.id), undefined);
    assert.equal(page.run('progress.account()'), null);
    assert.equal((await visit(server, page.phone)).count(), 1);
  },

  async sign_out_offline() {
    const server = project();
    const page = await signIn(server);
    page.phone.store.set('daylish-auth', 'token');
    server.online = false;
    server.client.auth.signOut = async () => {
      throw new Error('offline');
    };
    await page.run('account.signOut(false)');
    assert.equal(page.run('progress.account()'), null);
    assert(!page.phone.store.has('daylish-auth'));
    assert.equal(page.reloads, 1);
  },

  async import_merges_for_account() {
    const server = project();
    const writer = await visit(server);
    await writer.learn(3);
    const file = writer.run("progress.encode({...state,resetAt:Date.now()+9e6})");
    const page = await signIn(server);
    await page.learn(0);
    await importFile(page, file);
    assert.match(page.asked.at(-1), /Thêm/);
    assert.equal(page.reloads, 1);
    const later = await visit(server, page.phone);
    assert.equal(later.count(), 2);
    assert.equal(later.run('state.resetAt'), undefined);
    // Without an account the file still replaces everything.
    const guest = await visit(server);
    await guest.learn(0);
    await importFile(guest, file);
    assert.match(guest.asked.at(-1), /Thay toàn bộ/);
    const replaced = await visit(server, guest.phone);
    assert.deepEqual(replaced.read('state.attempts.map((r)=>r.item)'), ['introduce.origin']);
    assert.equal(replaced.run('state.resetAt'), undefined);
  },

  async import_restores_after_clear() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    const file = page.run("progress.encode(state,'export')");
    await page.run('account.syncNow()');
    const other = await signIn(server, device());
    assert.equal(other.count(), 1);
    await page.run('clearProgress()');
    let later = await visit(server, page.phone);
    assert.equal(later.count(), 0);
    await importFile(later, file);
    later = await visit(server, page.phone);
    assert.equal(later.count(), 1);
    await other.run('account.syncNow()');
    assert.equal(other.count(), 1);
    assert.equal(server.row.snapshot.attempts.length, 1);
  },

  async import_repairs_unreadable_profile() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    const file = page.run("progress.encode(state,'export')");
    page.phone.db(A.id).record.snapshot = '{';
    const broken = await visit(server, page.phone);
    assert.match(broken.elements.main.innerHTML, /Khôi phục/);
    await importFile(broken, file);
    assert.equal((await visit(server, page.phone)).count(), 1);
  },

  async clear_offline_reaches_cloud() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    await page.run('account.syncNow()');
    server.online = false;
    page.agree = false;
    await page.run('clearProgress()');
    assert.match(page.asked.at(-1), /Bản trên tài khoản sẽ được xóa khi có mạng/);
    assert.match(page.asked.at(-1), /máy khác/);
    assert.equal(stored(page).attempts.length, 1);
    page.agree = true;
    await page.run('clearProgress()');
    assert.equal(server.row.snapshot.attempts.length, 1);
    server.online = true;
    await visit(server, page.phone);
    assert.deepEqual(server.row.snapshot.attempts, []);
  },

  async delete_account() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    page.agree = false;
    await page.run('account.deleteAccount()');
    assert(!server.log.includes('delete_account'));
    page.agree = true;
    for (const problem of [{ online: false }, { online: true, refuse: true }]) {
      Object.assign(server, problem);
      await page.run('account.deleteAccount()');
      assert.match(page.panel(), /Chưa xóa được tài khoản/);
      assert.equal(stored(page).attempts.length, 1);
      assert.equal(page.reloads, 0);
    }
    server.refuse = false;
    await page.run('account.deleteAccount()');
    assert.equal(server.row, null);
    assert.equal(page.phone.db(A.id), undefined);
    assert.equal(page.run('progress.account()'), null);
    assert.equal(page.reloads, 1);
  },

  async deleted_elsewhere() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    server.session = null;
    await page.run('account.syncNow()');
    for (const text of ['Cần đăng nhập lại', 'Tải bản sao', 'Xóa khỏi máy này'])
      assert(page.panel().includes(text), text);
    assert.equal(page.count(), 1);
  },

  // Removing a profile must never silently delete the only copy.
  async dismissed_question_still_syncs() {
    const server = project();
    const guest = await visit(server);
    await guest.learn(0);
    const page = await signIn(server, guest.phone);
    page.run('box.close()');
    await page.learn(1);
    await page.run('account.syncNow()');
    assert.deepEqual(items(server), ['greet.meet']);
    assert.match(page.panel(), /Đã đồng bộ/);
    assert.match(page.panel(), /Đây là của bạn/);
    await page.learn(2);
    await page.run('account.signOut(true)');
    assert.deepEqual(items(server), ['greet.meet', 'introduce.name']);
  },

  async remove_stops_when_claimed_work_is_unsent() {
    const server = project();
    const guest = await visit(server);
    await guest.learn(0);
    const page = await signIn(server, guest.phone);
    server.full = true;
    await page.run('account.claim(true)');
    assert.equal(page.count(), 1);
    await page.run('account.askSignOut()');
    assert.match(page.elements.dialog.innerHTML, /Còn tiến độ chưa đồng bộ/);
    // Agree to remove, then refuse once told that work is unsent.
    page.answers = [true, false];
    await page.run('account.signOut(true)');
    assert.match(page.asked.at(-1), /Chưa gửi được/);
    assert.equal(page.reloads, 0);
    assert.equal(stored(page).attempts.length, 1);
  },

  async other_tab_work_is_sent_before_removal() {
    const server = project();
    const one = await signIn(server);
    const two = await visit(server, one.phone);
    await two.learn(0);
    await one.run('account.syncNow()');
    assert.deepEqual(items(server), ['greet.morning']);
    await two.learn(1);
    await one.run('account.signOut(true)');
    assert.deepEqual(items(server), ['greet.morning', 'greet.meet']);
  },

  async offline_clear_is_marked_unsent() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    await page.run('account.syncNow()');
    server.online = false;
    await page.run('clearProgress()');
    const later = await visit(server, page.phone);
    await later.run('account.askSignOut()');
    assert.match(later.elements.dialog.innerHTML, /Còn tiến độ chưa đồng bộ/);
    server.online = true;
    await later.run('account.signOut(true)');
    assert.deepEqual(items(server), []);
  },

  // A tab must never act for an account other than the one it opened.
  async stale_tab_never_writes_to_another_account() {
    const server = project();
    const phone = device();
    const guest = await visit(server, phone);
    await guest.learn(0);
    server.signedIn();
    guest.run(`progress.setAccount(${JSON.stringify(A)})`);
    await guest.learn(1);
    await guest.run('account.syncNow()');
    await guest.run('account.deleteAccount()');
    assert.deepEqual(server.log, []);
    assert(guest.reloads > 0);

    const B = { id: 'bbbb-2222', email: 'b@example.com' };
    const page = await signIn(server, device());
    await page.learn(2);
    server.log.length = 0;
    page.run(`progress.setAccount(${JSON.stringify(B)})`);
    await page.run('account.syncNow()');
    await page.run('account.deleteAccount()');
    assert.deepEqual(server.log, []);
    assert.equal(page.reloads, 2);
  },

  async delete_checks_the_session_owner() {
    const server = project();
    const page = await signIn(server);
    server.session = { user: { id: 'bbbb-2222', email: 'b@example.com' } };
    await page.run('account.deleteAccount()');
    assert(!server.log.includes('delete_account'));
    assert.match(page.panel(), /Chưa xóa được tài khoản/);
  },

  async account_change_while_loading_reloads() {
    const server = project();
    // Another tab signs in while this one is still opening its profile.
    const page = await visit(server, device(), {
      setup: `{
        const open = progress.read;
        progress.read = async () => {
          const result = await open();
          progress.setAccount(${JSON.stringify(A)});
          return result;
        };
      }`
    });
    assert(page.reloads > 0);
    assert.deepEqual(server.log, []);
    // A page restored from the back/forward cache checks again.
    const old = await visit(server, device());
    old.run(`progress.setAccount(${JSON.stringify(A)})`);
    await old.fire('pageshow');
    assert(old.reloads > 0);
  },

  async finished_turn_stays_finished() {
    for (const finish of ['finishTodayTurn()', "todayResult('correct')"]) {
      const server = project();
      const page = await signIn(server);
      page.run('todaySample(false)');
      await settle();
      page.run(`writing={help:'none',fresh:true};${finish};save()`);
      await settle();
      page.run('box.close()');
      await page.run('account.syncNow()');
      const later = await visit(server, page.phone);
      for (const tab of [page, later])
        assert.deepEqual(
          tab.read('[state.today.step,state.today.stage,state.today.sample]'),
          [1, 'ready', false]
        );
    }
  },

  async claim_problem_is_shown_in_the_dialog() {
    const server = project();
    const guest = await visit(server);
    await guest.learn(0);
    const page = await signIn(server, guest.phone);
    assert.match(page.elements.dialog.innerHTML, /id="claim"/);
    server.online = false;
    const claiming = page.run('account.claim(true)');
    assert.match(page.elements['#claim'].innerHTML, /Đang chuyển/);
    await claiming;
    assert.equal(page.elements.dialog.open, true);
    assert.match(page.elements['#claim'].innerHTML, /Cần có mạng/);
    assert.match(page.elements['#claim'].innerHTML, /Của tôi/);
  },

  async unreadable_profile_reloads_from_cloud() {
    const { server, phone } = await damaged();
    const page = await visit(server, phone);
    assert.match(page.elements.main.innerHTML, /Tải lại từ tài khoản/);
    assert.match(page.elements.main.innerHTML, /Đăng xuất/);

    page.agree = false;
    await page.run('account.recover()');
    assert.equal(phone.db(A.id).record.snapshot, '{');
    page.agree = true;
    server.online = false;
    await page.run('account.recover()');
    assert.match(page.panel(), /Chưa tải được/);
    assert.equal(phone.db(A.id).record.snapshot, '{');
    server.online = true;
    server.session = null;
    await page.run('account.recover()');
    assert.match(page.panel(), /Đăng nhập lại/);
    server.signedIn();
    const good = server.row;
    server.row = { snapshot: { version: 99 }, revision: 9 };
    await page.run('account.recover()');
    assert.match(page.panel(), /cập nhật Daylish/);
    server.row = null;
    await page.run('account.recover()');
    assert.match(page.panel(), /chưa có bản lưu/);
    assert.equal(phone.db(A.id).record.snapshot, '{');
    assert.equal(page.reloads, 0);

    server.row = good;
    await page.run('account.recover()');
    assert.equal(page.reloads, 1);
    const back = await visit(server, phone);
    assert.equal(back.count(), 1);
    assert.equal((await back.run('progress.memories()')).length, 1);
  },

  async unreadable_profile_can_sign_in_again() {
    const { server, phone } = await damaged();
    server.log.length = 0;
    const page = await visit(server, phone, { url: home + '?code=abc' });
    assert.deepEqual(page.urls, ['/daylish/']);
    assert.equal(page.reloads, 1);
    assert.deepEqual(server.log, []);
  },

  async unreadable_profile_can_sign_out() {
    for (const remove of [false, true]) {
      const { server, phone } = await damaged();
      const before = structuredClone(server.row);
      const page = await visit(server, phone);
      await page.run('account.askSignOut()');
      await page.run(`account.signOut(${remove})`);
      assert.equal(page.run('progress.account()'), null);
      assert.equal(Boolean(phone.db(A.id)), !remove);
      // The damaged copy must not change the good one.
      assert.deepEqual(server.row, before);
      assert.equal((await visit(server, phone)).count(), 0);
    }
  },

  async recovery_keeps_a_profile_repaired_elsewhere() {
    const { server, phone, good } = await damaged();
    const page = await visit(server, phone);
    const record = phone.db(A.id).record;
    record.snapshot = good;
    server.row.snapshot.attempts = [];
    await page.run('account.recover()');
    assert.equal(JSON.parse(phone.db(A.id).record.snapshot).attempts.length, 1);
    assert.equal(page.reloads, 1);
  },

  async signing_out_shows_progress_once() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    await page.run('account.askSignOut()');
    const leaving = page.run('account.signOut(false)');
    assert.match(page.panel(), /Đang đăng xuất/);
    assert(!page.panel().includes('<button'));
    assert.match(page.elements['#leave'].innerHTML, /Đang đăng xuất/);
    await Promise.all([
      leaving,
      page.run('account.signOut(true)'),
      page.run('account.deleteAccount()')
    ]);
    assert.deepEqual(page.asked, []);
    assert.equal(server.log.filter((row) => row[0] === 'signOut').length, 1);
    assert.equal(page.reloads, 1);
    assert(page.phone.db(A.id).record);
  },

  async refused_removal_restores_the_panel() {
    const server = project();
    const page = await signIn(server);
    await page.learn(0);
    server.online = false;
    await page.run('account.askSignOut()');
    page.answers = [true, false];
    await page.run('account.signOut(true)');
    assert.match(page.panel(), /Đăng xuất/);
    assert(!page.panel().includes('Đang đăng xuất'));
    assert.equal(page.elements.dialog.open, false);
  },

  async failed_removal_is_reported() {
    for (const stuck of ['error', 'silence']) {
      const server = project();
      const page = await signIn(server, device(), impatient);
      await page.learn(0);
      const { indexedDB } = page.phone;
      const remove = indexedDB.deleteDatabase;
      indexedDB.deleteDatabase = () => {
        const request = { error: new Error('disk') };
        if (stuck === 'error') queueMicrotask(() => request.onerror());
        return request;
      };
      await page.run('account.signOut(true)');
      assert.match(page.panel(), /Chưa xóa được dữ liệu/);
      assert.match(page.panel(), /vẫn còn trên máy này/);
      assert.equal(page.reloads, 0);
      // A reload before trying again still offers the removal.
      const later = await visit(server, page.phone);
      assert.match(later.panel(), /Xóa khỏi máy này/);
      indexedDB.deleteDatabase = remove;
      page.asked.length = 0;
      await page.run('account.removeData()');
      assert.deepEqual(page.asked, []);
      assert.equal(page.phone.db(A.id), undefined);
      assert.equal(page.run('progress.account()'), null);
      assert.equal(page.reloads, 1);
    }
  },

  async silent_service_never_blocks() {
    const never = () => new Promise(() => {});
    const server = project();
    server.signedIn();
    const { getSession } = server.client.auth;
    server.client.auth.getSession = never;
    const back = await visit(server, device(), {
      url: home + '?code=abc',
      ...impatient
    });
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.match(back.panel(), /Không đăng nhập được/);
    assert.deepEqual(back.urls, ['/daylish/']);

    server.client.auth.getSession = getSession;
    const page = await signIn(server, device(), impatient);
    await page.learn(0);
    for (const [owner, name] of [
      [server.client.auth, 'getSession'],
      [server.client, 'rpc']
    ]) {
      const working = owner[name];
      owner[name] = never;
      const deleting = page.run('account.deleteAccount()');
      assert.match(page.panel(), /Đang xóa tài khoản/);
      await deleting;
      assert.match(page.panel(), /Chưa xác nhận được/);
      assert.match(page.panel(), /Xóa tài khoản/);
      assert(page.phone.db(A.id).record);
      owner[name] = working;
    }
    // A script that never loads must not block signing out either.
    const stalled = await visit(server, page.phone, {
      ...impatient,
      silentScript: true
    });
    await stalled.run('account.signOut(false)');
    assert.equal(stalled.run('progress.account()'), null);
  }
};

// Long waits end quickly, so a test can sit out a silent service.
const impatient = { waits: 20 };

// An account with one lesson in the cloud and an unreadable copy on the phone.
async function damaged() {
  const server = project();
  const page = await signIn(server);
  await page.learn(0);
  await page.run(entry('mine'));
  await page.run('account.syncNow()');
  const { phone } = page;
  const good = phone.db(A.id).record.snapshot;
  phone.db(A.id).record.snapshot = '{';
  return { server, phone, good };
}

const items = (server) => server.row.snapshot.attempts.map((row) => row.item);
const entry = (id) =>
  `progress.memories('add',{id:'${id}',kind:'write',content:'private'})`;
const stored = (page) => JSON.parse(page.phone.db(A.id).record.snapshot);
async function importFile(page, text) {
  page.elements['#backup-status'] ??= {};
  page.elements['#backup-status'].isConnected = true;
  await page.run(
    `importProgress({files:[{text:async()=>${JSON.stringify(text)}}]})`
  );
}

// Return from Google, then follow the reload into the account profile.
async function signIn(server, phone = device(), options = {}) {
  server.signedIn();
  const back = await visit(server, phone, { url: home + '?code=abc' });
  assert.equal(back.reloads, 1);
  assert.deepEqual(back.urls, ['/daylish/']);
  return visit(server, phone, options);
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
  console.log('Account tests passed');
  finished = true;
})();
let finished = false;
process.on('exit', () => {
  if (!finished) process.exitCode ||= 1;
});
