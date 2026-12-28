// How common a word is, and the history of words looked up.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function test(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  page.setDefaultNavigationTimeout(20000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = pathToFileURL(resolve('dist/daylish/self-study.html')).href
  const start = async () => {
    await page.goto(url + '#dictionary')
    await page.reload()
    await page.waitForSelector('#book[open]')
  }
  const type = async (text) => {
    await page.fill('#query', text)
    await page.waitForFunction(() => !needsLoad(search.value) && !/Đang mở/.test(entry.textContent))
  }
  const open = async (text) => {
    await type(text)
    await page.press('#query', 'Enter')
  }
  const recent = () => page.evaluate(() => JSON.parse(localStorage.getItem(recentKey) ?? '[]'))
  const level = () => page.evaluate(() => entry.querySelector('.level')?.textContent ?? '')
  const shot = async (name) => {
    if (process.env.DEMO_SHOTS)
      await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, `recent-${name}${width}.png`) })
    assert.ok(
      await page.evaluate(() => [book, entry, entry.parentElement].every((x) => x.scrollWidth <= x.clientWidth)),
      name + ' overflow',
    )
  }
  await start()

  // The word shown first, and a half-typed word, were not looked up.
  await type('ligh')
  await page.waitForTimeout(2300)
  assert.deepEqual(await recent(), [])

  await open('light')
  assert.match(await level(), /●●● Rất thông dụng/)
  await shot('level')
  await open('borrow')
  assert.match(await level(), /●●○ Thông dụng|●○○ Khá thông dụng/)
  await open('abacus')
  assert.equal(await level(), '')
  await open('table')
  assert.match(await level(), /●●● Rất thông dụng/)
  assert.deepEqual(await recent(), ['table', 'abacus', 'borrow', 'light'])

  // Looking a word up again moves it to the top. Staying on a finished word counts too.
  await open('light')
  await type('dream')
  await page.waitForTimeout(2300)
  assert.deepEqual(await recent(), ['dream', 'light', 'table', 'abacus', 'borrow'])

  // After a reload the parts of these words are not loaded; each opens on demand.
  await start()
  await page.click('#recent')
  assert.equal(await page.getAttribute('#recent', 'aria-pressed'), 'true')
  assert.equal(await page.evaluate(() => activeWord()), 'dream')
  await page.waitForFunction(() => entry.querySelector('h2')?.textContent.startsWith('dream'))
  await shot('list')
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown')
  await page.waitForFunction(() => entry.querySelector('h2')?.textContent.startsWith('abacus'))
  await page.keyboard.press('Enter')
  assert.deepEqual((await recent())[0], 'dream', 'going through the history keeps its order')
  await page.fill('#query', 'bor')
  assert.equal(await page.evaluate(() => filtered.join()), 'borrow')

  // The saved words and the way back still work with the keyboard.
  await page.keyboard.press('Meta+Shift+Enter')
  assert.equal(await page.getAttribute('#saved', 'aria-pressed'), 'true')
  await page.keyboard.press('Meta+Shift+Enter')
  assert.equal(await page.getAttribute('#allWords', 'aria-pressed'), 'true')

  // Clearing can be undone.
  await page.click('#recent')
  await page.click('#clearRecent')
  assert.deepEqual(await recent(), [])
  assert.match(await page.textContent('#entry'), /Đã xóa lịch sử/)
  assert.equal(await page.evaluate(() => document.activeElement.id), 'undoClear')
  await shot('cleared')
  await page.keyboard.press('Enter')
  assert.equal((await recent()).length, 5)
  await page.click('#clearRecent')
  await start()
  await page.click('#recent')
  assert.match(await page.textContent('#entry'), /Chưa tra từ nào/)

  // At most 100 words, and damaged data does not stop the dictionary.
  await page.evaluate(() => writeRecent(Array.from({ length: 150 }, (_, i) => 'word' + i)))
  assert.equal((await recent()).length, 100)
  await page.evaluate(() => localStorage.setItem(recentKey, '{"a":'))
  await page.click('#allWords')
  await open('light')
  assert.deepEqual(await recent(), ['light'])
  assert.deepEqual(errors, [])
  await context.close()
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  await Promise.all([test(browser, 1200, 680), test(browser, 360, 740)])
  await browser.close()
  console.log('dictionary-recent: ok')
}
run().catch((error) => {
  console.error(error)
  process.exit(1)
})
