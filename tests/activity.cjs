const assert = require('node:assert/strict');
const open = require('./open-day.cjs');

(async () => {
  const storage = {};
  let app = await open(storage);
  const stats = () => ({ ...app.run('activityStats()') });
  const practice = (k) => app.run(`practice(${k});check(phrase(${k}))`);
  assert.deepEqual(stats(), { streak: 0, xp: 0 });
  app.run("practice(0);check('wrong')");
  assert.equal(app.nodes['#feedback'].className, 'retry-note');
  assert.equal(stats().xp, 0);
  practice(0);
  assert.match(app.nodes.dialog.innerHTML, /reaction happy/);
  practice(1);
  assert.match(app.nodes.dialog.innerHTML, /reaction celebrate/);
  practice(1);
  assert.doesNotMatch(app.nodes.dialog.innerHTML, /reaction celebrate/);
  assert.deepEqual(stats(), { streak: 1, xp: 10 });
  app = await open(storage, 2);
  assert.deepEqual(stats(), { streak: 1, xp: 10 });
  practice(0);
  assert.deepEqual(stats(), { streak: 2, xp: 20 });
  app = await open(storage, 4);
  assert.deepEqual(stats(), { streak: 0, xp: 20 });
  practice(0);
  app.run('state.dates.push(day(), day(1))');
  assert.deepEqual(stats(), { streak: 1, xp: 30 });
  for (let goal = 0; goal < 3; goal++) {
    app.run(`state.goal=${goal};page=1;render()`);
    assert.equal(app.nodes.main.innerHTML.match(/onclick="start\(/g).length, 7);
    assert.match(app.nodes.main.innerHTML, /30 XP/);
  }
  app.run('page=3;render()');
  assert.match(app.nodes.main.innerHTML, /30 XP/);
  console.log('Activity, route and celebration tests passed');
})();
