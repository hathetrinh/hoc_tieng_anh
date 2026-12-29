// "Giao tiếp": the learner reads a reply aloud, the speech model tells which, and the talk goes on.
// Build first: NANO_MODEL=any-file SPEECH_MODEL=any-file python3 scripts/package_site.py
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { serve } = require('./nano-server.cjs')
const places = require('../assets/tutor/talks.json')

async function open(browser, site, { width = 1366, model = true, deny = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height: width > 2000 ? 1216 : 768 } })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.addInitScript((deny) => {
    window.played = []
    window.streams = []
    HTMLMediaElement.prototype.play = async function () {
      played.push(this.src)
    }
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    navigator.mediaDevices.getUserMedia = async (options) => {
      if (deny) throw new DOMException('no', 'NotAllowedError')
      const stream = await real(options)
      streams.push(stream)
      return stream
    }
  }, deny)
  await page.goto(site + 'self-study.html')
  // A model that hears what the test says.
  await page.evaluate((model) => {
    speechSaved = async () => model
    openSpeech = () => ({ ready: Promise.resolve(), hear: async () => window.heard, close: () => (window.modelClosed = true) })
  }, model)
  await page.evaluate(() => openExtra('conversation'))
  return page
}
const sounds = (reply) => reply.sounds.split(' ').flatMap((word) => word.split('_').map((x) => x.replace('?', '').split('/')[0]))
async function speak(page, heard) {
  await page.evaluate((x) => (window.heard = x), heard)
  await page.keyboard.press('Backspace')
  await page.waitForSelector('.talkMic.recording')
  await page.waitForTimeout(150)
  await page.keyboard.press('Backspace')
}
const status = (page, text) => page.waitForFunction((text) => document.querySelector('.talkStatus')?.textContent.includes(text), text)
const bubbles = (page) => page.locator('.talkBubble').count()
async function shot(page, name) {
  if (process.env.DEMO_SHOTS) await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, name + page.viewportSize().width + '.png') })
  assert.ok(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth), name + ' overflow')
}

