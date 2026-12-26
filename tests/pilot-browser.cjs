const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const { readFileSync } = require('node:fs');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 810 } });
    await page.context().setOffline(true);
    await page.goto(pathToFileURL('pilot/observer.html').href);
    await page.fill('[name=code]', 'P0321');
    await page.selectOption('[name=skill]', 'write');
    await page.click('#prompts button');
    assert.equal(await page.textContent('#cue'), "Hello! What's your name?");
    await page.click('#clock');
    assert(await page.isDisabled('#day'));
    await page.click('#clock');
    assert(Number(await page.inputValue('[name=d1]')) > 0);
    await page.selectOption('[name=first]', 'fail');
    await page.selectOption('#day', '4');
    assert.equal(await page.locator('#prompts button').count(), 0);
    assert.equal(await page.textContent('#cue'), '');
    await page.selectOption('#day', '7');
    assert.equal(await page.locator('#prompts button').count(), 2);
    await page.selectOption('[name=later]', 'pass');
    await page.click('#save');
    assert.match(await page.textContent('#status'), /thời lượng ngày 7/);
    await page.fill('[name=d7]', '60');
    await page.click('#save');
    const download = page.waitForEvent('download');
    await page.click('#download');
    const csv = readFileSync(await (await download).path(), 'utf8');
    assert.match(csv, /"P0321","write","observer"/);
    assert.match(csv, /"fail","pass","unknown"/);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally {
    await browser.close();
  }
})();
