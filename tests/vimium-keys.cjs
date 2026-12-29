// The Vimium extension takes plain letters and digits before the page. Alt with the key must still work.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

// The keys Vimium 2 takes by default, outside text fields. On a Mac it reads Alt keys by position.
function vimium() {
  window.taken = []
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.target.matches?.('input,textarea,select')) return
      if (event.ctrlKey || event.metaKey || !event.isTrusted) return
      const key = event.altKey ? event.code.slice(-1).toLowerCase() : event.key
      if (!(event.altKey ? /^[fpm]$/ : /^[jkhlgGzdurRypP[\]ivVfF/nN*#oOTbB:HLKJ^<>Wtx X m`?1-9]$/).test(key)) return
      taken.push((event.altKey ? 'alt ' : '') + key)
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    true,
  )
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1200, height: 680 } })
  page.setDefaultTimeout(5000)
  page.setDefaultNavigationTimeout(20000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(vimium)
  await page.addInitScript(() => {
    window.spoken = []
    HTMLMediaElement.prototype.play = async function () {
      spoken.push(this.src.split('/').pop())
    }
  })
  await page.goto(pathToFileURL(resolve('dist/daylish/self-study.html')).href)
  const press = (key) => page.keyboard.press(key)
  const spoken = () => page.evaluate(() => window.spoken.splice(0))

  // Home: Vimium takes 4, Alt+4 opens the dictionary.
  await page.evaluate(() => document.activeElement.blur())
  await press('4')
  assert.equal(await page.evaluate(() => book.open), false)
  await press('Alt+4')
  await page.waitForSelector('#book[open]')

  await page.fill('#query', 'light')
  await page.waitForFunction(() => document.querySelector('#fullMeanings'))
  await press('Enter')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'entry')
  if (process.env.DEMO_SHOTS)
    await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, 'vimium.png') })
  assert.ok(await page.evaluate(() => book.scrollWidth <= book.clientWidth))
  await press('l')
  assert.deepEqual(await spoken(), [])
  await press('Alt+l')
  assert.deepEqual(await spoken(), ['us-light.mp3'])
  await press('Alt+v')
  assert.equal((await spoken()).length, 1)
  await press('Alt+s')
  assert.equal(await page.evaluate(() => favorites.includes('light')), true)
  await press('Alt+a')
  assert.match(await page.textContent('#entry .full'), /Lửa, tia lửa/)
  await press('Alt+1')
  await page.waitForFunction(() => activeWord() === 'illumination')
  await press('Backspace')
  assert.equal(await page.evaluate(() => activeWord()), 'light')

  // Back to the search box, where Alt works as well and types nothing.
  await press('Alt+/')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'query')
  await page.fill('#query', 'light')
  await press('Enter')
  await press('Meta+k')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'query')
  await page.fill('#query', 'light')
  await spoken()
  await press('Alt+v')
  assert.equal((await spoken()).length, 1)
  assert.equal(await page.inputValue('#query'), 'light')
  await press('Escape')

  // The listening lesson: R replays, T shows the transcript.
  await page.evaluate(() => document.activeElement.blur())
  await press('Alt+5')
  await page.waitForSelector('#extra[open]')
  await page.click('#listenWarmUp')
  const transcript = () =>
    page.evaluate(() => document.querySelector('#extra [aria-expanded]').getAttribute('aria-expanded'))
  assert.equal(await transcript(), 'false')
  await press('t')
  assert.equal(await transcript(), 'false')
  await press('Alt+t')
  assert.equal(await transcript(), 'true')
  await press('Escape')

  // A text field keeps Alt for typing.
  const kept = await page.evaluate(() => {
    startWriting()
    field.focus()
    return field.dispatchEvent(
      new KeyboardEvent('keydown', { key: '¡', code: 'Digit1', altKey: true, bubbles: true, cancelable: true }),
    )
  })
  assert.equal(kept, true)
  assert.deepEqual(await page.evaluate(() => taken), ['4', 'l', 't'])
  assert.deepEqual(errors, [])
  await browser.close()
  console.log('vimium-keys: ok')
}
run().catch((error) => {
  console.error(error)
  process.exit(1)
})
