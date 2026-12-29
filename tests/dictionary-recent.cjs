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
// The two buttons in the title bar go through the words looked up, like those of a browser.
async function steps(browser, width, height) {
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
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
  const at = async (word, back, next) => {
    await page.waitForFunction((word) => entry.querySelector('h2')?.textContent.startsWith(word), word)
    assert.equal(await page.evaluate(() => activeWord()), word)
    assert.deepEqual([await page.isEnabled('#backWord'), await page.isEnabled('#nextVisit')], [back, next], word)
  }
  await start()
  assert.deepEqual([await page.isEnabled('#backWord'), await page.isEnabled('#nextVisit')], [false, false])
  await open('borrow')
  await at('borrow', false, false)
  await open('light')
  await page.keyboard.press('ArrowRight')
  await open('table')
  await at('table', true, false)
  assert.match(await page.getAttribute('#backWord', 'aria-label'), /light/)

  await page.click('#backWord')
  await at('light', true, true)
  assert.equal(await page.textContent('#entry .meaning'), 'nhẹ', 'the same meaning is shown again')
  assert.equal(await page.inputValue('#query'), 'light')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'entry')
  await page.click('#backWord')
  await at('borrow', false, true)
  await page.click('#nextVisit')
  await page.click('#nextVisit')
  await at('table', true, false)

  // The keys work in the search box too. Backspace edits the text there.
  await page.keyboard.press('Alt+ArrowLeft')
  await at('light', true, true)
  await page.focus('#query')
  await page.keyboard.press('Alt+ArrowLeft')
  await at('borrow', false, true)
  await page.keyboard.press('Alt+ArrowLeft')
  await at('borrow', false, true)
  await page.keyboard.press('Alt+ArrowRight')
  await at('light', true, true)
  await page.keyboard.press('Backspace')
  await at('borrow', false, true)

  // A new word replaces the words ahead. A half-typed word does not, and Back leaves it.
  await open('dream')
  await at('dream', true, false)
  await type('tabl')
  await page.click('#backWord')
  await at('dream', true, false)
  await page.click('#backWord')
  await at('borrow', false, true)

  // Words from an earlier visit are there, although their parts are not loaded yet.
  const before = await page.evaluate(() => JSON.parse(localStorage.getItem(recentKey)))
  await start()
  await page.click('#backWord')
  await at(before[0], true, false)
  await page.keyboard.press('Backspace')
  await at(before[1], true, true)

  // A saved word that is no longer saved still opens.
  await page.evaluate(() => localStorage.setItem(favoritesKey, JSON.stringify([['school', 0]])))
  await start()
  await page.click('#saved')
  await page.press('#query', 'Enter')
  await at('school', true, false)
  await open('light')
  await page.evaluate(() => {
    favorites = []
  })
  await page.click('#allWords')
  await open('book')
  for (let i = 0; i < 5 && (await page.evaluate(() => activeWord())) !== 'school'; i++)
    await page.click('#backWord')
  assert.equal(await page.evaluate(() => activeWord()), 'school')

  if (process.env.DEMO_SHOTS)
    await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, 'steps' + width + '.png') })
  const boxes = await page.evaluate(() =>
    ['bookTitle', 'backWord', 'nextVisit', 'closeBook'].map((id) => byId(id).getBoundingClientRect().toJSON()),
  )
  for (let i = 1; i < boxes.length; i++) assert.ok(boxes[i].left >= boxes[i - 1].right, 'title bar overlaps')
  assert.ok(boxes.at(-1).right <= width)
  assert.ok(boxes[0].height < 40, 'the title stays on one line')
  assert.ok(await page.evaluate(() => byId('closeBook').scrollWidth <= byId('closeBook').clientWidth))
  if (width < 700) assert.ok(boxes[1].width >= 40 && boxes[1].height >= 40, 'large enough to touch')

  // Clearing the history clears this too, and undo brings it back.
  await page.click('#recent')
  await page.click('#clearRecent')
  assert.equal(await page.isEnabled('#backWord'), false)
  await page.click('#undoClear')
  assert.ok(await page.evaluate(() => visits.length > 3))
  assert.deepEqual(errors, [])
  await context.close()
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  await Promise.all([test(browser, 1200, 680), test(browser, 360, 740), steps(browser, 1200, 680), steps(browser, 360, 740)])
  await browser.close()
  console.log('dictionary-recent: ok')
}
run().catch((error) => {
  console.error(error)
  process.exit(1)
})
