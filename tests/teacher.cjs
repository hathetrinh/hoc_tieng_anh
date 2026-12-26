const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

let now = new Date(2026, 11, 26, 10).getTime();
class Clock extends Date {
  constructor(...args) {
    super(...(args.length ? args : [now]));
  }
  static now() {
    return now;
  }
}

async function open(storage) {
  const nodes = {};
  const context = vm.createContext({
    Date: Clock,
    document: {
      querySelector: (k) => (nodes[k] ??= { showModal() {}, close() {} })
    },
    localStorage: {
      getItem: (k) => storage[k],
      setItem: (k, v) => (storage[k] = v)
    }
  });
  const run = (code) => vm.runInContext(code, context);
  for (const [, file] of fs
    .readFileSync('index.html', 'utf8')
    .matchAll(/script src="([^"]+)"/g))
    await run(fs.readFileSync(file, 'utf8'));
  return run;
}

(async () => {
  const storage = {};
  let run = await open(storage);
  const nextDay = () => (now += 86400000);
  const answer = (text) =>
    run(
      `scoreMeet({elements:{alias:{value:'Linh'},answer:{value:${JSON.stringify(text)}}},querySelector:()=>({})})`
    );
  run('writeMeet(0)');
  answer("I'm from Hanoi.");
  assert.equal(run('state.attempts[0].issue'), 'origin');
  assert.equal(run('reviewItems().length'), 0);
  assert(!storage.daylish2.includes('Hanoi'));
  nextDay();
  run = await open(storage);
  assert.match(run('main.innerHTML'), /quê quán/);
  run('reviewAction(reviewItems()[0].item)');
  answer('My name Linh. And you?');
  assert.equal(run('state.attempts.at(-1).issue'), 'verb');
  assert.equal(run('state.attempts.at(-1).result'), 'correct');
  nextDay();
  run = await open(storage);
  assert.match(run('teacherPanel()'), /thiếu động từ/);
  run('writeMeet(0)');
  answer("I'm Linh. And you?");
  assert.equal(run('reviewItems().length'), 0);

  run("state.hard=1;practice(2);check('I am from Vietnam')");
  assert.match(
    run("document.querySelector('#feedback').textContent"),
    /quê quán/
  );
  run("check('My name Anna')");
  assert.match(run("document.querySelector('#feedback').textContent"), /Thêm/);
  run('hint();retryHidden()');
  assert.match(
    run("document.querySelector('#feedback').textContent"),
    /Mẫu đã ẩn/
  );
  run = await open(storage);
  run('practice(2);check(phrase(2));state.goal=2;save()');
  assert.equal(run('state.attempts.at(-1).support'), 'hint');
  nextDay();
  run = await open(storage);
  assert.match(run('main.innerHTML'), /lộ trình vẫn giữ/);
  const original = run('JSON.stringify(state.cards)');
  run("postpone('introduce.name')");
  run = await open(storage);
  assert.equal(run('due().length'), 0);
  assert.match(run('teacherPanel()'), /Đã hoãn/);
  assert.equal(run('JSON.stringify(state.cards)'), original);
  run("undoPostpone('introduce.name')");
  assert.equal(run('due()[0]'), 2);
  run("postpone('introduce.name')");
  nextDay();
  run = await open(storage);
  assert.equal(run('due()[0]'), 2);
  assert.equal(run('JSON.stringify(state.cards)'), original);

  const overnight = {};
  run = await open(overnight);
  run('meet(0,true)');
  now += 15 * 3600000;
  run = await open(overnight);
  assert.equal(run('reviewItems()[0].issue'), 'model');
  run('reviewAction(reviewItems()[0].item)');
  answer("I'm Linh. And you?");
  assert.equal(run('state.attempts.at(-1).support'), 'none');
  assert.equal(run('reviewItems().length'), 0);
  assert(
    !run('evidence(state.attempts.at(-1),state.attempts)').includes('24 giờ')
  );

  const fresh = {};
  run = await open(fresh);
  run('start(0);ask();check(phrase(0));study();ask();check(phrase(1))');
  assert.equal(run('state.hard'), 0);
  const cards = run('JSON.stringify(state.cards)');
  now += 7 * 86400000;
  run = await open(fresh);
  assert.match(run('teacherPanel()'), /2 câu quen/);
  run('startWarmup();check(phrase(queue[index]));check(phrase(queue[index]))');
  assert.equal(run('state.hard'), 0);
  assert.equal(run('JSON.stringify(state.cards)'), cards);
  assert.equal(run('returnCards().length'), 0);
  assert.equal(run('state.attempts.at(-1).warmup'), true);
  assert.equal(run('due().length'), 2);
  run('for(let i=2;i<9;i++)state.cards[i]={level:2,date:day(1)};save()');
  now += 7 * 86400000;
  run = await open(fresh);
  assert.equal(run('returnCards().length'), 5);
  assert.equal(
    run('document.querySelector("#storage-error").textContent'),
    undefined
  );
  console.log('T05 review and return tests passed');
})();
