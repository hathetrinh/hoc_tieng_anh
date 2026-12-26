const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const read = (path) => fs.readFileSync(path, 'utf8');
const forms = JSON.parse(read('assets/assessment/meet.json'));
let html;
const ctx = vm.createContext({
  expose() {
    return true;
  },
  logAttempt() {},
  save() {},
  modal: (_, body) => {
    html = body;
  },
  button: (label, action) => label + action
});
const run = (code) => vm.runInContext(code, ctx);
run(read('src/lesson-data.js'));
run(read('src/meet.js'));
const lesson = JSON.parse(run('JSON.stringify(meetLesson)'));
assert.equal(forms.goal, lesson.goal);
assert.equal(forms.version, lesson.version);
const all = [...lesson.practice, ...forms.forms];
assert.equal(new Set(all.map((row) => row.id)).size, all.length);
assert.equal(new Set(all.map((row) => row.cue)).size, all.length);
for (const row of all) {
  assert.deepEqual(
    row.required,
    row.named ? ['introduce'] : ['introduce', 'ask']
  );
  for (const key of row.required) {
    assert(forms.rubric[key].accept.length);
    assert(forms.rubric[key].errors.every((error) => error.feedback));
  }
}
const [before, after, jo] = forms.forms;
assert.deepEqual([before.day, after.day, jo.day], [1, 7, 7]);
assert.equal(jo.kind, 'transfer');
assert.equal(jo.named, true);
for (const row of forms.forms) {
  assert(!run('JSON.stringify(course)').includes(row.cue));
  assert(
    fs.statSync('assets/assessment/meet-' + row.id + '-cue.mp3').size > 1000
  );
}
lesson.practice.forEach((turn, i) => {
  run('meet(' + i + ')');
  assert(!html.includes(turn.sample) && !html.includes(turn.cue));
  run('meet(' + i + ',true)');
  assert(html.includes(turn.sample) && html.includes(turn.followUp));
  assert.equal(turn.sample.includes('?'), !turn.named);
  for (const field of ['cue', 'sample', 'followUp']) {
    assert(
      fs.statSync('audio/meet-' + turn.id + '-' + field + '.mp3').size > 1000
    );
  }
});
console.log('T01 passed');
