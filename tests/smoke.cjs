const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(
      require('node:url').pathToFileURL(process.cwd() + '/index.html').href
    );
    const click = text =>
      p
        .getByText(text, { exact: true })
        .first()
        .click({ timeout: 2500 });
    for (const width of [1280, 375]) {
      await p.setViewportSize({ width, height: 850 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        )
      );
    }
    await p.click('.hero button');
    await click('Thử trí nhớ →');
    await click('Good morning!');
    await p.reload();
    await p.click('.hero button');
    await click('Thử trí nhớ →');
    await click('Nice to meet you.');
    await click('Hoàn tất');
    assert.equal(await p.textContent('h1'), 'Giới thiệu bản thân');
    await p.click('#settings');
    await p.selectOption('#goal', '2');
    await p.selectOption('#hard', '1');
    await click('Lưu lộ trình');
    await p.click('.hero button');
    await click('Thử trí nhớ →');
    await p.fill('input', 'how was your weekend');
    await click('Kiểm tra');
    assert.equal(await p.textContent('dialog h2'), 'Chính xác!');
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    await browser.close();
  }
})();
