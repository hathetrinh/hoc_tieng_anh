const assert = require('node:assert/strict');
const open = require('./open-day.cjs');

(async () => {
  const storage = {};
  let app = await open(storage);
  assert.match(app.nodes.main.innerHTML, /Làm quen bằng tiếng Anh/);
  // A first visit names what comes next and offers no review of unseen lessons.
  assert.match(app.nodes.main.innerHTML, /KHỞI ĐỘNG · LƯỢT 1 \/ 2/);
  assert.match(app.nodes.main.innerHTML, /Bài 01 · Chào/);
  assert(!/Đang học|route-map|Ôn nhanh/.test(app.nodes.main.innerHTML));
  // Home offers one next step, and it is never the lesson already in the hero.
  const tiles = () => app.nodes.main.innerHTML.match(/story-tile/g)?.length ?? 0;
  assert.equal(tiles(), 1);
  assert.match(app.nodes.main.innerHTML, /weekly fresh/);
  assert.match(app.nodes.nav.innerHTML, /aria-current="page"[^>]*>Hôm nay/);
  app.run("state.today={...todayPlan(),selected:'course'};render()");
  assert.equal(tiles(), 1);
  assert.match(app.nodes.main.innerHTML, /openStory\('key'\)/);
  app.run("state.stories={lunch:{stage:2,misses:0}};render()");
  assert.equal(tiles(), 1);
  assert.match(app.nodes.main.innerHTML, /openStory\('lunch'\)/);
  app.run('state.stories={key:{stage:6,misses:0},lunch:{stage:6,misses:0}};render()');
  assert.equal(tiles(), 0);
  assert.match(app.nodes.main.innerHTML, /Xem lộ trình/);
  app.run('delete state.stories;delete state.today;page=1;render()');
  assert.match(app.nodes.main.innerHTML, /Bài 01 · Tiếp theo/);
  assert.equal(tiles(), 2);
  app.run('page=2;render()');
  assert.match(app.nodes.main.innerHTML, /Chưa có câu nào để ôn/);
  assert.match(app.nodes.main.innerHTML, /start\(next\)/);
  app.run('page=0;render()');
  app.run('startToday()');
  assert(!app.nodes.dialog.innerHTML.includes("I'm Linh."));
  app.run('todaySpeak()');
  await app.run('record({})');
  assert.match(app.nodes['#audio'].textContent, /Không mở được mic/);
  app.run("hearMeet('welcome');todayWrite()");
  app.answer("I'm Mai Anh.");
  assert.equal(app.run('state.today.first'), 'independent');
  assert.equal(app.run('state.attempts[0].result'), 'incorrect');
  assert(!storage.daylish2.includes('Mai Anh'));
  app = await open(storage);
  assert.match(app.nodes.main.innerHTML, /Tiếp tục/);
  app.run("changePlan({minutes:1});changePlan({selected:'course'})");
  assert.match(app.nodes.main.innerHTML, /Bắt đầu học/);
  app.run("changePlan({selected:'meet'});startToday()");
  assert.match(app.nodes.dialog.innerHTML, /Viết lời đáp/);
  app.answer('Mai Anh. And you?');
  assert.equal(app.run('state.today.step'), 1);
  assert.match(app.nodes['#meet-result'].innerHTML, /Hoàn tất/);
  assert(!app.nodes['#meet-result'].innerHTML.includes('Gặp người tiếp theo'));
  app = await open(storage);
  assert(!app.nodes.main.innerHTML.includes('weekly fresh'));
  app.run('startToday();todayWrite()');
  assert.match(app.nodes.dialog.innerHTML, /Kim/);
  app.answer("I'm Mai Anh.");
  assert.equal(app.run('state.today.step'), 2);
  assert.equal(app.run('state.today.first'), 'independent');
  assert.equal(app.run('state.dates.length'), 1);
  assert.match(app.nodes.main.innerHTML, /Luyện lại/);
  app.run('startToday()');
  assert.equal(app.run('state.today.step'), 0);
  assert.equal(app.run('state.today.first'), 'independent');

  const assisted = {};
  app = await open(assisted);
  app.run('startToday();todaySample(true)');
  assert.equal(app.run('player.path'), 'audio/meet-welcome-sample.mp3');
  app = await open(assisted);
  app.run('startToday()');
  assert.equal(app.run('state.attempts.length'), 1);
  app.run('todayWrite()');
  app.answer("I'm Mai Anh. And you?");
  assert.equal(app.run('state.today.first'), 'assisted');
  assert.equal(app.run('state.attempts.at(-1).support'), 'sample');
  assert.match(app.nodes['#meet-result'].innerHTML, /Gặp người tiếp theo/);
  const data = JSON.parse(assisted.daylish2);
  data.data.today.stage = 'invalid';
  assert.throws(() =>
    app.run('progress.decode(' + JSON.stringify(JSON.stringify(data)) + ')')
  );

  app = await open({});
  app.run(
    'startToday();todaySpeak();todaySample(false,true);finishTodayTurn()'
  );
  assert.equal(app.run('state.today.first'), 'spoken');
  assert.equal(app.run('state.attempts[0].result'), 'ungraded');
  assert.equal(app.run('state.today.step'), 1);
  for (const [step, label] of [
    ['todaySpeak()', 'Nghe và tự đáp'],
    ['todaySample()', 'Đối chiếu với mẫu']
  ]) {
    const local = {};
    app = await open(local);
    app.run('startToday();' + step);
    const attempts = app.run('state.attempts.length');
    app = await open(local, 2);
    assert(app.nodes.main.innerHTML.includes(label));
    app.run('changePlan({minutes:1});startToday()');
    assert(app.nodes.dialog.innerHTML.includes(label));
    assert.equal(app.run('state.attempts.length'), attempts);
    assert.equal(app.run('state.today.step'), 0);
  }
  console.log('T04 today tests passed');
})();
