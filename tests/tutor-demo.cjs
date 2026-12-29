const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function test(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 360, height: 740 }
      : { width: 1200, height: 680 },
    isMobile: mobile,
    hasTouch: mobile,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith('file:')) errors.push(r.url())
  })
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v7.html')).href)
  const key = (k) => page.keyboard.press(k)
  const click = (selector) =>
    mobile ? page.tap(selector) : page.click(selector)
  const shot = async (name) => {
    if (process.env.DEMO_SHOTS)
      await page.screenshot({
        path: resolve(process.env.DEMO_SHOTS, name + Number(mobile) + '.png'),
      })
  }
  await shot('lesson')
  await key('Meta+Enter')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'sentence')
  await key('Meta+Shift+Enter')
  assert.equal(await page.getAttribute('#saved', 'aria-pressed'), 'true')
  assert.ok(await page.isVisible('#feedback .old'))
  await key('Escape')
  await page.focus('#check')
  await page.evaluate(() =>
    document.querySelector('#check').dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        metaKey: true,
        isComposing: true,
        bubbles: true,
      }),
    ),
  )
  assert.equal(await page.evaluate(() => document.activeElement.id), 'check')
  await page.reload()
  await click('#question .word:last-child')
  await shot('peek')
  await click('#quick > button:first-of-type')
  const meaning = await page.textContent('#quick .meaning')
  if (mobile) await click('#quick .primary')
  else await key('Meta+k')
  assert.equal(await page.textContent('#entry .meaning'), meaning)
  await key('Escape')
  await page.focus('#sentence')
  await page.evaluate(() =>
    document.querySelector('#sentence').setSelectionRange(4, 4),
  )
  await key('F2')
  assert.equal(await page.textContent('#quick strong'), 'go')
  await key('Escape')
  await key('Meta+k')
  await page.fill('#query', 'light')
  await key('Enter')
  await key('ArrowRight')
  await key('Meta+Enter')
  await key('Meta+Shift+Enter')
  await key('Meta+Shift+Enter')
  assert.equal(await page.inputValue('#query'), 'light')
  assert.equal(await page.textContent('#entry .meaning'), 'nhẹ')
  await shot('book')
  await key('Meta+Shift+Enter')
  await key('Meta+Enter')
  assert.match(await page.textContent('#entry'), /Chưa lưu/)
  await key('Meta+k')
  await key('Escape')
  assert.deepEqual(
    await page.evaluate(() => [
      document.activeElement.id,
      document.activeElement.selectionStart,
    ]),
    ['sentence', 4],
  )
  await key('Meta+Shift+Enter')
  await page.fill('#query', 'light')
  await key('Escape')
  await click('#question .word:last-child')
  await click('#quick .primary')
  await key('Meta+Enter')
  await key('Meta+Shift+Enter')
  assert.match(await page.innerText('#entry'), /1 từ đã lưu/)
  await click('.clearFilter')
  assert.match(await page.innerText('#entry'), /yesterday/)
  await key('Escape')
  await click('#voice')
  await page.fill('#passage', 'My draft')
  await click('#lessonText')
  await page.fill('#passage', 'Edited lesson')
  await click('#grammar')
  await click('#preview')
  await page.selectOption('#historyText', { index: 0 })
  assert.equal(await page.inputValue('#passage'), 'Edited lesson')
  await click('#draftText')
  assert.equal(await page.inputValue('#passage'), 'My draft')
  await click('#play')
  assert.ok(await page.isVisible('#playback'))
  await click('#play')
  assert.ok(await page.isHidden('#playback'))
  await click('#grammar')
  for (const [before, after] of [
    ['go', 'went'],
    ['drink', 'drank'],
    ['study', 'studied'],
  ]) {
    if (mobile) await click('#feedback .primary')
    else await key('Meta+Enter')
    const selection = await page.evaluate(() => {
      const el = document.activeElement
      return el.value.slice(el.selectionStart, el.selectionEnd)
    })
    assert.equal(selection, before)
    const wrong = before + 'ed'
    await page.keyboard.type(wrong)
    await key('Enter')
    assert.equal(await page.textContent('.fix del'), wrong)
    if (mobile) await click('#feedback .primary')
    else await key('Meta+Enter')
    await page.keyboard.type(after)
    await key('Enter')
    assert.ok(await page.isVisible('#feedback .good'))
    if (after === 'went' && !mobile) {
      await key('Tab')
      assert.equal(
        await page.evaluate(() => document.activeElement.innerText),
        'Kết thúc',
      )
      await key('Enter')
      assert.match(await page.innerText('.recap'), /1 \/ 3/)
    }
    if (after !== 'studied') {
      if (mobile) await click('#feedback .primary')
      else await key('Control+Enter')
    }
  }
  await key('Meta+Enter')
  await key('Meta+Enter')
  assert.equal(await page.locator('.pair').count(), 3)
  await shot('summary')
  await click('.restart')
  assert.equal(await page.inputValue('#sentence'), 'I go to school yesterday.')
  await key('Meta+k')
  const overflow = await page.evaluate(() => {
    const issues = []
    for (const word of Object.keys(words)) {
      lookup(word)
      words[word].senses.forEach((_, i) => {
        if (i) changeSense(1)
        if (
          book.scrollWidth > book.clientWidth ||
          book.scrollHeight > book.clientHeight
        )
          issues.push([word, i, book.scrollHeight - book.clientHeight])
      })
    }
    return issues
  })
  console.log(mobile ? 'Mobile' : 'Desktop', overflow)
  assert.deepEqual(overflow, [])
  assert.deepEqual(errors, [])
  await page.close()
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await test(browser, false)
    await test(browser, true)
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
