const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

async function test(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 } });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(pathToFileURL(process.cwd() + '/dist/daylish/index.html').href);
  const dialog = page.locator('dialog');
  const invite = page.locator('.placement-invite button');
  const next = () => dialog.locator('.primary').click();
  const shot = async label => {
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + label + width + '.png' });
  };
  await invite.waitFor();
  const answers = await page.evaluate(() => placementSections.slice(0, 4).flatMap(group => group.items.map(q => q[2])));
  assert.equal(answers.length, 26);
  for (const [n, expected] of [[0,'A1'], [12,'A1'], [13,'A2'], [21,'A2'], [22,'B1 trở lên'], [26,'B1 trở lên']]) {
    const level = await page.evaluate(({ answers, n }) => placement.score(answers.map((a, i) => i < n ? a : 3)).level, { answers, n });
    assert.equal(level, expected);
  }
  await invite.focus();
  await page.keyboard.press('Enter');
  await next();
  await next();
  assert.match(await dialog.innerText(), /Chọn một đáp án/);
  for (let i = 0; i < 31; i++) {
    const choices = dialog.locator('.choice');
    if (i === 0) await shot('quiz');
    if (i >= 16 && i <= 20) {
      if (width === 360 && i === 16) {
        await dialog.getByText('Không nghe được').click();
        continue;
      }
      await dialog.getByText('▶ Nghe câu hỏi').click();
      await page.waitForFunction(() => player?.currentTime > 0);
    }
    if (i < 26) {
      const answer = (i === 8 || i === 9) ? 3 : answers[i];
      await page.keyboard.press(String(answer + 1));
      assert.equal(await choices.nth(answer).getAttribute('aria-pressed'), 'true');
    } else if (i < 29) {
      const input = dialog.locator('input');
      await input.fill('Hi <b>Mai</b>');
      if (i === 26) {
        await page.keyboard.press('Escape');
        await page.reload();
        await invite.click();
        assert.equal(await input.inputValue(), 'Hi <b>Mai</b>');
        await dialog.getByText('← Trước').click();
        await next();
      }
    } else {
      if (i === 29) {
        await dialog.getByText('● Thu âm').click();
        await dialog.getByText('■ Dừng thu').click();
        await dialog.locator('#preview').waitFor();
      }
      await choices.nth(1).click();
    }
    assert(await page.evaluate(() => box.scrollWidth <= box.clientWidth));
    await next();
  }
  await shot('result');
  assert.match(await dialog.innerText(), width === 360 ? /Chưa đủ dữ liệu/ : /B1 trở lên/);
  assert.match(await dialog.innerText(), /Ưu tiên ngữ pháp/);
  assert.equal(await dialog.locator('#placement-lines b').count(), 0);
  await page.reload();
  await invite.click();
  await next();
  assert.match(await dialog.innerText(), /Khởi động/);
  assert.match(await page.evaluate(() => placement.tip(5)), /They ___ my friends/);
  assert.match(await page.evaluate(() => placement.tip(5, 1)), /She ___ coffee/);
  await page.keyboard.press('Escape');
  await page.evaluate((answers) => {
    const key = 'daylish.placement.v1.guest';
    const result = JSON.parse(localStorage.getItem(key));
    result.answers.splice(0, 26, ...answers);
    localStorage.setItem(key, JSON.stringify(result));
  }, answers);
  await page.reload();
  await invite.click();
  await next();
  assert.equal(await page.locator('nav .active').innerText(), 'Thử thách');
  assert.deepEqual(errors, []);
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: [
    '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'
  ] });
  try {
    for (const width of [1200, 360]) await test(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
