// Exercise real HTML event handlers while leaving microphone and layout to Chrome.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require('jsdom');
const errors = [];
function load(file) {
  const html = fs
    .readFileSync(file, 'utf8')
    .replace(
      /<script src="([^"]+)"><\/script>/g,
      (_, path) => '<script>' + fs.readFileSync(path, 'utf8') + '</script>'
    );
  return new JSDOM(html, {
    url: 'https://example.org/' + file,
    runScripts: 'dangerously',
    beforeParse(window) {
      window.addEventListener('error', (e) => errors.push(e.message));
      window.HTMLElement.prototype.showModal = function () {
        this.open = true;
      };
      window.HTMLElement.prototype.close = function () {
        this.open = false;
      };
      window.HTMLMediaElement.prototype.pause = () => {};
      window.fetch = async () => ({ ok: false });
      window.console.warn = () => {};
    }
  }).window;
}
(async () => {
  const w = load('preview.html');
  await new Promise((resolve) => setImmediate(resolve));
  const $ = (s) => w.document.querySelector(s);
  const click = (s, t) => {
    const found = [...w.document.querySelectorAll(s + ' button')].find(
      (b) => b.textContent.trim() === t
    );
    assert(found, t + ' ' + errors);
    found.click();
  };
  click('main', 'Vào quán');
  $('input[name=drink]').value = 'Tea please';
  $('input[name=change]').value = 'Can I have coffee instead?';
  click('dialog', 'Kiểm tra');
  assert.equal($('dialog h2').textContent, 'Đủ ý');
  click('dialog', '×');
  click('#lab-nav', 'Lộ trình');
  assert.equal(w.document.querySelectorAll('.path-grid section').length, 10);
  click('main', 'Thử vượt chặng');
  $('dialog textarea').value = 'I am Linh. And you?';
  click('dialog', 'Tự thấy đủ hai ý');
  click('dialog', 'Hoàn tất');
  click('#lab-nav', 'Luyện tập');
  assert.equal(w.document.querySelectorAll('.path-grid section').length, 8);
  click('main', '15 phút');
  click('#lab-nav', 'Khám phá');
  click('main', 'Tập 1 · The queue');
  click('dialog', 'Tea');
  click('dialog', 'Lưu cụm từ');
  click('dialog', 'Dừng tại đây');
  click('#lab-nav', 'Của tôi');
  assert.match($('main').textContent, /Can I have tea instead/);
  click('main', 'Tiến độ và sao lưu');
  assert($('nav').hidden === false);
  w.close();
  const pilot = load('pilot/observer.html');
  const doc = pilot.document;
  doc.querySelector('[name=code]').value = 'P0381';
  doc.getElementById('clock').click();
  doc.getElementById('clock').click();
  doc.getElementById('save').click();
  assert.equal(doc.querySelector('#records').options.length, 2);
  pilot.close();
  assert.deepEqual(errors, []);
  console.log('Preview and observer DOM passed');
})();
