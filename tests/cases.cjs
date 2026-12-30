// "Khám phá": a whole case, from the first message to the report, and what is kept of it.
// Build first: NANO_MODEL=any-file SPEECH_MODEL=any-file python3 scripts/package_site.py
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { serve } = require('./nano-server.cjs')
const files = require('../assets/tutor/cases.json')
const [file] = files

async function open(browser, site, width, model = true) {
  const page = await browser.newPage({ viewport: { width, height: width > 2000 ? 1216 : 768 } })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.addInitScript(() => {
    window.played = []
    HTMLMediaElement.prototype.play = async function () {
      played.push(this.src)
    }
  })
  await enter(page, site, model)
  return page
}
async function enter(page, site, model) {
  await page.goto(site + 'self-study.html')
  await page.evaluate((model) => {
    speechSaved = async () => model
    openSpeech = () => ({ ready: Promise.resolve(), hear: async () => window.heard, close: () => (window.modelClosed = true) })
    openExtra('explore')
  }, model)
}
const text = (page) => page.textContent('#extra')
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.cases.' + profile))?.order)
const primary = (page) => page.locator('#extra .primary:enabled').last().click()
async function shot(page, name) {
  if (process.env.DEMO_SHOTS) await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, name + page.viewportSize().width + '.png') })
  assert.ok(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth), name + ' overflow')
}
const sounds = (reply) => reply.sounds.split(' ').flatMap((word) => word.split('_').map((x) => x.replace('?', '').split('/')[0]))

async function solve(page, i) {
  const clue = file.clues[i]
  await page.keyboard.press(String(i + 1))
  await page.keyboard.press(String(clue.whys.indexOf('') + 1))
  assert.ok((await text(page)).includes(clue.fact))
  await primary(page)
}
async function phone(page, aloud) {
  await page.keyboard.press('6')
  for (const [n, { replies }] of file.call.turns.entries()) {
    const right = replies.filter((x) => !x.why)
    if (aloud) {
      await page.waitForSelector('.talkMic:not([hidden])')
      await page.evaluate((x) => (window.heard = x), sounds(right.at(-1)))
      await page.keyboard.press('Backspace')
      await page.waitForSelector('.talkMic.recording')
      await page.waitForTimeout(150)
      await page.keyboard.press('Backspace')
    } else {
      const shown = await page.locator('.courseChoices .choice span').allTextContents()
      await page.keyboard.press(String(shown.indexOf(right[0].en) + 1))
    }
    await page.waitForFunction((n) => document.querySelectorAll('.talkBubble').length === n, 2 * n + 3)
  }
  assert.ok((await text(page)).includes(file.call.fact))
}

