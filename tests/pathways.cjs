const assert = require('node:assert/strict');
const open = require('./open-day.cjs');

(async () => {
  const storage = {};
  let app = await open(storage, 1, 'preview.html');
  const run = (code) => app.run(code);
  const html = () => app.nodes.dialog.innerHTML;
  const order = (a, b) =>
    run(
      `pathways.gradeOrder({elements:{drink:{value:${JSON.stringify(a)}},change:{value:${JSON.stringify(b)}}}})`
    );
  assert.match(app.nodes.main.innerHTML, /Gọi một ly/);
  for (let i = 0; i < 5; i++) run('pathways.go(' + i + ')');
  assert.equal(run('stages.length'), 10);
  for (let i = 0; i < 10; i++) {
    run('pathways.stage(' + i + ')');
    assert(!html().includes('CEFR'));
    run("pathways.finish('self')");
  }
  run('pathways.go(0);pathways.order()');
  assert.match(html(), /MỐC ĐẦU/);
  order('Tea, please.', 'Actually, can I have coffee instead?');
  assert.equal(run('state.pathways.events.at(-1).result'), 'pass');
  assert(!run("pathways.drinkMatch('No coffee please','coffee',false)"));
  assert(!run("pathways.drinkMatch('Tea instead','coffee',true)"));
  assert(run("pathways.drinkMatch('Could I switch to tea?', 'tea',true)"));
  run('state.goal=1; pathways.order()');
  assert.match(html(), /LUYỆN TẬP/);
  order('Coffee', 'Tea instead');
  run('pathways.story(0,0);pathways.resolve(true,0);pathways.bookmark(0,{})');
  for (let i = 0; i < 8; i++) {
    run('pathways.room(' + i + ')');
    if (i === 0) {
      run('pathways.answer(true,1)');
      assert.match(app.nodes['#audio'].textContent, /Nghe câu/);
      run('pathways.listen()');
      await new Promise((resolve) => setImmediate(resolve));
    }
    if ([1, 4].includes(i)) run("pathways.finish('self')");
    else run('pathways.answer(true,1)');
  }
  assert.equal(
    run(
      'new Set(state.pathways.events.filter(e=>e.kind==="room").map(e=>e.skill)).size'
    ),
    8
  );
  assert.equal(
    run('progress.decode(progress.encode(state)).pathways.saved[0]'),
    0
  );
  assert(!storage.daylish2);
  app = await open(storage, 2, 'preview.html');
  assert.match(app.nodes.main.innerHTML, /ĐẾN HẠN ÔN/);
  run('pathways.go(3);pathways.visit();pathways.visit()');
  assert.equal(run('state.pathways.visits.length'), 1);
  assert(!app.nodes.main.innerHTML.includes('Nhớ sau'));
  app = await open(storage, 7, 'preview.html');
  run('pathways.order()');
  assert.match(html(), /ĐỐI CHIẾU/);
  order('Tea', 'Water instead');
  run('pathways.order()');
  assert.match(html(), /VẬN DỤNG/);
  order('', 'Make that water, please');
  const summary = run('pathways.report(state.pathways.events,day(-6),day())');
  assert.equal(summary.profiles, 1);
  assert.equal(summary.counts[3].newGoals, 2);
  assert.equal(summary.counts[4].pass, 0);
  assert.equal(summary.counts[4].self, 1);
  run("pathways.set('skill',2)");
  assert.match(run('pathways.recommend(state.pathways)'), /cần 5/);
  for (let i = 0; i < 10; i++) run('pathways.room(2);pathways.answer(true,1)');
  assert.match(run('pathways.recommend(state.pathways)'), /vượt chặng/);
  app = await open(storage, 31, 'preview.html');
  run('pathways.go(3)');
  assert.match(app.nodes.main.innerHTML, /Vận dụng sau 30/);
  run(
    "pathways.probe(0,false);pathways.resolve(true,0);pathways.probe(0,true);pathways.finish('self')"
  );
  assert.equal(run('state.pathways.events.at(-1).kind'), 'transfer');
  assert.equal(run('pathways.report([],day(),day()).profiles'), 0);
  const slow = run('JSON.parse(JSON.stringify(state.pathways))');
  slow.events.filter((e) => e.kind === 'room').forEach((e) => (e.seconds = 45));
  assert.match(run('pathways.recommend')(slow), /thời gian/);
  slow.events.filter((e) => e.kind === 'room').forEach((e) => (e.help = true));
  assert.match(run('pathways.recommend')(slow), /Chia nhỏ/);
  run('pathways.room(6);pathways.answer(false,1)');
  const missed = run('state.pathways.events.at(-1).id');
  app = await open(storage, 32, 'preview.html');
  run('pathways.room(6);pathways.answer(true,1)');
  assert.equal(run('state.pathways.events.at(-1).id'), missed);
  assert(run('state.pathways.events.at(-1).help'));
  assert.throws(() => run('state.pathways.saved=[999];progress.encode(state)'));
  app = await open(storage);
  assert.equal(run('state.pathways'), undefined);
  assert(!app.nodes.main.innerHTML.includes('Gọi một ly'));
  console.log('Preview pathways passed');
})();
