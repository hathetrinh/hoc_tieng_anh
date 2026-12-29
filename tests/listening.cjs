// "Luyện nghe": a round with a second hearing, typed words, progress and real situations.
// Build first: NANO_MODEL=any-file python3 scripts/package_site.py
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { serve } = require('./nano-server.cjs')
const places = require('../assets/tutor/listening.json')

const all = new Map()
for (const place of places) for (const item of place.items) for (const q of item.questions ?? [item]) all.set(q.id, { ...q, item })
const words = (item) => [...item.line[1].matchAll(/\[(.*?)\]/g)].map((x) => x[1])

async function open(browser, site, width, saved = {}) {
  const page = await browser.newPage({ viewport: { width, height: width > 2000 ? 1216 : 800 } })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.addInitScript((saved) => {
    window.played = []
    HTMLMediaElement.prototype.play = async function () {
      played.push([new URL(this.src).pathname, this.playbackRate])
    }
    for (const [name, value] of Object.entries(saved)) localStorage.getItem(name) ?? localStorage.setItem(name, JSON.stringify(value))
  }, saved)
  await page.goto(site + 'self-study.html')
  await page.evaluate(() => document.activeElement.blur())
  return page
}
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.listening.' + profile)))
async function shot(page, name) {
  if (process.env.DEMO_SHOTS) await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, name + page.viewportSize().width + '.png') })
  assert.ok(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth), name + ' overflow')
}
// The question on the screen, found by its options or its translation.
async function current(page) {
  const options = await page.$$eval('.courseChoices .choice', (x) => x.map((y) => y.firstChild.textContent))
  if (options.length) return [...all.values()].find((q) => q.options?.join() === options.join())
  const vi = await page.textContent('.coursePanel > .muted')
  return [...all.values()].find((q) => q.type === 'type' && q.line[2] === vi)
}
async function answer(page, right) {
  const q = await current(page)
  if (q.options) {
    await page.keyboard.press(String((right ? q.answer : (q.answer + 1) % q.options.length) + 1))
    if (!right) {
      assert.match(await page.textContent('.listenHint'), /Nghe lại rồi chọn/)
      assert.equal(await page.locator('.courseReply').count(), 0) // The answer is not shown yet.
      await page.keyboard.press(String(q.answer + 1))
    }
  } else {
    for (const [i, word] of words(q).entries()) await page.locator('.listenGaps input').nth(i).fill(right ? word.toUpperCase() : 'zzz')
    await page.keyboard.press('Enter')
    if (!right) {
      assert.match(await page.textContent('.listenGaps [role=status]'), /Chữ đầu/)
      await page.keyboard.press('Enter')
    }
  }
  await page.waitForSelector('.courseReply')
  return q
}

