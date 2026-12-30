const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')

async function test(browser, site, width) {
  const page = await browser.newPage({ viewport: { width, height: 820 } })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message) })
  await page.goto(site + '/self-study.html?from=0&offset=0')
  await page.evaluate(() => lookup('light', 1))
  await page.click('#saveWord')
  await page.waitForFunction(() => favorites.includes('light'))
  await page.click('#openWordBank')
  const panel = page.locator('#extra')
  const click = name => panel.getByRole('button', { name, exact: true }).click()
  const vi = await page.evaluate(() => words.light.senses[1].meaning)
  assert.ok((await panel.innerText()).includes(vi))
  assert.ok(await panel.evaluate(x => x.scrollWidth <= x.clientWidth))
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.course.' + profile)).words['my.light'])
  if (process.env.SHOTS) await panel.screenshot({ path: 'docs/screenshots/self-memory-' + width + '.png' })
  for (let step = 0; step < 5; step++) {
    if (step) {
      await page.evaluate(() => {
        const key = 'daylish.v8.course.' + profile
        const data = JSON.parse(localStorage.getItem(key))
        data.words['my.light'][1] = plan.day()
        localStorage.setItem(key, JSON.stringify(data))
      })
      await page.reload()
      await page.click('#routes .route:nth-child(6)')
    }
    await click('Ôn từ này')
    if (step === 0) {
      const index = (await panel.locator('.choice').allTextContents()).findIndex(text => text.includes(vi))
      await page.keyboard.press(String(index + 1))
      assert.equal((await state())[0], 1)
    } else if (step === 1) await click(vi)
    else {
      const input = panel.locator('input')
      await input.fill(step === 4 ? 'This bag is light.' : 'Light')
      await input.press('Enter')
    }
    await click(step === 4 ? 'Đúng rồi' : 'Tiếp tục')
    assert.equal((await state())[0], step + 1)
    await click('Về kho từ')
  }
  await page.keyboard.press('/')
  const search = panel.getByRole('searchbox')
  assert.ok(await search.evaluate(el => document.activeElement === el))
  await search.fill('zzzzzz')
  await click('Xóa bộ lọc')
  await click('Nhớ chắc')
  await search.fill('lig')
  const before = await state()
  await click('Luyện thêm')
  await click('Chưa nhớ')
  await click('Tiếp tục')
  await panel.locator('input').fill('light')
  await click('Kiểm tra')
  await click('Tiếp tục')
  assert.deepEqual(await state(), before)
  assert.match(await panel.innerText(), /Đã tự sửa đúng · light/)
  await click('Về kho từ')
  assert.equal(await search.inputValue(), 'lig')
  assert.equal(await panel.getByRole('button', { name: 'Nhớ chắc' }).getAttribute('aria-pressed'), 'true')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Luyện thêm')
  await page.evaluate(() => {
    const key = 'daylish.v8.course.' + profile
    const data = JSON.parse(localStorage.getItem(key))
    data.words['my.light'] = [2, plan.day(), 0]
    localStorage.setItem(key, JSON.stringify(data))
  })
  await page.reload()
  await page.evaluate(() => savedReady)
  await page.keyboard.press('Alt+6')
  await panel.getByRole('button', { name: 'Ôn ngay · 1 từ' }).press('Enter')
  await panel.locator('input').fill('ligth')
  await page.keyboard.press('Enter')
  assert.deepEqual(await panel.locator('mark').allTextContents(), ['th', 'ht'])
  await page.keyboard.press('Escape')
  await page.reload()
  assert.deepEqual(await state(), [0, await page.evaluate(() => plan.day(1)), 1])
  assert.deepEqual(errors, [])
  await page.close()
}

;(async () => {
  const server = await serve()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const width of [360, 1366]) await test(browser, 'http://127.0.0.1:' + server.address().port, width)
  } finally {
    await browser.close()
    server.close()
  }
})().catch(error => { console.error(error); process.exitCode = 1 })
