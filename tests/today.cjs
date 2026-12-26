const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

async function open(storage) {
  const nodes = {};
  const ctx = vm.createContext({
    document: {
      querySelector: (k) =>
        (nodes[k] ??= { showModal() {}, close() {}, pause() {} })
    },
    localStorage: {
      getItem: (k) => storage[k],
      setItem: (k, v) => (storage[k] = v)
    },
    window: { MediaRecorder: true },
    navigator: {
      mediaDevices: {
        getUserMedia: async () => {
          throw Error('Denied');
        }
      }
    },
    Audio: class {
      constructor(path) {
        this.path = path;
      }
      play() {
        return Promise.resolve();
      }
      pause() {}
    }
  });
  const run = (code) => vm.runInContext(code, ctx);
  for (const [, path] of fs
    .readFileSync('index.html', 'utf8')
    .matchAll(/script src="([^"]+)"/g))
    await run(fs.readFileSync(path, 'utf8'));
  const answer = (text) =>
    run(
      `scoreMeet({elements:{alias:{value:'Mai Anh'},answer:{value:${JSON.stringify(text)}}},querySelector:()=>({})})`
    );
  return { run, answer, nodes };
}

(async () => {
  const storage = {};
  let app = await open(storage);
  assert.match(app.nodes.main.innerHTML, /Làm quen bằng tiếng Anh/);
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
  console.log('T04 today tests passed');
})();
