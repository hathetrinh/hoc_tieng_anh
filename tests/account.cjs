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
  console.log('Account tests passed');
  finished = true;
})();
let finished = false;
process.on('exit', () => {
  if (!finished) process.exitCode ||= 1;
});