async function aloud(browser, site, width) {
  const page = await open(browser, site, { width })
  assert.equal(await page.locator('.talkPlaces .choice').count(), 6)
  await shot(page, 'talk-hub')
  await page.keyboard.press('1')
  await page.waitForSelector('.talkMic:not([hidden])')
  assert.equal(await page.evaluate(() => played.length), 1) // Sam speaks first.
  const place = places[0]
  const [turn] = place.turns

  // Unclear or silent recordings change nothing. The wrong reply is explained and can be tried again.
  await speak(page, null)
  await status(page, 'Chưa nghe thấy tiếng nói')
  await speak(page, ['u', 'ʒ', 'u', 'ʒ', 'u', 'ʒ'])
  await status(page, 'Chưa rõ bạn đọc câu nào')
  await page.getByText('Nghe lại giọng bạn').click()
  assert.match(await page.evaluate(() => played.at(-1)), /^blob:/)
  assert.equal(await bubbles(page), 1)
  const misfit = turn.replies.find((x) => x.why)
  await speak(page, sounds(misfit))
  await status(page, 'Chưa hợp')
  assert.match(await page.textContent('.choice.wrong'), new RegExp(misfit.en.slice(0, 8)))
  await shot(page, 'talk-miss')
  await speak(page, sounds(misfit))
  await status(page, 'Bạn vừa đọc lại câu')
  for (const [i, { replies }] of place.turns.entries()) {
    const heard = sounds(replies.find((x) => !x.why))
    // "Good morning! Nice to be here." with the m of "morning" missing.
    if (!i) heard.splice(heard.indexOf('m'), 1)
    await speak(page, heard)
    await page.waitForFunction((n) => document.querySelectorAll('.talkBubble').length === n, 2 * i + 3)
    if (i === 2) await shot(page, 'talk')
  }
  // The word is marked where it was said, and comes back at the end with its sample.
  assert.deepEqual(await page.locator('.unclearWord').allTextContents(), ['morning'])
  const scores = await page.locator('.talkHeard b').allTextContents()
  assert.equal(scores[0], 'Nghe rõ 5 / 6 từ')
  assert.ok(scores.slice(1).every((x) => x.startsWith('✓')), scores.join())
  assert.match(await page.textContent('.talkHeard'), /“morning” nghe chưa rõ âm “m”/)
  assert.equal(await page.textContent('.talkAgain mark'), 'morning')
  // The learner's own voice beside the sample, and in the whole conversation.
  assert.equal(await page.locator('.talkBubble.mine', { hasText: 'Giọng bạn' }).count(), 5)
  const last = () => page.evaluate(() => played.at(-1))
  await page.locator('.talkAgain button', { hasText: 'Giọng bạn' }).click()
  const voice = await last()
  assert.match(voice, /^blob:/)
  await page.locator('.talkAgain button', { hasText: 'Nghe mẫu' }).click()
  assert.match(await last(), /audio\/toeic/)
  await page.getByText('Nghe cả cuộc trò chuyện').click()
  assert.match(await last(), /audio\/toeic/)
  await page.evaluate(() => current.clip.dispatchEvent(new Event('ended')))
  await page.waitForFunction((voice) => played.at(-1) === voice, voice)
  // Each reply is in the conversation, and the microphone is off between replies.
  assert.match(await page.textContent('.talkThread'), /Nice to be here[^]*new sales assistant[^]*front door at noon/)
  assert.ok(await page.evaluate(() => streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended'))))
  assert.match(await page.textContent('.coursePanel:not(.talkThread)'), /lần đầu: 4 \/ 5[^]*giọng của bạn: 5 \/ 5/)
  await shot(page, 'talk-end')
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.talk.' + profile)))
  assert.deepEqual(await saved(), { coworker: [4, 5, 0] })

  // The second time only the meaning shows, and the old recordings are gone.
  await page.locator('.primary', { hasText: 'Nói lại' }).click()
  assert.equal(await page.evaluate((x) => fetch(x).then(() => 'kept', () => 'gone'), voice), 'gone')
  assert.doesNotMatch(await page.textContent('.courseChoices'), /Good morning|Thanks/)
  assert.equal(await page.locator('.talkSamples button').count(), 0)
  for (const [i, { replies }] of place.turns.entries()) {
    await speak(page, sounds(replies.find((x) => !x.why)))
    await page.waitForFunction((n) => document.querySelectorAll('.talkBubble').length === n, 2 * i + 3)
  }
  assert.deepEqual(await saved(), { coworker: [5, 5, 5] })
  assert.doesNotMatch(JSON.stringify(await saved()), /Good|morning/) // Counts only.
  await page.getByText('Tình huống khác').click()
  assert.match(await page.textContent('.talkPlaces'), /✓ Đồng nghiệp mới/)

  // Leaving while recording turns the microphone off and closes the model.
  await page.keyboard.press('2')
  await page.keyboard.press('r')
  await page.waitForSelector('.talkMic.recording')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => window.modelClosed && streams.every((s) => s.getTracks().every((t) => t.readyState === 'ended')))
  assert.deepEqual(page.errors, [])
  await page.close()
}

// Without the model or the microphone every conversation can still be finished.
async function chosen(browser, site) {
  const page = await open(browser, site, { model: false })
  for (const [n, place] of places.entries()) {
    await page.keyboard.press(String(n + 1))
    assert.ok(await page.locator('.talkMic').isHidden())
    for (const { replies } of place.turns) {
      const fits = replies.filter((x) => !x.why).map((x) => x.en)
      const shown = await page.locator('.courseChoices .choice span').allTextContents()
      await page.keyboard.press(String(shown.findIndex((x) => fits.includes(x)) + 1))
    }
    assert.equal(await page.locator('.talkHeard').count(), 0) // Nothing was heard, so nothing is scored.
    assert.match(await page.textContent('#extra'), /nói trọn cuộc trò chuyện[^]*Lần tới/)
    await page.getByText('Tình huống khác').click()
  }
  assert.deepEqual(page.errors, [])
  await page.close()
}
async function refused(browser, site) {
  const page = await open(browser, site, { deny: true })
  await page.keyboard.press('1')
  await page.waitForSelector('.talkMic:not([hidden])')
  await page.keyboard.press('r')
  await status(page, 'Chưa được dùng micro')
  assert.ok(await page.locator('.talkMic').isEnabled())
  assert.deepEqual(page.errors, [])
  await page.close()
}

;(async () => {
  const [server, browser] = await Promise.all([
    serve(),
    chromium.launch({ channel: 'chrome', args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] }),
  ])
  try {
    const site = 'http://127.0.0.1:' + server.address().port + '/'
    await Promise.all([aloud(browser, site, 1366), aloud(browser, site, 2520), chosen(browser, site), refused(browser, site)])
    console.log('talk ok')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
