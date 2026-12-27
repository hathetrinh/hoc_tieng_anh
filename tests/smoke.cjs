const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
  });
  try {
    const p = await browser.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(
      require('node:url').pathToFileURL(process.cwd() + '/index.html').href
    );
    const click = (text) =>
      p.getByText(text, { exact: true }).first().click({ timeout: 2500 });
    for (const width of [1280, 375]) {
      const test = await browser.newPage({ viewport: { width, height: 850 } });
      test.on('pageerror', (e) => errors.push(e.message));
      await test.goto(p.url());
      // Progress loads after the page does, and count() does not wait for it.
      await test.waitForSelector('.overview .week b');
      assert.equal(await test.locator('.overview .week b').count(), 7);
      const hero = await test.locator('.hero').boundingBox();
      const weekly = await test.locator('.weekly').boundingBox();
      assert(width > 760 ? weekly.x >= hero.x + hero.width : weekly.y >= hero.y + hero.height);
      assert(await test.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await test.locator('.daily-actions .primary').click();
      await test.getByText('Tự thử · Đọc và viết', { exact: true }).click();
      await test.fill('dialog textarea', 'private draft');
      test.once('dialog', dialog => dialog.accept());
      await test.getByText('Tạm dừng', {exact:true}).click();
      await test.waitForSelector('dialog textarea', {state:'detached'});
      await test.reload();
      assert.match(await test.textContent('.resume-notice'), /Viết lời đáp/);
      await test.selectOption('.duration select', '1');
      await test.getByText('Tiếp tục →', { exact: true }).click();
      assert.equal(await test.inputValue('dialog textarea'),'');
      await test.fill('dialog textarea', "I'm Linh. And you?");
      await test.getByText('Kiểm tra từng ý', { exact: true }).click();
      await test.getByText('Hoàn tất', { exact: true }).click();
      assert.match(await test.textContent('.daily-copy'), /LƯỢT 2/);
      assert(
        await test.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        )
      );
      assert.match(await test.textContent('.weekly .activity-badges'), /10 XP/);
      await test.getByText('Lộ trình', { exact: true }).click();
      await test.locator('.story-tile').first().click();
      await test.fill('dialog textarea', "I'm Linh. And you?");
      await test.getByText('Kiểm tra từng ý', { exact: true }).click();
      await test.getByText('Mở tin nhắn đầu tiên →', { exact: true }).click();
      await test.locator('dialog summary').click();
      await test.waitForFunction(() => state.seen['story.key.1']);
      await test.getByText('Tin tiếp theo →', { exact: true }).click();
      await test.reload();
      await test.getByText('Lộ trình', { exact: true }).click();
      await test.locator('.story-tile').first().click();
      assert.equal(await test.textContent('dialog em'), 'Tin nhắn 2');
      assert(
        await test.evaluate(() => {
          const box = document.querySelector('dialog');
          return box.scrollWidth <= box.clientWidth;
        })
      );
      await test.keyboard.press('Escape');
      await test.getByText('Tiến độ', { exact: true }).click();
      await test.getByText('Mở Time Machine', { exact: true }).click();
      await test.getByText('Tạo lượt ngày 1', { exact: true }).click();
      await test.fill('#memory-response', "I'm Linh. And you?");
      await test.getByText('Lưu bài viết', { exact: true }).click();
      await test.waitForSelector('#entry-0');
      await test.reload();
      await test.getByText('Tiến độ', { exact: true }).click();
      await test.getByText('Mở Time Machine', { exact: true }).click();
      assert.equal(await test.textContent('#entry-0'), "I'm Linh. And you?");
      test.once('dialog', (dialog) => dialog.accept());
      await test.getByText('Xóa bài này', { exact: true }).click();
      await test
        .getByText('Lưu lần đầu để bắt đầu.', { exact: true })
        .waitFor();
      const press = (label) => test.getByText(label, { exact: true }).click();
      await press('Bản thu');
      await press('Tạo lượt ngày 1');
      await press('● Thu âm');
      await test.getByText('■ Dừng thu', { exact: true }).waitFor();
      await test.waitForTimeout(800);
      await press('■ Dừng thu');
      await test.locator('#preview').waitFor();
      await press('Lưu bản thu');
      await test.waitForSelector('audio#entry-0');
      await test.reload();
      await press('Tiến độ');
      await press('Mở Time Machine');
      await press('Bản thu');
      await test.locator('audio#entry-0').evaluate((audio) => audio.play());
      await test.waitForFunction(() => document.querySelector('#entry-0').currentTime > 0);
      test.once('dialog', (dialog) => dialog.accept());
      await press('Xóa bài này');
      await test.getByText('Lưu lần đầu để bắt đầu.', { exact: true }).waitFor();
      await test.close();
      await p.setViewportSize({ width, height: 850 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth
        )
      );
    }
    await p.waitForSelector('.hero');
    assert(await p.evaluate(() => Boolean(window.indexedDB)));
    await click('Lộ trình');
    await click('Làm quen với đồng nghiệp');
    await click('Xem hội thoại mẫu');
    await click('Gặp người tiếp theo →');
    await click('Xem hội thoại mẫu');
    await click('Kết thúc luyện tập');
    await click('Làm quen với đồng nghiệp');
    await click('Viết lời đáp');
    await p.fill('dialog textarea', "I'm Linh.");
    await click('Kiểm tra từng ý');
    await p.getByText('Thử lại nhé', { exact: true }).waitFor();
    await p.fill('dialog textarea', "I'm Linh. And you?");
    await click('Kiểm tra từng ý');
    await p.getByText('Đủ ý', { exact: true }).waitFor();
    await p.keyboard.press('Escape');
    await click('Hôm nay');
    await click('Đổi bài');
    await p.click('.hero button');
    await click('Thử trí nhớ →');
    await click('Xem gợi ý');
    await click('Ẩn mẫu và thử lại');
    await p
      .locator('#feedback')
      .getByText(/Mẫu đã ẩn/)
      .waitFor();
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
    await p.reload();
    await click('Tiến độ');
    await p.locator('main details summary').click();
    assert.equal(await p.locator('main details li').count(), 7);
    await p.selectOption('#history-filter', 'ungraded');
    await p.locator('#history-list li').filter({ hasText: 'Chưa chấm' }).first().waitFor();
    await p.selectOption('#history-filter', '');
    assert.equal(await p.locator('#history-list li').count(), 7);
    await p.setInputFiles('#backup-file', {
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{')
    });
    await p.getByText(/Không thể nhập bản sao/).waitFor();
    await p.reload();
    await click('Tiến độ');
    assert.equal(await p.locator('main details li').count(), 7);
    const downloading = p.waitForEvent('download');
    await click('Tải bản sao');
    const backup = await (await downloading).path();
    const second = await browser.newPage();
    await second.goto(p.url());
    await second.getByText('Tiến độ', { exact: true }).click();
    second.once('dialog', (modal) => modal.accept());
    await second.setInputFiles('#backup-file', backup);
    await second.waitForSelector('.hero');
    await second.getByText('Tiến độ', { exact: true }).click();
    await second.locator('main details summary').click();
    assert.equal(await second.locator('main details li').count(), 7);
    second.once('dialog', (modal) => modal.accept());
    await second.getByText('Xóa toàn bộ tiến độ').click();
    await second.waitForSelector('.hero');
    await second.getByText('Tiến độ', { exact: true }).click();
    assert.equal(await second.locator('main details li').count(), 0);
    assert.deepEqual(errors, []);
    console.log('OK');
  } finally {
    await browser.close();
  }
})();
