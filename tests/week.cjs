const assert = require('node:assert/strict');
const open = require('./open-day.cjs');
const { forms } = require('../assets/assessment/meet.json');

(async () => {
  const storage = {};
  let app = await open(storage);
  const grade = (index, text) =>
    app.run(
      `assessIntroduction(${JSON.stringify(forms[index])}, 'Mai Anh', ${JSON.stringify(text)})`
    );
  assert.equal(grade(0, 'Mai Anh.').parts.ask, 'incorrect');
  app.run('startToday();todayWrite()');
  app.answer('Mai Anh.');
  app = await open(storage, 2);
  assert(app.run('reviewItems().length'));
  app.run("startToday();hearMeet('welcome');todayWrite()");
  app.answer('Mai Anh. And you?');
  assert.equal(app.run('state.today.step'), 1);
  for (let day = 3; day <= 6; day++) {
    app = await open(storage, day);
    app.run("openStory('key')");
    if (day === 3) app.answer('Mai Anh. And you?');
    const stage = day - 2;
    assert.equal(app.run('state.stories.key.stage'), stage);
    if (stage < 4) {
      app.run(`storyTranscript('key',${stage},{open:true});nextMessage('key')`);
    } else {
      app.run("choosePerson('key',adventures.key.options.indexOf('Ruby'));finishStory('key')");
    }
  }
  app = await open(storage, 7);
  assert.equal(app.run('state.stories.key.stage'), 6);
  assert.equal(app.run('state.today.step'), 1);
  assert.equal(app.run('state.attempts[0].result'), 'incorrect');
  assert.equal(grade(1, 'Mai Anh.').result, 'incorrect');
  assert.equal(grade(1, 'Mai Anh. And you?').result, 'correct');
  assert.equal(grade(2, 'Mai Anh.').result, 'correct');
  assert(!storage.daylish2.includes('Mai Anh'));
  console.log('T08 simulated week passed');
})();
