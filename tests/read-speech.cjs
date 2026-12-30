// "Luyện đọc" with the optional speech model. A stand-in worker answers, so no model is needed.
// Build first: NANO_MODEL=any-file SPEECH_MODEL=any-file python3 scripts/package_site.py
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { readFileSync } = require('node:fs')
const { serve } = require('./nano-server.cjs')
const rows = require('../assets/tutor/read-aloud.json')

const box = vm.createContext({})
vm.runInContext(readFileSync('src/tutor/demo/pronounce.js', 'utf8') + ';this.pronounce = pronounce', box)
const { collapse, review } = box.pronounce
const plain = (value) => JSON.parse(JSON.stringify(value))
// What a perfect reading sounds like to the model.
const perfect = (row) => row.sounds.split(/[ _]/).map((x) => x.replace('?', '').split('/')[0])

function rules() {
  for (const row of rows) {
    assert.equal(row.sounds.split(' ').length, row.en.split(' ').length, row.en)
    assert.deepEqual(plain(review(row.sounds, perfect(row))), [], row.en)
  }
  assert.deepEqual(plain(collapse(['[PAD]', 's', 's', '|', 'i', '[PAD]', 'i', '[UNK]'])), ['s', 'i', 'i'])
  const heard = (text) => plain(review(rows[1].sounds, text.split(' ')))
  assert.deepEqual(heard('m aɪ m ə ð ɝ w ɝ k s æ t k u l'), [{ word: 4, sounds: ['s'] }])
  assert.deepEqual(heard('m aɪ m ə ð ɝ w ɝ k s æ t s ə k u l'), [{ word: 4, sounds: ['s+k'] }])
  const { compare, alone } = box.pronounce
  const bad = (text, word) => plain(compare(rows[1].sounds, text.split(' ')))[word].filter((x) => x.bad)
  assert.deepEqual(bad('m aɪ m ə ð ɝ w ɝ k s æ t k u l', 4), [{ want: 's', got: null, bad: true }])
  assert.deepEqual(bad('m aɪ m ə ð ɝ w ɝ k s æ t s ə k u l', 4), [{ want: null, got: 'ə', bad: true }])
  for (const row of rows) assert.ok(plain(compare(row.sounds, perfect(row))).flat().every((x) => !x.bad && x.want === x.got))
  // Recorded words that the model hears a little differently on their own.
  for (const [sounds, heard] of [['ɪ_n_k?_l_u_d?', 'ɪ ŋ k l u d'], ['ɑ_ɹ?_d_ɝ', 'ɑ ɹ ɾ ɝ'], ['aɪ_t/ɾ_ə_m', 'aɪ d ə m'], ['ɛ_v_ɹ_i', 'æ v ɝ i']])
    assert.deepEqual(plain(review(alone(sounds), heard.split(' '))), [], sounds)
  assert.deepEqual(plain(review(alone('θ_ɪ_ŋ?_k?'), 's ɪ ŋ k'.split(' '))), [{ word: 0, sounds: ['θ'] }])
  assert.equal(review(rows[1].sounds, 'ð ə b ə s'.split(' ')), null)
}

// Replaces speako/worker.js. The test sends it the sounds to answer with.
const fakeWorker = `
let answer = []
const channel = new BroadcastChannel('test')
let hold = false, held, finish
channel.onmessage = ({ data }) => {
  if (data.answer !== undefined) answer = data.answer
  if (data.finish) finish?.()
  if (data.hold !== undefined) { hold = data.hold; if (!hold) { held?.(); held = null } }
}
onmessage = async ({ data }) => {
  if (data.type === 'load') {
    // A first download waits for the test to see its progress, however slow the computer is.
    const seen = (await caches.match(data.url)) ? null : new Promise((r) => (finish = r))
    postMessage({ type: 'progress', done: 0.25 })
    await seen
    await (await caches.open(data.store)).put(data.url, new Response('model'))
    return postMessage({ type: 'ready' })
  }
  if (hold) await new Promise((r) => (held = r))
  if (answer === null) return postMessage({ type: 'error', id: data.id, message: 'no' })
  postMessage({ type: 'heard', id: data.id, frames: answer })
}`