async function flow(browser, site, width) {
  // The entry test counts as the starting point.
  const picks = { 'test-l1': 0, 'test-l2': 0 }
  const page = await open(browser, site, width)
  await page.evaluate((picks) => {
    localStorage.setItem('daylish.v8.course.' + profile, JSON.stringify({ units: { test: { at: 99, picks, review: [], done: true } }, wrong: [] }))
    course.reload()
  }, picks)
  assert.match(await page.textContent('#routes button:nth-child(5)'), /6 tình huống/)
  await page.keyboard.press('5')
  await page.waitForSelector('.listenHub')
  assert.equal(await page.locator('.listenKinds .choice').count(), 4)
  assert.equal(await page.locator('.listenPlaces button').count(), 6)
  assert.match(await page.textContent('.listenChart'), /Kiểm tra/)
  await shot(page, 'listen-hub')

  // The first answer is wrong; the rest are right.
  await page.keyboard.press('Enter')
  const seen = []
  let count = Infinity
  for (let i = 0; i < count; i++) {
    count = Number((await page.textContent('.course h3')).split('/')[1])
    await page.keyboard.press(i ? 'Alt+r' : 'r')
    const q = await answer(page, i > 0)
    if (i === 0) await shot(page, 'listen-missed')
    seen.push(q.id)
    assert.match(await page.textContent('.courseReply b'), i ? /Đúng ngay lần đầu/ : /Đúng ở lần nghe lại|Các từ thiếu/)
    if (q.item.type === 'type') await shot(page, 'listen-typed')
    await page.keyboard.press('Enter')
  }
  assert.ok(count >= 8 && count <= 9 && new Set(seen).size === count, seen.join())
  assert.equal(new Set(seen.map((id) => all.get(id).item.type)).size, 4)
  // One round covers several situations, so it cannot complete any of them.
  assert.ok(new Set(seen.map((id) => id.split('-')[0])).size >= 5, seen.join())
  assert.doesNotMatch(await page.textContent('.course'), /Đạt tình huống/)
  assert.ok((await page.evaluate(() => played)).length >= count)
  assert.match(await page.textContent('.listenUse'), /Dùng ngoài đời/)
  assert.match(await page.textContent('.courseMissed'), /./)
  await shot(page, 'listen-result')
  const after = await stored(page)
  assert.deepEqual(after.rounds.map((x) => x.slice(1)), [[count - 1, count]])
  assert.equal(after.heard[seen[0]][0], 0)
  assert.doesNotMatch(JSON.stringify(after), /zzz/)

  // The missed one comes back and shows as progress.
  await page.evaluate(() => {
    const key = 'daylish.v8.listening.' + profile
    const saved = JSON.parse(localStorage.getItem(key))
    for (const row of Object.values(saved.heard)) row[1]--
    localStorage.setItem(key, JSON.stringify(saved))
  })
  await page.reload()
  await page.evaluate(() => openExtra('listening'))
  assert.match(await page.textContent('.listenHub'), /1 câu bạn từng nghe sai/)
  await page.click('.listenHub .primary')
  const first = await answer(page, true)
  assert.equal(first.id, seen[0])
  assert.match(await page.textContent('.courseReply b'), /Lần trước sai/)
  // Closing in the middle keeps the answers and leaves no half round.
  await page.keyboard.press('Escape')
  const kept = await stored(page)
  assert.equal(kept.rounds.length, 1)
  assert.equal(kept.heard[first.id][0], 1)
  // The export names what is still missed.
  assert.match(await page.evaluate(() => (course.open('export'), extra.querySelector('textarea').value)), /## Luyện nghe\n- /)
  assert.deepEqual(page.errors, [])
  await page.close()
}

// One situation, heard right to the end, becomes something the learner can do.
async function situation(browser, site) {
  const page = await open(browser, site, 1280)
  await page.evaluate(() => openExtra('listening'))
  await page.click('.listenPlaces button:nth-child(3)')
  for (let i = 0; i < 8; i++) {
    const q = await answer(page, true)
    assert.equal(places[2].items.some((x) => x.id === q.item.id), true, q.id)
    await page.keyboard.press('Enter')
  }
  assert.match(await page.textContent('.course'), /Đạt tình huống: Sân bay/)
  assert.match(await page.textContent('.listenUse'), /has the gate changed/)
  await page.click('.course button:text("Về Luyện nghe")')
  assert.match(await page.textContent('.listenPlaces .can'), /✓ Sân bay.*8 \/ 8/)
  // Typing keeps plain letters; Alt+R still plays.
  await page.click('.listenKinds .choice:nth-child(4)')
  await page.locator('.listenGaps input').first().focus()
  const before = await page.evaluate(() => played.length)
  await page.keyboard.press('r')
  assert.equal(await page.evaluate(() => played.length), before)
  assert.equal(await page.locator('.listenGaps input').first().inputValue(), 'r')
  await page.keyboard.press('Alt+r')
  assert.equal(await page.evaluate(() => played.length), before + 1)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => /Đạt 1 \/ 6/.test(document.querySelector('#routes button:nth-child(5)').textContent))
  // The short lesson is still there, and damaged data starts again.
  await page.evaluate(() => (openExtra('listening'), document.querySelector('#listenWarmUp').click()))
  await page.waitForSelector('.listeningPanel')
  await page.evaluate(() => localStorage.setItem('daylish.v8.listening.' + profile, '{"heard":{"x":1,"shop-ask1":"a"},"rounds":[3]}'))
  await page.reload()
  await page.evaluate(() => openExtra('listening'))
  assert.equal(await page.locator('.listenPlaces .can').count(), 0)
  assert.deepEqual(page.errors, [])
  await page.close()
}

;(async () => {
  const server = await serve()
  const site = 'http://127.0.0.1:' + server.address().port + '/'
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await Promise.all([flow(browser, site, 2520), flow(browser, site, 1366), flow(browser, site, 360), situation(browser, site)])
    console.log('listening ok')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
