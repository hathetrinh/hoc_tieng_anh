// "Luyện đọc": hear the sample, record, compare. The recording never leaves the page.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

// SITE tests a served copy, which the build with Nano needs.
const site = process.env.SITE ?? pathToFileURL(resolve('dist/daylish')).href + '/'
const rows = require('../assets/tutor/read-aloud.json')

async function open(browser, width, { deny = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height: 740 } })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()))
  page.on('request', (r) => !/^(blob|data):/.test(r.url()) && !r.url().startsWith(site) && page.errors.push(r.url()))
  await page.addInitScript((deny) => {
    window.played = []
    window.streams = []
    HTMLMediaElement.prototype.play = async function () {
      played.push(this.src.startsWith('blob:') ? 'own' : this.src.split('/').pop())
      window.clip = this
    }
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (options) => {
      if (deny) throw new DOMException('no', 'NotAllowedError')
      if (window.slowPrompt) await new Promise((r) => (window.allow = r))
      const stream = await real(options)
      streams.push(stream)
      return stream
    }
  }, deny)
  await page.goto(site + 'self-study.html')
  await page.evaluate(() => document.activeElement.blur())
  await page.keyboard.press('7')
  await page.waitForSelector('#extra[open] .readLine')
  return page
}
const live = (page) =>
  page.evaluate(() => streams.flatMap((s) => s.getTracks()).filter((t) => t.readyState === 'live').length)
const button = (page, name) => page.locator('#extra button', { hasText: name })
const own = (page) => page.locator('#extra [data-key=g]')

async function flow(browser, width) {
  const page = await open(browser, width)
  const press = (key) => page.keyboard.press(key)
  assert.equal(await page.textContent('#extraTitle'), 'Luyện đọc')
  assert.equal(await page.textContent('.readLine'), rows[0].en)
  assert.match(await page.textContent('#extra'), /1 \/ 30/)
  assert.equal(await own(page).isVisible(), false)

  await press('Alt+l')
  assert.match((await page.evaluate(() => played)).at(-1), /^us-[0-9a-f]{8}\.mp3$/)

  // Recording stops the sample and locks the other buttons.
  await press('Alt+r')
  await button(page, 'Dừng').waitFor()
  assert.equal(await page.evaluate(() => clip.paused), true)
  assert.equal(await button(page, 'Nghe mẫu').isDisabled(), true)
  assert.equal(await live(page), 1)
  await page.waitForTimeout(400)
  await press('Backspace')
  await own(page).waitFor()
  assert.equal(await live(page), 0)
  assert.equal(await page.evaluate(() => document.activeElement.textContent.includes('Thu lại')), true)
  await press('g')
  assert.equal((await page.evaluate(() => played)).at(-1), 'own')
  if (process.env.DEMO_SHOTS)
    await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, 'read' + width + '.png') })
  assert.equal(await page.locator('.readKeys').isVisible(), width > 700)
  assert.ok(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth), 'overflow')

  // The next sentence drops the recording, and the place is kept without any result.
  await press('n')
  assert.equal(await page.textContent('.readLine'), rows[1].en)
  assert.equal(await own(page).isVisible(), false)
  await press('Escape')
  const stored = await page.evaluate(() => JSON.stringify(localStorage))
  assert.doesNotMatch(stored, /blob|completed/)
  await page.reload()
  await page.evaluate(() => document.activeElement.blur())
  await press('Alt+7')
  assert.equal(await page.textContent('.readLine'), rows[1].en)

  // Leaving while recording, or while the browser asks for the microphone, turns it off.
  await press('r')
  await button(page, 'Dừng').waitFor()
  await press('Escape')
  await page.waitForFunction(() => streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')))
  await press('7')
  await page.evaluate(() => (window.slowPrompt = true))
  await press('r')
  await page.waitForFunction(() => window.allow)
  await press('Escape')
  await page.evaluate(() => allow())
  await page.waitForFunction(() => streams.length === 2)
  await page.waitForFunction(() => streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')))

  // It fills the window like a page, so the browser's Back button leaves it and not the site.
  await page.evaluate(() => (window.slowPrompt = false))
  await press('7')
  assert.ok(await page.evaluate(() => extra.offsetWidth === innerWidth && extra.offsetHeight === innerHeight))
  await page.goBack()
  await page.waitForFunction(() => !extra.open && !history.state)
  assert.ok(page.url().endsWith('self-study.html'))
  // Opening and closing quickly stays in the app and does not pile up steps.
  await press('7')
  const steps = await page.evaluate(() => history.length)
  for (let i = 0; i < 4; i++) {
    await press('Escape')
    await press('7')
  }
  assert.equal(await page.evaluate(() => extra.open && history.length), steps)
  await press('Escape')

  // The last sentence leads back to the first.
  await page.evaluate(() => {
    window.slowPrompt = false
    localStorage.setItem(readKey, '29')
  })
  await press('7')
  assert.equal(await page.textContent('.readLine'), rows[29].en)
  await press('n')
  assert.equal(await page.textContent('.readLine'), rows[0].en)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function refused(browser) {
  const page = await open(browser, 1280, { deny: true })
  await page.keyboard.press('r')
  await page.waitForFunction(() => /Chưa được dùng micro/.test(extra.textContent))
  // The sample and the next sentence still work.
  assert.equal(await button(page, 'Nghe mẫu').isDisabled(), false)
  await page.keyboard.press('n')
  assert.equal(await page.textContent('.readLine'), rows[1].en)
  assert.doesNotMatch(await page.textContent('#extra'), /Chưa được dùng micro/)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function run() {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  })
  await Promise.all([flow(browser, 1280), flow(browser, 360), refused(browser)])
  await browser.close()
  console.log('read-aloud: ok')
}
run().catch((error) => {
  console.error(error)
  process.exit(1)
})
