const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')

async function test(browser, width) {
  const server = await serve()
  const site = `http://127.0.0.1:${server.address().port}/`
  const page = await browser.newPage({ viewport: { width, height: 740 } })
  page.setDefaultTimeout(5000)
  page.setDefaultNavigationTimeout(15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  // Someone who used the old test page has its worker and saved words.
  await page.goto(site + 'nano/licenses.txt')
  await page.evaluate(() => caches.open('daylish-nano-old'))
  // The old address leads to the course page and clears what it had saved.
  await page.goto(site + 'nano/')
  await page.waitForURL(site + 'self-study.html')
  assert.deepEqual(await page.evaluate(() => caches.keys()), [])
  const entry = () => page.textContent('#entry')
  const shot = (name) =>
    process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}-${width}.png` })

  // The short list says that it is only the start of the dictionary.
  await page.click('#openBook')
  assert.match(await page.textContent('#position'), /^Từ cơ bản 1\/\d+$/)
  assert(await page.isVisible('#moreWords'))
  await shot('list')
  // Related words are shown with their part of speech and open with a click.
  await page.fill('#query', 'negotiate')
  await page.waitForSelector('#entry .family button')
  assert.doesNotMatch(await page.textContent('#position'), /cơ bản/)
  assert(!(await page.isVisible('#moreWords')))
  const group = (part) => page.locator('#entry .family', { hasText: part }).textContent()
  assert.match(await group('Danh từ'), /negotiation/)
  await shot('family')
  await page.click('#entry .family button')
  await page.waitForFunction(() => activeWord() === 'negotiation')
  assert.match(await group('Động từ'), /negotiate/)
  // A lesson word opened from the list loads its family by itself.
  await page.evaluate(() => lookup('happy'))
  await page.waitForSelector('#entry .family button:has-text("happiness")')
  assert.match(await entry(), /happiness/)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.keyboard.press('Escape')

  // Turning Nano on saves the dictionary; then it opens with the server gone.
  await page.evaluate(() => startNano())
  await page.waitForFunction(() => /Mất mạng vẫn tra/.test(nanoText.textContent), null, { timeout: 20000 })
  server.closeAllConnections()
  await new Promise((done) => server.close(done))
  await page.reload()
  // Only this page is kept, so the course itself is never served from an old copy.
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).scope), site + 'self-study.html')
  await page.click('#openBook')
  for (const [word, meaning] of [['umbrella', /dù/], ['zebra', /ngựa/i]]) {
    await page.fill('#query', word)
    await page.waitForFunction((x) => activeWord() === x, word)
    assert.match(await entry(), meaning)
  }
  await page.keyboard.press('Escape')
  // Removing Nano also gives back the space the dictionary took.
  await page.evaluate(() => removeNano())
  assert.deepEqual(await page.evaluate(() => caches.keys()), [])
  assert.deepEqual(errors, [])
  await page.close()
  console.log(width, 'OK')
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await Promise.all([1366, 360].map((width) => test(browser, width)))
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
