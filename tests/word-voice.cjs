// The dictionary plays a recording for common words and examples, and the device voice for the rest.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { readdirSync } = require('node:fs')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function run() {
  const site = resolve('dist/daylish')
  const files = readdirSync(resolve(site, 'audio/words'))
  assert.ok(files.length > 4500, files.length + ' recordings')
  assert.ok(files.every((x) => /^us-[a-z]+(-[a-z]+)*\.mp3$/.test(x)))

  const lines = readdirSync(resolve(site, 'audio/lines'))
  assert.ok(lines.length > 3000, lines.length + ' sentences')
  assert.ok(lines.every((x) => /^us-[0-9a-f]{8}\.mp3$/.test(x)))

  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    window.spoken = []
    window.ended = []
    speechSynthesis.speak = (speech) => {
      spoken.push(speech.text + ' ' + speech.lang)
      setTimeout(() => speech.onend())
    }
    speechSynthesis.cancel = () => {}
    const Real = window.Audio
    window.Audio = function (src) {
      const clip = new Real(src)
      window.clip = clip
      clip.addEventListener('ended', () => ended.push(src))
      return clip
    }
  })
  await page.goto(pathToFileURL(resolve(site, 'self-study.html')).href + '#dictionary')
  await page.waitForSelector('#book[open]')
  const open = async (text) => {
    await page.fill('#query', text)
    await page.waitForFunction(() => !needsLoad(search.value) && !/Đang mở/.test(entry.textContent))
  }
  const press = () => page.keyboard.press('Alt+l')
  const spoken = () => page.evaluate(() => spoken.splice(0))

  // The recording really plays to its end, and the button returns to normal.
  await open('Light')
  await press()
  await page.waitForFunction(() => ended.length === 1)
  assert.deepEqual(await page.evaluate(() => ended), ['audio/words/us-light.mp3'])
  assert.deepEqual(await spoken(), [])
  await page.waitForFunction(() => !/Dừng/.test(entry.textContent + quick.textContent))

  // So does the example sentence.
  await page.locator('.sample .listen').click()
  await page.waitForFunction(() => ended.length === 2)
  assert.match(await page.evaluate(() => ended[1]), /^audio\/lines\/us-[0-9a-f]{8}\.mp3$/)
  assert.deepEqual(await spoken(), [])
  // A sentence of one's own has no recording.
  assert.equal(await page.evaluate(() => recordingOf('My cat went to the moon.')), '')

  // A second press stops it, without the device voice taking over.
  await press()
  await press()
  await page.waitForTimeout(200)
  assert.equal(await page.evaluate(() => clip.paused), true)
  assert.deepEqual(await spoken(), [])

  // A rare word and the British voice use the device.
  await open('abacus')
  await press()
  assert.deepEqual(await spoken(), ['abacus en-US'])
  await open('light')
  await page.evaluate(() => (accent.value = 'en-GB'))
  await press()
  assert.deepEqual(await spoken(), ['light en-GB'])

  // So does a recording that cannot be loaded, and it is read only once.
  await page.evaluate(() => {
    accent.value = 'en-US'
    recordedWords.add('abacus')
  })
  await open('abacus')
  await press()
  await page.waitForFunction(() => spoken.length)
  await page.waitForTimeout(200)
  assert.deepEqual(await spoken(), ['abacus en-US'])

  assert.deepEqual(errors, [])
  await browser.close()
  console.log('word-voice: ok')
}
run().catch((error) => {
  console.error(error)
  process.exit(1)
})
