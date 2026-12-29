const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');

async function test(browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 820 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(pathToFileURL(process.cwd() + '/dist/daylish/index.html').href);
  await page.waitForSelector('.starter');
  assert.equal(await page.locator('.recall-panel').count(), 0);
  const dates = await page.evaluate(() => {
    let row;
    const checks = [1, 3, 7, 14, 30, 30].map(days => {
      row = spacedReview.schedule(row, true);
      return row.date === day(days);
    });
    const miss = spacedReview.schedule(row, false);
    const answers = Array(31).fill(3);
    answers[16] = null;
    localStorage.setItem('daylish.placement.v1.guest', JSON.stringify({ index: 31, answers }));
    localStorage.setItem('daylish.starter.v1.guest', JSON.stringify({
      0: { done: true, firstReview: day(1), answers: { 2: { first: false }, 4: { first: false } } }
    }));
    render();
    return [...checks, miss.level === 0, miss.date === day(1)];
  });
  assert(dates.every(Boolean));
  const count = () => page.evaluate(() => spacedReview.list().filter(x => x.due <= day()).length);
  assert.equal(await count(), 27);
  const panel = page.locator('.recall-panel button');
  await panel.click();
  const dialog = page.locator('dialog');
  await dialog.getByText('Sàn nhà').click();
  assert.match(await dialog.innerText(), /Cửa sổ/);
  await page.keyboard.press('Escape');
  await page.reload();
  await panel.waitFor();
  assert.equal(await count(), 26);
  await panel.click();
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('1');
    await dialog.locator('.primary').click();
  }
  assert.match(await dialog.innerText(), /Đã ôn 5 câu/);
  await page.keyboard.press('Escape');
  assert.equal(await count(), 21);
  await page.locator('nav button').nth(2).click();
  assert.match(await page.locator('.recall-panel').innerText(), /21 câu/);
  await page.locator('nav button').nth(3).click();
  assert.match(await page.locator('main').innerText(), /Từ vựng · \d+\/6/);
  await page.clock.setFixedTime(new Date(Date.now() + 86400000));
  assert.equal(await count(), 30);
  await page.evaluate(() => {
    localStorage.removeItem('daylish.placement.v1.guest');
    progress.owner = () => ({ id: 'different' });
  });
  assert.equal(await count(), 0);
  assert.deepEqual(errors, []);
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try { await test(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
