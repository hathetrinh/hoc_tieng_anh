// "Nói" on the writing page. A stand-in worker answers, so no model is needed.
// Build first: NANO_MODEL=any-file DICTATION_MODEL=any-file python3 scripts/package_site.py
// With REAL_VOICE=some.wav (and the real DICTATION_MODEL) the real engine also writes down that recording.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')

const fakeWorker = `
const channel = new BroadcastChannel('test')
let answer = 'She go to school.'
channel.onmessage = ({ data }) => (answer = data)
onmessage = async ({ data }) => {
  if (data.type === 'load') {
    if (answer === 'broken') return postMessage({ type: 'error', message: 'no' })
    postMessage({ type: 'progress', done: 0.25 })
    await (await caches.open(data.store)).put(data.url, new Response('model'))
    return postMessage({ type: 'ready' })
  }
  if (answer === null) return postMessage({ type: 'error', id: data.id, message: 'no' })
  postMessage({ type: 'written', id: data.id, text: answer })
}`
async function open(args, base, { fake = true, width = 1280 } = {}) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...args] })
  const context = await browser.newContext({ viewport: { width, height: 800 } })
  if (fake) await context.route('**/dictation/worker.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fakeWorker }))
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('request', (r) => !/^(blob|data):/.test(r.url()) && !r.url().startsWith(base) && page.errors.push(r.url()))
  await page.addInitScript(() => {
    window.channel = new BroadcastChannel('test')
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (x) => {
      if (window.refuse) throw new DOMException('', 'NotAllowedError')
      return (window.stream = await ask(x))
    }
  })
  await page.goto(base + '/self-study.html')
  await page.click('#grammar')
  return { browser, page }
}
const label = (page, text) => page.locator('#dictate', { hasText: text }).waitFor()
const says = (page, text) => page.locator('#dictation p', { hasText: text }).waitFor()
const micOff = (page) => page.waitForFunction(() => window.stream.getTracks().every((x) => x.readyState === 'ended'))
async function speak(page) {
  await page.click('#dictate')
  await says(page, 'Đang nghe')
  await page.waitForTimeout(300)
  await page.click('#dictate')
}

async function flow(base, width) {
  const { browser, page } = await open([], base, { width })
  try {
    await label(page, 'tải')
    await page.evaluate(() => channel.postMessage('ignored before the worker opens'))
    await page.click('#dictate')
    await says(page, 'Xong.')
    await page.fill('#sentence', 'My old text')
    await speak(page)
    await says(page, 'có thể nghe nhầm')
    assert.equal(await page.inputValue('#sentence'), 'She go to school.')
    assert.equal(await page.innerText('#feedback'), '', 'Nothing is checked before the learner asks')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'sentence')
    await micOff(page)
    await page.click('#undoLine')
    assert.equal(await page.inputValue('#sentence'), 'My old text')

    for (const [answer, message] of [['', 'Chưa nghe ra'], [null, 'Chưa chép được']]) {
      await page.evaluate((x) => channel.postMessage(x), answer)
      await speak(page)
      await says(page, message)
      assert.equal(await page.inputValue('#sentence'), 'My old text')
    }
    // Leaving turns the microphone off and changes nothing.
    await page.click('#dictate')
    await says(page, 'Đang nghe')
    await page.click('#homeTab')
    await micOff(page)
    await page.click('#grammar')
    await label(page, '● Nói')
    assert.equal(await page.inputValue('#sentence'), 'My old text')

    await page.evaluate(() => (window.refuse = true))
    await page.click('#dictate')
    await says(page, 'Chưa được dùng micro')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: 'dist/screens/dictation-' + width + '.png' })

    await page.reload()
    await page.click('#grammar')
    await page.getByText('Xóa phần nghe khỏi máy').click()
    await label(page, 'tải')
    assert.equal(await page.evaluate(() => caches.has('daylish-dictation')), false)
    assert.deepEqual(page.errors, [])
  } finally {
    await browser.close()
  }
}
async function real(base) {
  const { browser, page } = await open(['--use-file-for-fake-audio-capture=' + process.env.REAL_VOICE], base, { fake: false })
  try {
    await page.click('#dictate')
    await says(page, 'Xong.')
    await page.click('#dictate')
    await says(page, 'Đang nghe')
    await page.waitForTimeout(5000)
    const from = Date.now()
    await page.click('#dictate')
    await says(page, 'có thể nghe nhầm')
    console.log('real engine:', await page.inputValue('#sentence'), Date.now() - from, 'ms')
    assert.deepEqual(page.errors, [])
  } finally {
    await browser.close()
  }
}
;(async () => {
  require('node:fs').mkdirSync('dist/screens', { recursive: true })
  const server = await serve()
  const base = 'http://127.0.0.1:' + server.address().port
  try {
    await Promise.all([flow(base, 360), flow(base, 1280), ...(process.env.REAL_VOICE ? [real(base)] : [])])
    console.log('dictation: ok')
  } finally {
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