async function perfect(browser, site, width) {
  const page = await open(browser, site, width)
  await shot(page, 'case-hub')
  await page.keyboard.press('1')
  await shot(page, 'case-brief')
  await page.keyboard.press('r')
  assert.match(await page.evaluate(() => played.at(-1)), /audio\/toeic/)
  await primary(page)
  // The witness is not known yet, and nothing can be concluded.
  assert.match(await text(page), /Nhân chứng chưa rõ[^]*Còn 6 manh mối/)
  assert.ok(await page.locator('#extra .primary').isDisabled())
  await page.keyboard.press('6')
  assert.match(await text(page), /Hồ sơ vụ án/)
  await page.keyboard.press('2')
  await shot(page, 'case-clue')
  await page.keyboard.press('b')
  for (const i of [4, 0, 1, 2]) await solve(page, i)
  await shot(page, 'case-board')
  // Closing the page loses nothing.
  await enter(page, site, true)
  assert.match(await text(page), /Đang điều tra dở/)
  await page.keyboard.press('1')
  assert.match(await text(page), /Sổ tay · 4 \/ 6[^]*Báo cáo của tài xế: Thứ Năm, 10:40/)
  await solve(page, 3)
  await phone(page, true)
  assert.match(await text(page), /bằng giọng của mình 4 \/ 4/)
  await shot(page, 'case-call')
  await page.keyboard.press('h')
  assert.ok(await page.evaluate(() => window.modelClosed))
  await primary(page)
  await shot(page, 'case-verdict')
  await page.keyboard.press(String(file.verdict.answer + 1))
  await primary(page)
  await page.keyboard.press('2')
  assert.ok(await page.locator('#extra .primary').isDisabled())
  await page.keyboard.press('4')
  await page.keyboard.press('1') // A third clue is refused.
  assert.equal(await page.locator('#extra [aria-pressed=true]').count(), 2)
  await shot(page, 'case-proof')
  await primary(page)
  assert.match(await text(page), /Đủ bằng chứng/)
  await primary(page)
  await page.fill('#extra textarea', 'My secret sentence.')
  await shot(page, 'case-report')
  await page.keyboard.press('Control+Enter')
  await page.keyboard.press('Control+Enter')
  await page.waitForSelector('.caseStars')
  assert.equal(await page.textContent('.caseStars'), '★★★')
  await shot(page, 'case-end')
  const { found, ...rest } = await saved(page)
  assert.deepEqual(rest, { stars: 3, at: 'end', hints: [], tries: 0 })
  assert.equal(found.length, 6)
  // The words come back tomorrow, and what was written is stored nowhere.
  const words = await page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.course.' + profile)).words)
  assert.deepEqual(Object.keys(words), file.words.map((x) => x.id))
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify({ ...localStorage })), /secret/)
  assert.match(await page.evaluate(() => cases.report().join()), /Đơn hàng biến mất: 3\/3 sao/)

  // A second, worse try keeps the stars.
  await page.getByText('Điều tra lại từ đầu').click()
  await primary(page)
  assert.deepEqual(await saved(page), { stars: 3, at: 'board', found: [], hints: [], tries: 0 })
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function mistaken(browser, site, width) {
  const page = await open(browser, site, width, false)
  await page.keyboard.press('1')
  await primary(page)
  // Reading the translation first is a hint, once. A wrong answer is explained.
  await page.keyboard.press('1')
  for (let i = 0; i < 3; i++) await page.click('#extra details summary')
  await page.keyboard.press('1')
  assert.match(await text(page), /✗ Thứ Năm là ngày giao/)
  await page.keyboard.press('2')
  await primary(page)
  await page.keyboard.press('4')
  await page.click('#extra details summary')
  await page.waitForFunction(() => cases.report().join().includes('gợi ý ở 2'))
  await page.keyboard.press('2')
  await primary(page)
  for (const i of [1, 2, 4]) await solve(page, i)
  await phone(page, false)
  await page.keyboard.press('h')
  await primary(page)
  await page.keyboard.press('1')
  assert.match(await text(page), /tận mắt thấy nhãn/)
  await page.keyboard.press('3')
  await primary(page)
  const send = async (...keys) => {
    for (const x of keys) await page.keyboard.press(x)
    await primary(page)
  }
  await send('3', '4')
  assert.ok((await text(page)).includes(file.proof.noMust))
  await send('3', '4', '1', '2')
  assert.ok((await text(page)).includes(file.proof.noOther))
  await send('1', '3')
  assert.match(await text(page), /Đủ bằng chứng/)
  await primary(page)
  await page.getByText('Tiếp tục').click()
  await page.getByText('Tiếp tục').click()
  assert.equal(await page.textContent('.caseStars'), '★☆☆')
  assert.deepEqual((({ stars, tries, hints }) => ({ stars, tries, hints }))(await saved(page)), { stars: 1, tries: 3, hints: ['order', 'voicemail'] })
  // The short story is still there.
  await page.getByText('Vụ khác').click()
  await page.click('#caseWarmUp')
  await page.keyboard.press('2')
  assert.match(await text(page), /✓ Ruby/)
  assert.deepEqual(page.errors, [])
  await page.close()
}

// Every case can be solved without a microphone, and with each accepted pair of clues.
async function solved(browser, site, file, n) {
  const page = await open(browser, site, 1024, false)
  const keys = Object.fromEntries(file.clues.map((x, i) => [x.id, String(i + 1)]))
  for (const [round, other] of file.proof.other.entries()) {
    if (round) await page.getByText('Điều tra lại từ đầu').click()
    else await page.keyboard.press(String(n + 1))
    for (const goal of file.goals) assert.ok((await text(page)).includes(goal))
    await primary(page)
    for (const clue of file.clues) {
      await page.keyboard.press(keys[clue.id])
      await page.keyboard.press(String(clue.whys.indexOf('') + 1))
      assert.ok((await text(page)).includes(clue.fact))
      await primary(page)
    }
    await page.keyboard.press('6')
    for (const [k, { replies }] of file.call.turns.entries()) {
      const shown = await page.locator('.courseChoices .choice span').allTextContents()
      await page.keyboard.press(String(shown.indexOf(replies.find((x) => !x.why).en) + 1))
      await page.waitForFunction((k) => document.querySelectorAll('.talkBubble').length === k, 2 * k + 3)
    }
    await page.keyboard.press('h')
    await primary(page)
    await page.keyboard.press(String(file.verdict.answer + 1))
    await primary(page)
    await page.keyboard.press(keys[file.proof.must])
    await page.keyboard.press(keys[other])
    await primary(page)
    assert.ok((await text(page)).includes('Đủ bằng chứng'))
    await primary(page)
    for (const task of file.write) {
      assert.ok((await text(page)).includes(task.question))
      await page.getByText('Tiếp tục').click()
    }
    assert.equal(await page.textContent('.caseStars'), '★★★')
  }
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
    await Promise.all([perfect(browser, site, 1512), perfect(browser, site, 2520), mistaken(browser, site, 360)])
    await Promise.all(files.map((x, n) => solved(browser, site, x, n)))
    console.log('cases ok')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
