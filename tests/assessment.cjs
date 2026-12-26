const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = (path) => fs.readFileSync(path, 'utf8');
const data = JSON.parse(read('assets/assessment/meet.json'));
const stored = {};
async function boot() {
  const elements = {};
  const ctx = vm.createContext({
    localStorage: {
      getItem: (k) => stored[k],
      setItem: (k, v) => (stored[k] = v)
    },
    document: {
      querySelector: (key) => (elements[key] ??= { showModal() {}, close() {} })
    }
  });
  const run = (code) => vm.runInContext(code, ctx);
  for (const [, path] of read('index.html').matchAll(/script src="([^"]+)"/g))
    await run(read(path));
  return run;
}

(async () => {
  let run = await boot();
  const assess = run('assessIntroduction');
  const [first, later, jo] = data.forms;
  for (const intro of data.rubric.introduce.accept) {
    const statement = intro.replace('{name}', 'Hà My');
    assert.equal(assess(jo, 'Hà My', statement).result, 'correct');
    assert.equal(assess(first, 'Hà My', statement).parts.ask, 'incorrect');
    for (const ask of data.rubric.ask.accept)
      assert.equal(
        assess(later, 'Hà My', statement + ' ' + ask).result,
        'correct'
      );
  }
  for (const turn of [jo, run('meetLesson.practice[1]'), run('meetLesson.transfer')]) {
    const who = turn.speaker;
    for (const reply of [
      `Hi ${who}, I’m Linh!`,
      `Good morning, ${who}. You can call me Linh.`,
      `My name is Linh. Nice to meet you, ${who}!`
    ]) {
      const grade = assess(turn, 'Linh', reply);
      assert.equal(grade.result, 'correct', reply);
      assert(!('ask' in grade.parts));
    }
    assert.notEqual(assess(turn, who, 'Hi ' + who).result, 'correct');
    assert.notEqual(assess(turn, 'Linh', "I'm Linh. Nice to meet you, Tom.").result, 'correct');
  }
  assert.equal(assess(first, 'Linh', "Good morning! I'm Linh.").parts.ask, 'incorrect');
  assert.equal(assess(first, 'Linh', ''), null);
  assert.equal(assess(first, 'Linh', 'I’m Linh! And you?').result, 'correct');
  assert.equal(assess(jo, 'Linh', 'My name Linh.').result, 'correct');
  assert.equal(assess(first, 'Linh', "I'm from Hanoi.").result, 'incorrect');
  assert.equal(
    assess(first, 'Linh', "I'm Linh. Where are you from?").parts.ask,
    'incorrect'
  );
  assert.equal(
    assess(jo, 'Linh', 'My friends call me Linh.').result,
    'ungraded'
  );
  run('studio(2)');
  run = await boot();
  assert.equal(run("isNewItem('meet.exchange-names.welcome')"), false);
  run('meet(0); meet(0,true)');
  run = await boot();
  const submit = (answer) =>
    run(
      `scoreMeet({elements:{alias:{value:'Kim Anh'},answer:{value:${JSON.stringify(answer)}}},querySelector:()=>({})})`
    );
  run('writeMeet(0)');
  submit("I'm Kim Anh.");
  assert.equal(run('state.attempts.at(-1).parts.ask'), 'incorrect');
  submit("I'm Kim Anh. And you?");
  assert.equal(run('state.attempts.at(-1).support'), 'sample');
  assert(!stored.daylish2.includes('Kim Anh'));
  run = await boot();
  assert.equal(run('state.attempts.at(-1).parts.ask'), 'correct');
  run('writeMeet(2)');
  submit('You can call me Kim Anh.');
  assert.equal(
    run('evidence(state.attempts.at(-1),state.attempts)'),
    'Vận dụng khi viết'
  );
  run('writeMeet(2)');
  assert.equal(run('writing.fresh'), false);
  run('writeMeet(1)');
  submit('Friends usually call me Kim Anh.');
  assert.equal(run('state.attempts.at(-1).result'), 'ungraded');
  submit('My name is Kim Anh.');
  assert.equal(run('state.attempts.at(-1).support'), 'sample');
  assert.equal(
    run('evidence(state.attempts.at(-1),state.attempts)'),
    'Viết có hỗ trợ'
  );
  run('launch(0)');
  assert.equal(run('round.fresh'), true);
  run = await boot();
  assert.equal(run("isNewItem('challenge.d56')"), false);
  run("Object.keys(bank).forEach(k => expose('challenge.'+k));launch('exam')");
  assert.equal(run('round.fresh'), false);
  assert(run('box.innerHTML').includes('LUYỆN LẠI'));
  run('practice(4);check(phrase(4))');
  assert.equal(
    run('evidence(state.attempts.at(-1),state.attempts)'),
    'Nhận ra đáp án'
  );
  run(
    'state.hard=1;practice(10);check(phrase(10));state.attempts.at(-1).at-=86400001;practice(10);check(phrase(10))'
  );
  assert.match(run('evidence(state.attempts.at(-1),state.attempts)'), /24 giờ/);
  assert.equal(
    run('document.querySelector("#storage-error").textContent'),
    undefined
  );
  console.log('T03 assessment and exposure tests passed');
})();
