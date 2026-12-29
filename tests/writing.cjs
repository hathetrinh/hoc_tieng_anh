const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  const server = await require('./nano-server.cjs').serve()
  try {
    for (const url of [
      pathToFileURL('self-study.html').href,
      'http://127.0.0.1:' + server.address().port + '/self-study.html',
    ]) {
      for (const width of [360, 1280]) {
        const page = await browser.newPage({ viewport: { width, height: 800 } })
        page.setDefaultTimeout(2500)
        page.on('pageerror', console.error)
        await page.goto(url)
        await page.click('#grammar')
        assert.equal(
          await page.evaluate(
            () =>
              writingExercises().filter((c) => writingMatch(c, c.answer))
                .length,
          ),
          108,
        )
        const next = page
          .locator('#lesson .choices button')
          .filter({ hasText: 'Câu tiếp theo' })
          .first()
        await next.click()
        const input = page.locator('#sentence')
        await input.press('Enter')
        assert.match(await page.innerText('#feedback'), /Hãy viết/)
        await input.fill('I ate an apple')
        await input.press('Enter')
        assert.match(await page.innerText('#feedback'), /usually/)
        for (let i = 0; i < 3; i++) await next.click()
        assert.match(await page.innerText('#step'), /Ôn lại/i)
        assert.equal(await input.inputValue(), 'I ate an apple')
        await input.fill('I usually eat an apple.')
        await page.click('#check')
        assert.match(await page.innerText('#feedback'), /Đúng mẫu/i)
        await page.locator('[aria-label="Đổi chủ đề"]').selectOption('Ở nhà')
        await page
          .locator('[aria-label="Chọn thì"]')
          .selectOption('Hiện tại hoàn thành')
        assert.match(await page.innerText('#question'), /have you cleaned/)
        await page.reload()
        await page.click('#grammar')
        assert.match(await page.innerText('#lesson'), /lau dọn/i)
        assert.match(await page.innerText('#lesson'), /1\/109/)
        await page.screenshot({ path: '/tmp/write' + width + '.png' })
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
      }
    }
  } finally {
    server.close()
    await browser.close()
  }
})()
