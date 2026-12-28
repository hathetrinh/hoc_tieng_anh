// Closing a dialog keeps the learner's work, and lessons run from the keyboard.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');

async function open(browser, options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(5000);
  page.errors = [];
  page.asked = [];
  page.answer = false;
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('dialog', (d) => {
    page.asked.push(d.message());
    return page.answer ? d.accept() : d.dismiss();
  });
  await page.goto(pathToFileURL(resolve('index.html')).href);
  await page.waitForSelector('.overview');
  page.focused = () =>
    page.evaluate(() => document.activeElement.textContent.trim() || document.activeElement.name || document.activeElement.tagName);
  page.isOpen = () => page.evaluate(() => box.open);
  return page;
}
const settle = (page) => page.waitForTimeout(100);

async function drafts(browser) {
  const page = await open(browser);
  const cases = [
    ['writeMeet(0)', 'textarea', "I'm Linh"],
    ['newMemory("write", day())', '#memory-response', "I'm Linh"],
    ['launch("dict")', 'textarea', 'half a sentence']
  ];
  for (const [start, field, text] of cases) {
    await page.evaluate(start);
    await page.fill('dialog ' + field, text);
    page.answer = false;
    page.asked.length = 0;
    // Esc twice: a second one must not slip past the question.
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.click('dialog .row button');
    await settle(page);
    assert.equal(page.asked.length, 3, start);
    assert.equal(await page.inputValue('dialog ' + field), text);
    page.answer = true;
    await page.keyboard.press('Escape');
    await settle(page);
    assert.equal(await page.isOpen(), false);
  }
  // Nothing to lose: no question.
  page.asked.length = 0;
  await page.evaluate('writeMeet(0)');
  await page.keyboard.press('Escape');
  await page.evaluate('writeMeet(0)');
  await page.fill('dialog textarea', "I'm Linh. And you?");
  await page.click('dialog form .primary');
  await page.keyboard.press('Escape');
  await settle(page);
  assert.equal(await page.isOpen(), false);
  assert.deepEqual(page.asked, []);
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function rounds(browser) {
  const page = await open(browser);
  await page.click('nav button:nth-child(5)');
  await page.click('.mode:nth-child(3)');
  const keys = await page.evaluate(() => round.keys.join());
  for (let i = 0; i < 3; i++) {
    assert.equal(await page.focused(), 'answer');
    await page.keyboard.type('x');
    await page.keyboard.press('Control+Enter');
    assert.equal(await page.focused(), 'Tiếp theo →');
    await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Escape');
  await settle(page);
  assert.match(await page.focused(), /Thi tổng hợp/);
  assert.match(await page.textContent('.mode:nth-child(3)'), /Đang dở · câu 4\/9/);
  // Another mode does not replace it.
  await page.click('.mode:nth-child(2)');
  assert.match(await page.textContent('dialog em'), /LƯỢT 1\/12/);
  await page.keyboard.press('Escape');
  await settle(page);
  await page.click('.mode:nth-child(3)');
  assert.equal(await page.focused(), 'Làm tiếp câu 4/9');
  await page.keyboard.press('Enter');
  assert.match(await page.textContent('dialog em'), /LƯỢT 4\/9/);
  assert.equal(await page.evaluate(() => round.keys.join()), keys);
  // Closing after the last answer still leads to the result.
  for (let i = 3; i < 9; i++) {
    await page.keyboard.press('x');
    await page.keyboard.press('Control+Enter');
    if (i < 8) await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Escape');
  await settle(page);
  await page.click('.mode:nth-child(3)');
  assert.equal(await page.focused(), 'Xem kết quả');
  await page.keyboard.press('Enter');
  assert.match(await page.textContent('dialog h1'), /0\/9 câu đúng/);
  await page.getByText('Làm lại', { exact: true }).click();
  assert.match(await page.textContent('dialog em'), /LƯỢT 1\/9/);
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function lesson(browser) {
  const page = await open(browser);
  await page.focus('nav button:nth-child(2)');
  await page.keyboard.press('Enter');
  assert.equal(await page.focused(), 'Lộ trình');
  await page.focus('.route-map button');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 2; i++) {
    assert.equal(await page.focused(), 'Thử trí nhớ →');
    await page.keyboard.press('Enter');
    // A held Enter must not answer or close anything.
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    assert.equal(await page.textContent('dialog h2'), 'Chọn câu đúng nghĩa');
    const right = await page.evaluate(() =>
      [...box.querySelectorAll('.choice')].findIndex((b) => b.textContent === phrase(queue[index]))
    );
    await page.keyboard.press(String(((right + 1) % 3) + 1));
    assert.match(await page.textContent('#feedback'), /Chưa khớp/);
    await page.keyboard.press(String(right + 1));
    assert.equal(await page.focused(), i ? 'Hoàn tất' : 'Câu tiếp theo →');
    await page.keyboard.press('Enter');
  }
  await settle(page);
  assert.equal(await page.isOpen(), false);
  assert.match(await page.focused(), /Chào hỏi/);
  // Building a sentence keeps its place among the words.
  await page.evaluate(() => puzzle(0));
  for (let i = 0; i < 2; i++) {
    assert(await page.evaluate(() => document.activeElement.closest('#bank')));
    await page.keyboard.press('Enter');
  }
  assert(await page.evaluate(() => document.activeElement.closest('#result')));
  // Digits in a text field are text.
  await page.evaluate(() => {
    state.hard = 1;
    index = 0;
    ask();
  });
  await page.keyboard.type('12');
  assert.equal(await page.inputValue('dialog input'), '12');
  // Focus follows the choice of lesson and the length select.
  await page.evaluate(() => {
    box.close();
    changePlan({ selected: 'meet' });
    page = 0;
    render();
  });
  await page.focus('.duration select');
  await page.selectOption('.duration select', '1');
  assert.equal(await page.evaluate(() => document.activeElement.tagName), 'SELECT');
  assert.deepEqual(page.errors, []);
  await page.close();
}

async function phone(browser) {
  // No keyboard pops up over the question, and no key names are shown.
  const page = await open(browser, { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  await page.evaluate('launch("dict")');
  assert.equal(await page.focused(), 'Chép chính tả');
  assert.equal(await page.isVisible('dialog kbd'), false);
  await page.evaluate(() => ask((queue = [0]), (index = 0)));
  assert.equal(await page.evaluate(() => getComputedStyle(box.querySelector('.choice'), '::before').content), 'none');
  assert.deepEqual(page.errors, []);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await Promise.all([drafts, rounds, lesson, phone].map((run) => run(browser)));
    console.log('OK');
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
