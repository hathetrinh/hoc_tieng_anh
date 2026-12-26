const assert = require('node:assert/strict');
const fs = require('node:fs');
const { setTimeout: wait } = require('node:timers/promises');

async function checkRelease(site, revision, get = fetch) {
  const url = new URL(site);
  assert.equal(url.protocol, 'https:');
  assert.match(revision, /^[a-f0-9]{40}$/);
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  for (const file of [
    '',
    'app.js',
    'style.css',
    'trail.svg',
    'src/today.js',
    'src/progress.js',
    'audio/meet-welcome-cue.mp3'
  ]) {
    const target = new URL(file, url);
    const response = await get(target, {
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
      cache: 'no-store'
    });
    assert.equal(response.status, 200, target.href);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!file) {
      assert(
        bytes.includes(
          `<meta name="daylish-revision" content="${revision}" />`
        ),
        'Pages chưa trả về đúng commit ' + revision
      );
    } else {
      assert(
        bytes.equals(fs.readFileSync(file)),
        'Tệp khác bản phát hành: ' + file
      );
    }
  }
  return url.href;
}

async function verify() {
  const { chromium } = require('playwright');
  const { DAYLISH_URL, GITHUB_SHA } = process.env;
  assert(DAYLISH_URL && GITHUB_SHA, 'Cần DAYLISH_URL và GITHUB_SHA');
  let site;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      site = await checkRelease(DAYLISH_URL, GITHUB_SHA);
      break;
    } catch (error) {
      if (attempt === 5) throw error;
      console.warn(error.message);
      await wait(10000);
    }
  }
  fs.mkdirSync('dist/screens', { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const errors = [];
    let backup;
    for (const width of [1280, 375]) {
      const page = await browser.newPage({
        viewport: { width, height: 850 },
        isMobile: width === 375,
        hasTouch: width === 375
      });
      page.setDefaultTimeout(12000);
      page.on('pageerror', (error) => errors.push(error.message));
      await page
        .context()
        .grantPermissions([], { origin: new URL(site).origin });
      const click = (text) => page.getByText(text, { exact: true }).click();
      try {
        await page.goto(site);
        await page.waitForSelector('.daily-actions');
        assert.equal(
          await page
            .locator('meta[name=daylish-revision]')
            .getAttribute('content'),
          GITHUB_SHA
        );
        assert.equal(
          await page.evaluate(
            async () =>
              (await navigator.permissions.query({ name: 'microphone' })).state
          ),
          'denied'
        );
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth
          )
        );
        await page.screenshot({
          path: `dist/screens/home-${width}.png`,
          fullPage: true
        });
        if (backup) {
          await click('Tiến độ');
          page.once('dialog', (dialog) => dialog.accept());
          await Promise.all([
            page.waitForEvent('load'),
            page.setInputFiles('#backup-file', backup)
          ]);
          await page
            .locator('.daily-copy')
            .getByText(/LƯỢT 2/)
            .waitFor();
        }
        if (!backup) await page.selectOption('.duration select', '1');
        await page.locator('.daily-actions .primary').click();
        await click('Tự thử · Nghe và nói');
        await click('● Thu âm tùy chọn');
        await page
          .locator('#audio')
          .filter({ hasText: 'Không mở được mic' })
          .waitFor();
        await page.screenshot({ path: `dist/screens/mic-${width}.png` });
        await click('Chuyển sang viết');
        await page.fill(
          'dialog textarea',
          backup ? "I'm Linh." : "I'm Linh. And you?"
        );
        await click('Kiểm tra từng ý');
        await page.getByText('Đủ ý', { exact: true }).waitFor();
        await click('Hoàn tất');
        await page.reload();
        await page
          .locator('.daily-copy')
          .getByText(backup ? /ĐÃ LUYỆN XONG/ : /LƯỢT 2/)
          .waitFor();
        if (!backup) {
          await click('Tiến độ');
          const download = page.waitForEvent('download');
          await click('Tải bản sao');
          backup = await (await download).path();
          assert.equal(JSON.parse(fs.readFileSync(backup)).version, 2);
        }
      } catch (error) {
        await page
          .screenshot({ path: `dist/screens/error-${width}.png` })
          .catch(() => {});
        throw error;
      }
    }
    assert.deepEqual(errors, []);
    console.log('Verified', site, GITHUB_SHA);
  } finally {
    await browser.close();
  }
}

module.exports = checkRelease;
if (require.main === module) verify();
