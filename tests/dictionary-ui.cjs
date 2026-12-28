// Layout and navigation of the dictionary in the published self-study page.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function test(browser, width, height) {
  const phone = width <= 700
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = pathToFileURL(resolve('dist/daylish/self-study.html')).href
  await page.goto(url + '#dictionary', { timeout: 20000 })
  await page.waitForSelector('#book[open]')
  const search = async (text) => {
    await page.fill('#query', text)
    await page.waitForFunction(() => !needsLoad(search.value))
    await page.waitForFunction(() => !/Đang mở/.test(entry.textContent))
    await page.waitForTimeout(50)
  }
  const word = () => page.evaluate(() => activeWord())
  const inView = (selector) =>
    page.evaluate((s) => {
      const box = document.querySelector(s).getBoundingClientRect()
      const frame = book.getBoundingClientRect()
      return box.top >= frame.top && box.bottom <= frame.bottom + 1
    }, selector)
  const shot = async (name) => {
    if (process.env.DEMO_SHOTS)
      await page.screenshot({
        path: resolve(process.env.DEMO_SHOTS, 'dict-' + name + width + '.png'),
      })
    const wide = await page.evaluate(() =>
      [book, entry, entry.parentElement].some(
        (x) => x.scrollWidth > x.clientWidth,
      ),
    )
    assert(!wide, name + ' overflow')
  }

  // Any layer on the title would cover the top of the search box's focus ring.
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.querySelector('.book-head')).zIndex,
    ),
    'auto',
  )

  // A lesson word also offers the meanings of the full dictionary.
  await search('bank')
  assert.equal(await page.textContent('#entry .meaning'), 'ngân hàng')
  await page.click('#fullMeanings')
  assert.match(await page.textContent('#entry'), /Bờ \(sông/)
  assert.match(await page.textContent('#entry'), /Wiktionary.*CC BY-SA/)
  await shot('bank')

  // Typing shows several matches on a phone; choosing one folds the list.
  await search('lig')
  const rows = () => page.locator('#matches button').count()
  assert.equal(await rows(), phone ? 4 : 6)
  await shot('typing')
  await page.click('#matches button:nth-child(2)')
  assert.equal(await word(), 'lights')
  assert.equal(await rows(), phone ? 1 : 6)

  // The search box and the key hints stay in view beside a long entry.
  await search('set')
  await page.keyboard.press('Enter')
  await page.click('#entry button:text("Xem thêm")')
  await page.evaluate(() => {
    for (const x of [book, entry.parentElement, entry]) x.scrollTop = 9999
  })
  assert(await inView('#query'), 'search box')
  if (!phone) assert(await inView('#book footer'), 'key hints')
  await shot('long')
  await search('light')
  assert.equal(
    await page.evaluate(() => entry.scrollTop + entry.parentElement.scrollTop),
    0,
  )
  if (height === 768)
    assert(
      await page.evaluate(() => entry.scrollHeight <= entry.clientHeight),
      'light fits a laptop',
    )

  // Following related words keeps a way back to the word and sense.
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.click('#entry .family button:has-text("lighter")')
  await page.waitForFunction(() => activeWord() === 'lighter')
  await page.click('#entry .family button:has-text("enlighten")')
  await page.waitForFunction(() => activeWord()?.startsWith('enlighten'))
  await shot('back')
  await page.click('#backWord')
  assert.equal(await word(), 'lighter')
  await page.click('#backWord')
  assert.equal(await word(), 'light')
  assert.equal(await page.inputValue('#query'), 'light')
  assert.equal(await page.textContent('#entry .meaning'), 'nhẹ')
  assert.equal(await page.locator('#backWord').count(), 0)
  // Synonyms work the same way, and a new search forgets the trail.
  await search('happy')
  await page.click('#entry .relations button:text-is("glad")')
  await page.waitForFunction(() => activeWord() === 'glad')
  assert.equal(await page.textContent('#backWord'), '← happy')
  await search('glad')
  assert.equal(await page.locator('#backWord').count(), 0)

  // Chips that wrap stay beside their label.
  await search('light')
  const edges = await page.evaluate(() => ({
    label: document.querySelector('.family b').getBoundingClientRect().right,
    chips: [...document.querySelectorAll('.family button')].map(
      (x) => x.getBoundingClientRect().left,
    ),
  }))
  assert(edges.chips.every((x) => x >= edges.label))
  await shot('light')

  // Enter opens the first suggestion for a misspelled word.
  await search('umbrela')
  assert.match(await page.textContent('#mode'), /Mở gợi ý/)
  assert(await page.isVisible('#entry button:text("Xóa ô tìm")'))
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => activeWord() === 'umbrella')
  assert.match(await page.textContent('#mode'), /Xem nghĩa/)

  // Tabs with the same part of speech say which meaning they hold.
  await search('table')
  const tabs = await page.locator('.switcher button').allTextContents()
  assert.match(tabs[0], /Danh từ: cái bàn/)
  await shot('table')
  assert.deepEqual(errors, [])
  await page.close()
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const sizes = [
      [1366, 768],
      [1200, 680],
      [768, 1024],
      [360, 740],
      [320, 568],
    ]
    // Two at a time: quicker, without starving a page while it loads.
    const next = async () => {
      for (let size; (size = sizes.shift()); ) await test(browser, ...size)
    }
    await Promise.all([next(), next()])
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
