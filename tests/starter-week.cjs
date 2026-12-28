const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

async function run(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 820 } });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(process.cwd() + '/dist/daylish/index.html').href);
  const start = page.locator('.starter .primary');
  const dialog = page.locator('dialog');
  const next = () => dialog.locator('.primary').last().click();
  const fit = async () => assert(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth && (!box.open || box.scrollWidth <= box.clientWidth)));
  await start.waitFor();
  await fit();
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + width + '.png' });
  };
  await shot('home');
  for (let i = 0; i < (width === 360 ? 7 : 1); i++) {
    await start.focus();
    await page.keyboard.press('Enter');
    const solve = async () => {
      for (const item of await dialog.locator('.choice').all()) {
        if (!await item.isEnabled()) break;
        await item.click();
      }
      await next();
    };
    await solve();
    await dialog.locator('summary').first().click();
    await next();
    await dialog.locator('.primary').first().click();
    await page.waitForFunction(() => player?.currentTime > 0);
    await solve();
    await fit();
    if (!i) {
      await dialog.getByText('● Thu âm').click();
      await dialog.getByText('■ Dừng thu').click();
      await dialog.locator('#preview').waitFor();
    }
    await next();
    await dialog.locator('.gloss').first().click();
    await fit();
    await shot('read');
    await solve();
    const inputs = dialog.locator('input');
    await next();
    await dialog.locator('#week-error').waitFor();
    await inputs.first().fill('Hello!');
    if (!i) {
      await page.keyboard.press('Escape');
      await page.reload();
      await start.click();
      assert.equal(await inputs.first().inputValue(), 'Hello!');
    }
    await inputs.nth(1).fill('I am Mai.');
    await inputs.last().fill('I like tea.');
    await next();
    assert.match(await dialog.innerText(), /I like tea/);
    await next();
    assert.equal(await page.locator('.weekly .today .done').count(), 1);
    await page.getByText(new RegExp((i + 1) + '/7 buổi đã xong')).waitFor();
  }
  assert.deepEqual(errors, []);
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome',
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  try {
    for (const width of [1200, 360]) await run(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