async function open(browser, base, { worker = fakeWorker, ...options } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 740 }, ...options })
  await context.route('**/speako/worker.js', (route) =>
    worker ? route.fulfill({ contentType: 'text/javascript', body: worker }) : route.abort(),
  )
  const page = await context.newPage()
  page.setDefaultTimeout(6000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('request', (r) => !/^(blob|data):/.test(r.url()) && !r.url().startsWith(base) && page.errors.push(r.url()))
  // Playwright checks again on every frame, but Chrome may stop drawing a page behind others. Use a timer.
  const wait = page.waitForFunction.bind(page)
  page.waitForFunction = (check, arg) =>
    wait(check, arg, { polling: 50 }).catch(async (error) => {
      const state = await page.evaluate(() => [nanoBox.dataset.state, nanoText.textContent, document.visibilityState])
      throw new Error(error.message + ' ' + check + ' ' + JSON.stringify(state))
    })
  await page.addInitScript(() => (window.channel = new BroadcastChannel('test')))
  await page.goto(base + '/self-study.html')
  return page
}
const enter = async (page) => {
  await page.evaluate(() => openExtra('readAloud'))
  await page.waitForSelector('#extra[open] .readLine')
}
const button = (page, name) => page.locator('#extra button', { hasText: name })
const says = (page, text) =>
  page
    .waitForFunction((text) => document.querySelector('.readStatus').textContent.includes(text), text)
    .catch(async () => assert.fail(`Expected "${text}", got "${await page.textContent('.readStatus')}"`))
async function read(page, answer) {
  await page.evaluate((answer) => channel.postMessage({ answer }), answer)
  await page.locator('#extra [data-key=r]').click()
  await button(page, 'Dừng').waitFor()
  // Chrome's fake microphone only beeps now and then, so a short recording can be silent.
  await page.waitForTimeout(1300)
  await page.locator('#extra [data-key=r]').click()
}
const marked = (page) => page.locator('.readAgain').allTextContents()

