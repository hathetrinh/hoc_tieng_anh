const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const db = require('./memory-database.cjs')();
const html = fs
  .readFileSync('index.html', 'utf8')
  .replace(
    /<script src="([^"]+)"><\/script>/g,
    (_, path) => '<script>' + fs.readFileSync(path, 'utf8') + '</script>'
  );
const errors = [];
const settle = () => new Promise((resolve) => setImmediate(resolve));
async function open() {
  const console = new VirtualConsole();
  console.on('jsdomError', (e) => {
    if (!e.message.includes('Not implemented: navigation'))
      errors.push(e.message);
  });
  const { window: w } = new JSDOM(html, {
    url: 'https://example.org/daylish/',
    runScripts: 'dangerously',
    virtualConsole: console,
    beforeParse(window) {
      window.indexedDB = db;
      window.fetch = async () => ({ ok: false });
      window.HTMLElement.prototype.showModal = function () {
        this.open = true;
      };
      window.HTMLElement.prototype.close = function () {
        this.open = false;
      };
      window.HTMLMediaElement.prototype.pause = () => {};
    }
  });
  await settle();
  return w;
}
(async () => {
  let w = await open();
  const find = (s) => w.document.querySelector(s);
  const button = (scope, title) => {
    const b = [...w.document.querySelectorAll(scope + ' button')].find(
      (b) => b.textContent.trim() === title
    );
    assert(b, title + ' ' + errors);
    return b;
  };
  w.practice(0);
  const correct = button('dialog', 'Good morning!');
  correct.click();
  correct.click();
  w.launch(0);
  const skip = button('dialog', 'Bỏ qua');
  skip.click();
  skip.click();
  w.meet(0, true);
  for (let n = 0; n < 21; n++) {
    w.practice(1);
    button('dialog', 'My name is Anna.').click();
  }
  await settle();
  w.close();
  w = await open();
  button('nav', 'Tiến độ').click();
  find('main details summary').click();
  const history = () => find('#history-list').textContent;
  const count = () => w.document.querySelectorAll('#history-list li').length;
  assert.equal(count(), 20);
  assert.match(history(), /1–20 trong 24/);
  button('#history-list', 'Cũ hơn →').click();
  assert.equal(count(), 4);
  assert.match(history(), /Chưa chấm/);
  assert.match(history(), /Bỏ qua/);
  button('#history-list', '← Mới hơn').click();
  assert.equal(count(), 20);
  for (const [result, expected] of [
    ['skipped', 'Bỏ qua'],
    ['ungraded', 'Chưa chấm'],
    ['correct', 'Đúng']
  ]) {
    const select = find('#history-filter');
    select.value = result;
    select.dispatchEvent(new w.Event('change'));
    assert.equal(count(), 1);
    assert(history().includes(expected));
  }
  w.confirm = () => false;
  button('main', 'Xóa toàn bộ tiến độ').click();
  await settle();
  assert.equal(JSON.parse(db.record.snapshot).attempts.length, 24);
  w.confirm = () => true;
  button('main', 'Xóa toàn bộ tiến độ').click();
  await settle();
  w.close();
  w = await open();
  button('nav', 'Tiến độ').click();
  assert.equal(count(), 0);
  assert.match(history(), /Chưa có lượt/);
  assert.deepEqual(errors, []);
  w.close();
  console.log(
    'History DOM reload, filters, pagination, duplicate and deletion checks passed'
  );
})();
