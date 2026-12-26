const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const read = (file) => fs.readFileSync(file, 'utf8');
const forms = JSON.parse(read('assets/assessment/meet.json')).forms;
const store = {};
async function open() {
  const nodes = {};
  const ctx = vm.createContext({
    localStorage: {
      getItem: (k) => store[k],
      setItem: (k, v) => (store[k] = v)
    },
    document: {
      querySelector: (k) =>
        (nodes[k] ??= { showModal() {}, close() {}, pause() {} })
    },
    Audio: class {
      constructor(path) {
        this.path = path;
      }
      play() {
        assert(fs.statSync('dist/daylish/' + this.path).size > 1000);
        return Promise.resolve();
      }
      pause() {}
    }
  });
  const run = (code) => vm.runInContext(code, ctx);
  for (const [, path] of read('dist/daylish/index.html').matchAll(
    /script src="([^"]+)"/g
  ))
    await run(read('dist/daylish/' + path));
  return run;
}
(async () => {
  let run = await open();
  const submit = (text) =>
    run(
      `scoreMeet({elements:{alias:{value:'Bea'},answer:{value:${JSON.stringify(text)}}},querySelector:()=>({})})`
    );
  assert(!fs.existsSync('dist/daylish/assets/assessment'));
  for (const [key, correct] of [
    ['key', 'Ruby'],
    ['lunch', 'Max']
  ]) {
    const id = JSON.stringify(key);
    const story = run('adventures[' + id + ']');
    const step = () => run('state.stories[' + id + '].stage');
    assert.equal(story.answer, correct);
    assert.equal(story.options.filter((n) => n === correct).length, 1);
    assert.equal(story.clues.length, 3);
    for (const form of forms) assert(!JSON.stringify(story).includes(form.cue));
    for (let i = 0; i < 5; i++)
      assert(
        fs.statSync('dist/daylish/audio/story-' + key + '-' + i + '.mp3').size >
          1000
      );
    run(`openStory(${id})`);
    submit("I'm Bea.");
    assert.equal(step(), 0);
    assert.equal(run('state.attempts.at(-1).parts.ask'), 'incorrect');
    submit("I'm Bea. And you?");
    assert.equal(step(), 1);
    const attempts = run('state.attempts.length');
    run = await open();
    run(`openStory(${id});nextMessage(${id})`);
    assert.equal(step(), 1);
    run(`playStory(${id},1)`);
    await new Promise((resolve) => setImmediate(resolve));
    assert(run(`state.seen['story.${key}.1']`));
    run(`nextMessage(${id})`);
    for (const n of [2, 3]) {
      run = await open();
      assert.equal(step(), n);
      run(
        `openStory(${id});storyTranscript(${id},${n},{open:true});nextMessage(${id})`
      );
      assert(run(`state.seen['story.${key}.${n}']`));
    }
    assert.equal(step(), 4);
    run(`choosePerson(${id},0)`);
    assert.equal(step(), 4);
    assert(run("document.querySelector('#story-tip').textContent"));
    run(`choosePerson(${id},${story.options.indexOf(correct)})`);
    run = await open();
    assert.equal(step(), 5);
    run(`openStory(${id})`);
    for (const text of [...story.clues, story.model])
      assert(!run('box.innerHTML').includes(text));
    run(
      `document.querySelector('#story-notes').value='private-draft';finishStory(${id})`
    );
    assert(
      run("document.querySelector('#story-draft').textContent").includes(
        'private-draft'
      )
    );
    assert(!store.daylish2.includes('private-draft'));
    assert(!store.daylish2.includes('Bea'));
    run = await open();
    assert.equal(step(), 6);
    assert.equal(run('state.attempts.length'), attempts);
    assert.equal(run('state.attempts.some(a=>a.response!=="write")'), false);
    assert.equal(run(`state.stories[${id}].misses`), 1);
    run(`reviewAction('meet.exchange-names.${key}')`);
    submit('Bea. And you?');
    assert.equal(step(), 6);
  }
  assert.equal(run('state.stories.key.stage'), 6);
  const backup = JSON.parse(store.daylish2);
  backup.data.stories.key.stage = 20;
  assert.throws(() =>
    run('progress.decode(' + JSON.stringify(JSON.stringify(backup)) + ')')
  );
  run("replayStory('key')");
  assert.equal(run('writing.fresh'), false);
  assert.equal(run('state.stories.lunch.stage'), 6);
  console.log('T06 passed');
})();
