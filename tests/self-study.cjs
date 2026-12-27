const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function test(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 740 } })
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (request) => {
    if (request.url().startsWith('http')) errors.push(request.url())
  })
  await page.addInitScript(() => {
    speechSynthesis.speak = (speech) => {
      window.lastSpeech = speech
    }
    speechSynthesis.cancel = () => {}
  })
  await page.goto(pathToFileURL(resolve('dist/daylish/index.html')).href)
  await page.waitForSelector('nav button')
  if (process.env.DEMO_SHOTS)
    await page.screenshot({
      path: resolve(process.env.DEMO_SHOTS, 'home' + width + '.png'),
    })
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  await page.click('nav button:nth-child(2)')
  await page.click('.study-link')
  await page.waitForSelector('#sentence')
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  assert.equal(await page.evaluate(() => window.lastSpeech), undefined)
  await page.fill('#sentence', ' I  go   to school yesterday. ')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Meta+Enter')
  assert.equal(
    await page.evaluate(() =>
      field.value.slice(field.selectionStart, field.selectionEnd),
    ),
    'go',
  )
  await page.keyboard.type('went')
  await page.keyboard.press('Enter')
  await page.click('#feedback .listen')
  assert.equal(
    await page.evaluate(() => window.lastSpeech.text),
    'I went to school yesterday.',
  )
  await page.getByText('Kết thúc', { exact: true }).click()
  await page.click('#openBook')
  await page.fill('#query', 'light')
  await page.click('#saveWord')
  await page.keyboard.press('Escape')
  await page.click('#voice')
  await page.fill('#passage', 'My first lesson')
  await page.selectOption('#accent', 'en-GB')
  await page.click('#play')
  assert.equal(await page.evaluate(() => window.lastSpeech.lang), 'en-GB')
  await page.click('.home-link')
  await page.waitForSelector('nav button')
  assert.equal(await page.innerText('nav .active'), 'Lộ trình')
  await page.click('.study-link')
  await page.waitForSelector('#passage')
  assert.equal(await page.inputValue('#passage'), 'My first lesson')
  assert.equal(await page.inputValue('#accent'), 'en-GB')
  await page.click('#grammar')
  assert.match(await page.innerText('.recap'), /1 \/ 3/)
  assert.equal(
    await page.inputValue('#sentence'),
    ' I  went   to school yesterday. ',
  )
  await page.click('#feedback .primary')
  await page.fill('#sentence', 'I  drank water yesterday.')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Meta+Enter')
  await page.fill('#sentence', 'I studied English yesterday.')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Meta+Enter')
  await page.reload()
  assert.match(await page.innerText('.recap'), /3 \/ 3/)
  await page.click('#question .word:last-child')
  await page.click('#quick .listen')
  await page.evaluate(() => window.lastSpeech.onerror())
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector('.quickStatus').getBoundingClientRect().top >=
        document.querySelector('#quick .primary').getBoundingClientRect()
          .bottom,
    ),
  )
  await page.keyboard.press('Escape')
  await page.keyboard.press('Meta+Shift+Enter')
  assert.equal(await page.textContent('#matches button'), 'light')
  assert.deepEqual(errors, [])
  await page.close()
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const width of [1200, 901, 768, 360, 320]) await test(browser, width)
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
