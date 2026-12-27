const vm = require('node:vm'),
  assert = require('node:assert/strict');
const elements = {};
const stored = {};
async function load() {
  const ctx = vm.createContext({
    document: {
      querySelector: (key) => (elements[key] ??= { showModal() {}, close() {} })
    },
    localStorage: {
      getItem: (k) => stored[k],
      setItem: (k, v) => (stored[k] = v)
    }
  });
  for (const path of ['src/lesson-data.js', 'src/adventure.js', 'src/merge.js'])
    vm.runInContext(require('node:fs').readFileSync(path, 'utf8'), ctx);
  vm.runInContext(require('node:fs').readFileSync('scenes.js', 'utf8'), ctx);
  vm.runInContext(
    require('node:fs').readFileSync('challenges.js', 'utf8'),
    ctx
  );
  vm.runInContext(
    require('node:fs').readFileSync('src/progress.js', 'utf8'),
    ctx
  );
  vm.runInContext(
    require('node:fs').readFileSync('src/assessment.js', 'utf8'),
    ctx
  );
  vm.runInContext(require('node:fs').readFileSync('src/today.js', 'utf8'), ctx);
  vm.runInContext(
    require('node:fs').readFileSync('src/teacher.js', 'utf8'),
    ctx
  );
  vm.runInContext(
    require('node:fs').readFileSync('src/time-machine.js', 'utf8'),
    ctx
  );
  await vm.runInContext(require('node:fs').readFileSync('app.js', 'utf8'), ctx);
  return (code) => vm.runInContext(code, ctx);
}
(async () => {
  let run = await load();
  run('start(next);ask();check("wrong")');
  run = await load();
  assert.equal(run('state.attempts.at(-1).result'), 'incorrect');
  assert.equal(run('Object.keys(state.cards).length'), 0);
  run('start(next);ask()');
  run('check("good morning")');
  run = await load();
  assert.equal(run('start(next);queue[0]'), 1);
  run('ask();check("Nice to meet you.")');
  assert.equal(run('next'), 1);
  assert.equal(run('due().length'), 0);
  // With nothing due, extra practice repeats a learned sentence, not a new one.
  run('page=0;render()');
  assert.match(elements.main.innerHTML, /Hôm nay chưa có câu cần ôn/);
  run('quick()');
  assert([0, 1].includes(run('queue[0]')));
  run('start(next);ask();check(phrase(queue[0]));render()');
  assert.match(elements.main.innerHTML, /Bài 02 · Đang học/);
  run('state.cards[0].date=day(-1);quick()');
  assert.equal(run('queue[0]'), 0);
  assert.equal(run('check(phrase(0));state.cards[0].level'), 1);
  for (let goal = 0; goal < 3; goal++) {
    run('state.goal=' + goal + ';state.hard=1;render()');
    for (let i = 0; i < 14 && run('next!=null'); i++)
      run('start(next);ask();check(phrase(queue[0]))');
    assert.equal(run('next'), undefined);
  }
  assert.equal(run('Object.keys(state.cards).length'), 28);
  for (let k = 0; k < 28; k++) {
    run(
      'studio(' +
        k +
        ');puzzle(' +
        k +
        ');chosen=order.slice().sort((a,b)=>a-b);drawWords(' +
        k +
        ')'
    );
  }
  assert.equal(run('Object.keys(state.studio).length'), 28);
  run("page=4;render();launch(0);grade('bad');grade('rebook')");
  assert.equal(run('round.score'), 0);
  run = await load();
  assert.equal(run('mistakes().length'), 1);
  for (const mode of ['retry', 0, 1, 2, 3, 'dict', 'repair', 'exam']) {
    run('launch(' + JSON.stringify(mode) + ')');
    const size = run('round.keys.length');
    if (mode === 'exam') {
      assert.equal(size, 9);
      assert(
        run(
          "round.keys.slice(6).every(id=>!round.keys.includes('m'+Math.floor((Number(id.slice(1))-56)/2)))"
        )
      );
    }
    for (let i = 0; i < size; i++)
      run(
        "grade(bank[round.keys[round.pos]].answer.split('|')[0]);challengeStep()"
      );
    assert.equal(run('round.score'), size);
  }
  assert.equal(run('mistakes().length'), 0);
  assert.equal(run('Object.keys(bank).length'), 48);
  assert.equal(run('state.best.exam'), '9/9');
  assert.equal(
    run("highlight('I am ready','I ready')"),
    'I <mark>am</mark> ready'
  );
  assert.equal(run('progress.decode(progress.encode(state)).best.exam'), '9/9');
  console.log('Passed');
})();
