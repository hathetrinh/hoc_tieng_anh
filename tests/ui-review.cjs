// Regressions found while checking the interface: stray logos, invisible ticks, inflated review totals.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');

const checks = {
  async 'the logo stays in the header'(page) {
    await page.locator('nav button').nth(2).click();
    await page.getByText('Xem từ và lịch ôn').click();
    const word = page.locator('.memory-word strong').first();
    assert.equal(await word.evaluate(el => getComputedStyle(el, '::before').content), 'none');
    assert.notEqual(await page.locator('header strong').evaluate(el => getComputedStyle(el, '::before').content), 'none');
  },
  async 'study days are readable on the dark card'(page) {
    const days = await page.locator('.weekly .done').evaluateAll(els =>
      els.map(el => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]));
    assert(days.length > 0);
    for (const colors of days) assert.deepEqual(colors, ['rgb(6, 68, 68)', 'rgb(148, 239, 211)']);
  },
  async 'a retried word counts once'(page) {
    const dialog = page.locator('dialog');
    await page.evaluate(() => spacedReview.start('word-0-0'));
    assert.match(await dialog.innerText(), /CÂU 1\/1/);
    await dialog.locator('.choice', { hasText: 'nhóm' }).click();
    await dialog.locator('#recall-result .primary').click();
    assert.match(await dialog.innerText(), /THỬ LẠI 1\/1/);
    await dialog.locator('#memory-input').fill('xx');
    await dialog.locator('form button').click();
    assert.equal(await dialog.locator('form button').innerText(), 'Kiểm tra');
    assert.match(await dialog.innerText(), /Chưa đúng/);
    await dialog.locator('#recall-result .primary').click();
    assert.match(await dialog.innerText(), /Đã ôn 1 câu[\s\S]*Đúng 0\/1 câu[\s\S]*Thử lại đúng 0\/1/);
    await page.keyboard.press('Escape');
  },
  async 'a wrong choice in a lesson is marked once'(page) {
    const dialog = page.locator('dialog');
    await page.evaluate(() => { state.hard = 0; begin([0], true); });
    const wrong = dialog.locator('.choice', { hasText: 'Nice to meet you.' });
    await wrong.click();
    await wrong.click();
    assert.equal(await wrong.innerText(), '× Nice to meet you.');
    assert.equal(await dialog.locator('.choice', { hasText: '×' }).count(), 1);
    await dialog.locator('.choice', { hasText: 'Good morning!' }).click();
    assert.match(await dialog.innerText(), /Chính xác/);
    await page.keyboard.press('Escape');
  },
  async 'wrapped buttons keep a gap'(page) {
    const gaps = selector => page.locator(selector).evaluateAll(els => {
      const rows = els.map(el => el.getBoundingClientRect()).filter(r => r.height).sort((a, b) => a.top - b.top);
      return rows.slice(1).map((r, i) => [r.top - rows[i].top, r.top - rows[i].bottom])
        .filter(([step]) => step > 5).map(([, gap]) => gap);
    });
    await page.locator('nav button').nth(2).click();
    const bank = await gaps('.word-bank > button');
    await page.locator('nav button').nth(0).click();
    await page.evaluate(() => guidedWeek.open(0));
    const summary = await gaps('.week-task button');
    assert(bank.length && summary.length);
    for (const gap of [...bank, ...summary]) assert(gap >= 6, 'gap ' + gap);
    await page.keyboard.press('Escape');
  }
};

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 820 } });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const [name, check] of Object.entries(checks)) {
      try {
        await page.goto(pathToFileURL(process.cwd() + '/index.html').href);
        await page.waitForSelector('.starter');
        await page.evaluate(() => {
          localStorage.setItem('daylish.starter.v1.guest', JSON.stringify({
            0: { step: 6, done: true, firstReview: day(), answers: { 0: { first: false } }, lines: ['a', 'b', 'c'] }
          }));
          state.dates = [day(-1), day()];
          render();
        });
        await check(page);
        console.log('ok', name);
      } catch (error) {
        console.error('FAILED', name, error.message);
        process.exitCode = 1;
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