async function flow(browser, base) {
  const page = await open(browser, base)
  await page.evaluate(() => startNano())
  await page.waitForFunction(() => nanoBox.dataset.state === 'on')
  await enter(page)
  // Nothing is fetched before the learner agrees.
  assert.match(await page.textContent('.readSpeech'), /Tải một lần/)
  assert.equal(await page.evaluate(() => caches.has('daylish-speech')), false)
  await button(page, 'Tải model nghe').click()
  await page.waitForFunction(() => /25%/.test(extra.textContent))
  await page.evaluate(() => channel.postMessage({ finish: true }))
  await button(page, 'Xóa model nghe').waitFor()
  assert.equal(await page.evaluate(() => nanoBox.dataset.state + engine), 'offundefined')
  assert.equal(await page.evaluate(() => window.stopped), true)

  await read(page, perfect(rows[0]))
  await says(page, '✓ Bạn đọc rõ cả 5 từ')
  assert.equal(await page.locator('.readStatus.clear').count(), 1)
  assert.deepEqual(await marked(page), [])
  // think, she and fish are all unclear: two are explained, and all are compared.
  await read(page, 't ɪ ŋ k s i l aɪ k s f ɪ t'.split(' '))
  await says(page, '“think” nghe chưa rõ âm “th”.')
  assert.match(await page.textContent('.readStatus'), /^Rõ 2 \/ 5 từ/)
  assert.equal(await page.locator('.readStatus.clear').count(), 0)
  assert.deepEqual(await marked(page), ['think', 'she', 'fish.'])
  assert.equal(await page.locator('.soundRow').count(), 3)
  assert.match(await page.textContent('.readDetail'), /thinkChuẩn \/θɪŋk\/Máy nghe \/tɪŋk\/.*fishChuẩn \/fɪʃ\/Máy nghe \/fɪt\//)
  assert.deepEqual(await page.locator('.off').allTextContents(), ['t', 's', 't'])
  if (process.env.DEMO_SHOTS) await page.screenshot({ path: process.env.DEMO_SHOTS + '/speech.png' })
  await read(page, 'm aɪ m ə ð ɝ'.split(' '))
  await says(page, 'Chưa nghe ra câu này')
  assert.deepEqual(await marked(page), [])
  await read(page, [])
  await says(page, 'Chưa nghe thấy tiếng nói')
  await read(page, null)
  await says(page, 'Model chưa nghe được bản thu này')

  // An answer that arrives after the next sentence is ignored.
  await page.evaluate(() => channel.postMessage({ hold: true }))
  await read(page, 't ɪ ŋ k s i l aɪ k s f ɪ t'.split(' '))
  await says(page, 'Đang nghe')
  await button(page, 'Câu tiếp theo').click()
  await page.evaluate(() => channel.postMessage({ hold: false }))
  await page.waitForTimeout(200)
  assert.equal(await page.textContent('.readStatus'), '')
  await read(page, 'm aɪ m ə ð ɝ w ɝ k s æ t s ə k u l'.split(' '))
  await says(page, '“school” đọc liền “s” và “k”, không thêm “ờ” ở giữa.')
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage)), /school|blob/)

  // Leaving gives the memory back to Nano. Coming back opens the saved model by itself.
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => nanoBox.dataset.state === 'on')
  await enter(page)
  await button(page, 'Xóa model nghe').click()
  await button(page, 'Tải model nghe').waitFor()
  assert.equal(await page.evaluate(() => caches.has('daylish-speech')), false)
  await page.waitForFunction(() => nanoBox.dataset.state === 'on')
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
// A soft voice was refused before the model heard it, so a second, quieter reading failed.
async function softVoice(browser, base) {
  const page = await open(browser, base)
  await enter(page)
  await button(page, 'Tải model nghe').click()
  await page.waitForFunction(() => /25%/.test(extra.textContent))
  await page.evaluate(() => channel.postMessage({ finish: true, answer: ['s'] }))
  await button(page, 'Xóa model nghe').waitFor()
  // The button that opened the model is gone; the recording key still works.
  await page.keyboard.press('Backspace')
  await button(page, 'Dừng').waitFor()
  await page.keyboard.press('Escape')
  const heard = await page.evaluate(async () => {
    const wav = (top) => {
      const samples = Int16Array.from({ length: 16000 }, (_, i) => Math.round(Math.sin(i / 8) * top * 32767 * (i % 8000 < 4000 ? 1 : 0.05)))
      const head = new DataView(new ArrayBuffer(44))
      ;[...'RIFF'].forEach((x, i) => head.setUint8(i, x.charCodeAt(0)))
      ;[...'WAVEfmt '].forEach((x, i) => head.setUint8(8 + i, x.charCodeAt(0)))
      ;[...'data'].forEach((x, i) => head.setUint8(36 + i, x.charCodeAt(0)))
      head.setUint32(4, 36 + samples.byteLength, true)
      head.setUint32(16, 16, true)
      head.setUint16(20, 1, true)
      head.setUint16(22, 1, true)
      head.setUint32(24, 16000, true)
      head.setUint32(28, 32000, true)
      head.setUint16(32, 2, true)
      head.setUint16(34, 16, true)
      head.setUint32(40, samples.byteLength, true)
      return new Blob([head, samples], { type: 'audio/wav' })
    }
    const speech = openSpeech(() => {})
    await speech.ready
    channel.postMessage({ answer: ['s'] })
    await new Promise((r) => setTimeout(r, 200))
    const out = []
    for (const top of [0.5, 0.009, 0.004, 0]) out.push([Boolean(await speech.hear(wav(top))), speech.silent])
    speech.close()
    return out
  })
  assert.deepEqual(heard, [[true, false], [true, false], [true, false], [false, true]])
  // In a conversation a pause after a soft voice ends the recording, and room noise alone does not.
  const ends = await page.evaluate(() =>
    [[0.05, 0.002], [0.004, 0.0003], [0.0004, 0.0004], [0.004, 0.004]].map(([voice, room]) => {
      const ended = pauseAfterVoice(1300)
      for (let t = 0; t < 6000; t += 100) if (ended(t > 1000 && t < 2500 ? voice : room, t)) return t
      return null
    }))
  assert.ok(ends[0] > 3500 && ends[0] < 4200 && ends[1] > 3500 && ends[1] < 4200, String(ends))
  assert.deepEqual(ends.slice(2), [null, null])
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
// Sounds that were unclear are kept, practised in other sentences and left behind after three clear readings.
async function practice(browser, base) {
  const page = await open(browser, base)
  await enter(page)
  assert.equal(await page.locator('.soundBook').count(), 0)
  await button(page, 'Tải model nghe').click()
  await page.waitForFunction(() => /25%/.test(extra.textContent))
  await page.evaluate(() => channel.postMessage({ finish: true }))
  await button(page, 'Xóa model nghe').waitFor()
  await read(page, 't ɪ ŋ k ʃ i l aɪ k s f ɪ ʃ'.split(' '))
  await says(page, '“think” nghe chưa rõ')
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.sounds.' + profile)))
  assert.deepEqual(await kept(), { θ: [1, 0] })
  assert.match(await page.textContent('.soundBook'), /Âm cần luyện.*“th” · think.*0 \/ 3/)
  await page.click('.soundBook button')
  assert.match(await page.textContent('#extra'), /Luyện âm “th”.*1 \/ 5.*Đặt đầu lưỡi giữa hai hàm răng/s)
  assert.ok(await page.locator('.readFocus').count())
  assert.ok(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth))
  for (let i = 1; i <= 3; i++) {
    const line = await page.textContent('.readLine')
    const sounds = await page.evaluate((line) => soundBook.lines('θ').find((x) => x.en === line).sounds, line)
    await read(page, perfect({ sounds }))
    await says(page, i < 3 ? 'rõ ' + i + ' / 3 lần' : '3 lần liền')
    await page.keyboard.press('n')
  }
  assert.deepEqual(await kept(), { θ: [1, 3] })
  await button(page, 'Thôi luyện âm này').click()
  assert.equal(await page.textContent('.readLine'), rows[0].en) // Back where the learner was.
  assert.equal(await page.locator('.soundBook button').count(), 0)
  // Missing it again brings it back.
  await read(page, 't ɪ ŋ k ʃ i l aɪ k s f ɪ ʃ'.split(' '))
  await says(page, '“think” nghe chưa rõ')
  assert.deepEqual(await kept(), { θ: [2, 0] })
  assert.match(await page.evaluate(() => soundBook.report().join(' ')), /“th” · think.*2 lần/)
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
// An unclear word is practised alone, then the sentence comes back.
async function oneWord(browser, base) {
  const page = await open(browser, base)
  await enter(page)
  await button(page, 'Tải model nghe').click()
  await page.waitForFunction(() => /25%/.test(extra.textContent))
  await page.evaluate(() => channel.postMessage({ finish: true }))
  await button(page, 'Xóa model nghe').waitFor()
  await read(page, 't ɪ ŋ k ʃ i l aɪ k s f ɪ ʃ'.split(' '))
  await says(page, 'Rõ 4 / 5 từ')
  await page.keyboard.press('w')
  assert.equal(await page.textContent('.readLine'), 'think')
  assert.match(await page.textContent('.readPanel'), /Luyện từ.*Trong câu: I think she likes fish\..*\/θɪŋk\/.*Đặt đầu lưỡi giữa hai hàm răng/s)
  assert.equal(await button(page, 'Nghe chậm').isVisible(), true)
  await read(page, 't ɪ ŋ k'.split(' '))
  await says(page, 'nghe chưa rõ âm “th”')
  assert.deepEqual(await page.locator('.off').allTextContents(), ['t'])
  await read(page, 'θ ɪ ŋ k'.split(' '))
  await says(page, 'một lần nữa')
  assert.equal(await page.locator('.soundRow').count(), 0)
  await read(page, 'θ ɪ ŋ k'.split(' '))
  await says(page, 'Rõ 2 lần liền')
  // Practice on one word does not change what is kept about the sound.
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.sounds.' + profile))), { θ: [1, 0] })
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('.readLine'), rows[0].en)
  assert.equal(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth), true)
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
function everySoundHasSentences() {
  const judged = new Set(rows.flatMap((row) => plain(box.pronounce.judged(row.sounds))))
  assert.ok(judged.has('s+k') && judged.has('θ') && !judged.has('aɪ'))
}
// The melody is drawn without the speech model, next to the sample's.
async function chart(browser, base, width) {
  const page = await open(browser, base, { viewport: { width, height: 740 } })
  await enter(page)
  await page.evaluate(() => {
    const real = melody.trace
    let sample = null
    // The first call reads the sample itself; the fake microphone only beeps, so its line is made flat.
    melody.trace = (...x) => (sample ? { ...sample, pitch: sample.pitch.map((y) => y && y / 10) } : (sample = real(...x)))
    window.played = []
    HTMLMediaElement.prototype.play = async function () {
      played.push(this.src.startsWith('blob:') ? 'own' : 'sample')
      setTimeout(() => this.onended?.(), 50)
    }
  })
  await read(page, [])
  await page.waitForSelector('.readChart svg')
  assert.match(await page.textContent('.readChart'), /Mẫu.*Bạn.*Giọng bạn khá đều, chỉ lên xuống bằng khoảng 10% mẫu.*chỉ dùng để so sánh/s)
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.readChart path')].every((x) => x.getAttribute('d').length > 200)))
  assert.ok(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth))
  await page.keyboard.press('b')
  const said = await page.textContent('.readStatus')
  await page.waitForFunction(() => played.join() === 'sample,own' && !current)
  assert.ok(said && said === (await page.textContent('.readStatus')))
  // A new recording replaces the picture; the next sentence starts without one.
  await read(page, [])
  await page.waitForSelector('.readChart svg')
  assert.equal(await page.locator('.readChart svg').count(), 1)
  await page.keyboard.press('n')
  assert.equal(await page.locator('.readChart svg').count(), 0)
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
async function failed(browser, base) {
  const page = await open(browser, base, { worker: null })
  await enter(page)
  await button(page, 'Tải model nghe').click()
  await page.waitForFunction(() => /Không mở được model nghe/.test(extra.textContent))
  await page.locator('#extra [data-key=r]').click()
  await button(page, 'Dừng').waitFor()
  await page.waitForTimeout(400)
  await page.locator('#extra [data-key=r]').click()
  await says(page, 'so từng từ')
  assert.deepEqual(page.errors, [])
  await page.context().close()
}
async function phone(browser, base) {
  const page = await open(browser, base, { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true })
  await enter(page)
  assert.equal(await page.locator('.readSpeech').count(), 0)
  assert.equal(await button(page, 'Thu giọng bạn').isVisible(), true)
  await page.context().close()
}

async function run() {
  rules()
  if (box.pronounce.judged) everySoundHasSentences()
  const server = await serve()
  const base = 'http://127.0.0.1:' + server.address().port
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  })
  await Promise.all([chart(browser, base, 1280), chart(browser, base, 360), flow(browser, base), softVoice(browser, base), oneWord(browser, base), practice(browser, base), failed(browser, base), phone(browser, base)])
  await browser.close()
  server.close()
  console.log('read-speech: ok')
}
run().catch((error) => {
  console.error(error)
  process.exit(1)
})
