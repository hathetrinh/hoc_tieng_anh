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
        server.row = { snapshot: structuredClone(call.values.snapshot), revision: 1 };
        return reply(null, null, 201);
      }
      if (call.kind === 'update') {
        if (row.revision !== call.filters.revision) return reply([]);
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
      }
    }
  };
  server.signedIn = () => (server.session = { user: { ...server.user } });
  return server;
}

const home = 'https://example.org/daylish/';
// Open the app like a page load. reloads counts location.reload() calls.
async function visit(server, phone = device(), options = {}) {
  const { url = home, config = true, globals = {}, setup = '' } = options;
  const page = { phone, server, scripts: 0, reloads: 0, listeners: {}, urls: [] };
  const { origin, pathname, protocol } = new URL(url);
  const listen = (name, run) => (page.listeners[name] ??= []).push(run);
  Object.assign(
    page,
    await phone.tab(
      {
        URL,
        URLSearchParams,
        setTimeout: (run, ms) => {
          const timer = setTimeout(run, ms);
          timer.unref();
          return timer;
        },
        clearTimeout,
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
        confirm: () => true,
        ...globals,
        document: {
          visibilityState: 'visible',
          addEventListener: listen,
          createElement: () => ({}),
          head: {
            append(script) {
              page.scripts++;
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
    for (const run of page.listeners[name] ?? []) run({ key: 'daylish-account' });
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
    assert.deepEqual(server.log, []);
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
    assert.deepEqual(server.log, []);
    guest.phone.db(A.id).fail = false;
    await page.run('account.claim(true)');
    assert.equal(page.count(), 1);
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
  }
};

// Return from Google, then follow the reload into the account profile.
async function signIn(server, phone = device()) {
  server.signedIn();
  const back = await visit(server, phone, { url: home + '?code=abc' });
  assert.equal(back.reloads, 1);
  assert.deepEqual(back.urls, ['/daylish/']);
  return visit(server, phone);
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
