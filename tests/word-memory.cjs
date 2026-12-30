const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 820 } });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(process.cwd() + '/index.html').href);
    await page.waitForSelector('.starter');
    await page.evaluate(() => {
      localStorage.setItem('daylish.starter.v1.guest', JSON.stringify({
        0: { done: true, firstReview: day(60), answers: { 0: { first: false } } }
      }));
      render();
    });
    const row = () => page.evaluate(() => spacedReview.list().find(c => c.word === 'morning').row);
    const dialog = page.locator('dialog');
    const type = async text => {
      await dialog.locator('#memory-input').fill(text);
      await dialog.locator('form button').click();
    };
    for (let step = 0; step < 5; step++) {
      await page.evaluate(() => spacedReview.start());
      if (step === 1) await dialog.getByText('Xem chữ').click();
      if (step < 2) await dialog.getByText('buổi sáng', { exact: true }).click();
      else if (step < 4) await type(' Morning ');
      else {
        await type('Good morning to you.');
        await dialog.getByText('Đúng rồi', { exact: true }).click();
      }
      assert.equal((await row()).rank, step + 1);
      await page.keyboard.press('Escape');
      await page.clock.setFixedTime(new Date(Date.now() + [1, 4, 11, 25, 55][step] * 86400000));
    }
    await page.evaluate(() => spacedReview.start());
    await dialog.locator('#forget').click();
    await dialog.locator('#recall-result button').click();
    await type('morning');
    const after = await row();
    assert.equal(after.rank, 4);
    assert.equal(after.tries, 6);
    assert.equal(after.wrong, true);
    await page.keyboard.press('Escape');
    await page.locator('nav button').nth(2).click();
    await page.getByText('Xem từ và lịch ôn').click();
    await page.locator('.word-bank input').fill('sáng');
    assert.equal(await page.locator('.memory-word:visible').count(), 1);
    await page.getByText('Ôn từ từng sai').click();
    await type('I love the morning.');
    await dialog.getByText('Đúng rồi', { exact: true }).click();
    assert.deepEqual(await row(), after);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
