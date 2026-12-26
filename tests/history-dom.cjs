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
      Object.defineProperty(window, 'crypto', {
        value: require('node:crypto').webcrypto
      });
      window.fetch = async () => ({ ok: false });
      window.HTMLElement.prototype.showModal = function () {
        this.open = true;
      };
      window.HTMLElement.prototype.close = function () {
        this.open = false;
        this.onclose?.();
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
  button('nav', 'Hôm nay').click();
  button('main', 'Bắt đầu →').click();
  button('dialog', 'Tự thử · Đọc và viết').click();
  find('dialog textarea').value = 'private-draft';
  find('dialog input').value = 'private-name';
  w.confirm = () => false;
  button('dialog', 'Tạm dừng').click();
  assert.equal(find('dialog textarea').value, 'private-draft');
  button('dialog', '×').click();
  assert(find('dialog').open);
  w.confirm = () => true;
  button('dialog', 'Tạm dừng').click();
  assert(!find('dialog textarea'));
  await settle();
  assert(!db.record.snapshot.includes('private-'));
  w.close();
  w = await open();
  assert.match(find('.resume-notice').textContent, /Viết lời đáp/);
  const duration = find('.duration select');
  duration.value = '1';
  duration.dispatchEvent(new w.Event('change'));
  button('main', 'Tiếp tục →').click();
  assert.equal(find('dialog textarea').value, '');
  assert.equal(find('dialog input').value, 'Linh');
  button('dialog', 'Tạm dừng').click();
  await settle();
  const checkpoint = JSON.parse(db.record.snapshot);
  assert.equal(checkpoint.data.today.minutes, 1);
  assert.equal(checkpoint.data.today.stage, 'write');
  assert.equal(checkpoint.attempts.length, 0);
  button('nav', 'Tiến độ').click();
  // Create three entries on the same day and switch both sides of the comparison.
  button('main', 'Mở Time Machine').click();
  await settle();
  for (const reply of ['Linh.', 'I am Linh.', 'Linh. And you?']) {
    button('dialog', 'Tạo lượt ngày 1').click();
    find('#memory-response').value = reply;
    button('dialog', 'Lưu bài viết').click();
    await settle();
  }
  assert.equal(db.memories.size, 3);
  assert(!db.record.snapshot.includes('Linh.'));
  w.close();
  w = await open();
  button('nav', 'Tiến độ').click();
  button('main', 'Mở Time Machine').click();
  await settle();
  const select = async (side, i) => {
    const input = find('#memory-' + side);
    input.selectedIndex = i;
    input.dispatchEvent(new w.Event('change'));
    await settle();
  };
  assert.equal(find('#memory-before').options.length, 2);
  assert.equal(find('#entry-1').textContent, 'Linh. And you?');
  await select('before', 1);
  assert.equal(find('#entry-0').textContent, 'I am Linh.');
  assert.match(find('#memory-status').textContent, /luyện lại/);
  await select('after', 0);
  assert(find('#memory-before').disabled);
  assert.equal(find('#entry-0').textContent, 'Linh.');
  assert(!find('#entry-1'));
  await select('after', 2);
  await select('before', 1);
  w.confirm = () => true;
  button('dialog', 'Xóa bài này').click();
  await settle();
  assert.equal(find('#entry-0').textContent, 'Linh.');
  assert.equal(find('#entry-1').textContent, 'Linh. And you?');
  assert.equal(db.memories.size, 2);
  assert.deepEqual(errors, []);
  w.close();
  console.log('History and Time Machine DOM checks passed');
})();
