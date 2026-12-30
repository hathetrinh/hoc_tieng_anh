// "Lộ trình TOEIC": the entry test, the first day, and coming back to wrong answers.
// Build first: NANO_MODEL=any-file python3 scripts/package_site.py
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { serve } = require('./nano-server.cjs')
const test = require('../assets/tutor/toeic/test.json')
const lesson = require('../assets/tutor/toeic/01.json')

async function open(browser, site, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 } })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  page.on('request', (r) => !/^(blob|data):/.test(r.url()) && !r.url().startsWith(site) && page.errors.push(r.url()))
  await page.addInitScript(() => {
    window.played = []
    HTMLMediaElement.prototype.play = async function () {
      played.push(new URL(this.src).pathname)
    }
  })
  await page.goto(site + 'self-study.html')
  await page.evaluate(() => document.activeElement.blur())
  return page
}
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.course.' + profile)))
const text = (page, selector = '.course') => page.textContent(selector)
// The card is updated just after the activity closes.
const card = (page, pattern) =>
  page.waitForFunction(([source, flags]) => new RegExp(source, flags).test(courseCard.textContent), [pattern.source, pattern.flags])
async function shot(page, name) {
  if (process.env.DEMO_SHOTS) await page.screenshot({ path: resolve(process.env.DEMO_SHOTS, name + page.viewportSize().width + '.png') })
  assert.ok(await page.evaluate(() => extra.scrollWidth <= extra.clientWidth && document.documentElement.scrollWidth <= innerWidth), name + ' overflow')
}
const testQuestions = [
  ...test.vocabulary,
  ...test.grammar[0].questions,
  ...test.listening.flatMap((x) => x.questions),
  ...test.reading.questions,
]
const { more } = test
// The harder ones follow each area that went well.
const asked = (hardGrammar) => [
  ...test.vocabulary, ...more.vocabulary,
  ...test.grammar[0].questions, ...(hardGrammar ? more.grammar[0].questions : []),
  ...test.listening.flatMap((x) => x.questions), ...more.listening[0].questions,
  ...test.reading.questions, ...more.reading.questions,
]

async function entryTest(page, wrong) {
  await page.keyboard.press('Alt+h')
  await page.waitForSelector('#extra[open] .planForm')
  await shot(page, 'about')
  await page.keyboard.press('Enter') // Every answer about the learner is optional.
  for (const q of asked(false)) {
    const title = await page.textContent('.courseAsk')
    assert.equal(title, q.q)
    assert.doesNotMatch(await text(page), /Đáp án|Đúng rồi/)
    if (q.id === 'test-l1') {
      await page.keyboard.press('r')
      const clip = (await page.evaluate(() => played)).at(-1)
      assert.match(clip, /^\/audio\/toeic\/[0-9a-f]{8}\.mp3$/)
      assert.equal(await page.evaluate(async (x) => (await fetch(x)).ok, clip), true)
      await shot(page, 'test-listening')
    }
    if (q.id === 'test-r4') await shot(page, 'test-reading')
    // The key works wherever the focus went after the last question.
    await page.keyboard.press(String(wrong.includes(q.id) ? q.options.length + 1 : q.answer + 1))
  }
  await page.waitForSelector('.courseScore')
}

async function flow(browser, site, width) {
  const page = await open(browser, site, width)
  const press = (key) => page.keyboard.press(key)
  await card(page, /bước 1.*Kiểm tra đầu vào.*12 phút.*Bỏ qua, vào ngày 1/s)
  await shot(page, 'course-home')
  const wrong = ['test-v1', 'test-g2', 'test-g3', 'test-g4']
  await entryTest(page, wrong)
  assert.match(await text(page), /Nên ôn trước: Ngữ pháp/)
  assert.match(await text(page), /không phải điểm TOEIC/)
  assert.match(await text(page), /Từ vựng6 \/ 7Mức: Vững · câu khó 2 \/ 2Ngữ pháp5 \/ 8Mức: Đang lênNghe6 \/ 6Mức: Vững/)
  assert.deepEqual((await stored(page)).wrong, wrong)
  assert.equal(await page.locator('.courseMissed').count(), 4)
  await shot(page, 'test-result')

  // The lesson opens with the mistakes, the weakest area first.
  await press('Enter')
  const { review } = (await stored(page)).units['01']
  assert.deepEqual(review, ['test-g2', 'test-g3', 'test-g4', 'test-v1'])
  assert.match(await text(page), /Ôn câu sai · 1 \/ 4/)
  await press('1') // Still wrong, so it stays on the list.
  assert.match(await text(page), /Chưa đúng. Đáp án: clearly/)
  // Each state has its own colour, and on a computer nothing moves when the answer appears.
  const colours = await page.$$eval('.choice', (all) => all.slice(0, 4).map((x) => getComputedStyle(x).backgroundColor))
  assert.equal(new Set(colours).size, 3, String(colours))
  if (width > 1000)
    assert.ok(await page.evaluate(() => extra.scrollHeight <= extra.clientHeight + 1), 'the answer needs scrolling')
  await press('1') // A second key changes nothing.
  await press('Enter')
  await press('1') // was delivered
  assert.match(await text(page), /Đúng rồi/)
  await press('Enter')
  await press('3') // who
  await press('Enter')
  await press('2') // renovation
  await press('Enter')
  // All four come back: the wrong one tomorrow, the others in three days.
  const { due } = await stored(page)
  const days = await page.evaluate(() => [plan.day(1), plan.day(3)])
  assert.deepEqual(due, { 'test-v1': [1, days[1]], 'test-g2': [0, days[0]], 'test-g3': [1, days[1]], 'test-g4': [1, days[1]] })

  // Words: listen, choose a meaning, then see the example explained.
  assert.equal(await page.textContent('.courseWord'), 'reschedule')
  await shot(page, 'words')
  // Closing in the middle keeps the place, also after a reload.
  await press('Escape')
  await page.reload()
  await card(page, /Ngày 1: Mời họp.*○ Đọc hiểu.*Học tiếp/s)
  await press('h')
  assert.equal(await page.textContent('.courseWord'), 'reschedule')
  for (const word of lesson.words) {
    assert.equal(await page.textContent('.courseWord'), word.en)
    const label = await page.$$eval('.choice', (all) => all.map((x) => x.firstChild.textContent))
    assert.equal(new Set(label).size, 3)
    await press(String(label.indexOf(word.vi) + 1))
    assert.match(await text(page, '.courseReply'), /Đúng rồi/)
    await press('Enter')
  }
  for (const q of lesson.reading.questions) {
    await press(String(q.answer + 1))
    if (q.id === '01-r4') {
      assert.match(await text(page, 'article'), /Xem bản dịch/)
      // Any word of the email can be looked up without leaving the lesson.
      await page.locator('article .word', { hasText: 'campaign' }).click()
      await page.waitForSelector('#quick[open]')
      await press('Escape')
      assert.equal(await page.evaluate(() => extra.open), true)
      await shot(page, 'reading-answer')
      await page.locator('.course .primary').focus()
    }
    await press('Enter')
  }
  for (const topic of lesson.grammar) {
    assert.ok((await text(page)).includes(topic.title))
    await press('Enter')
    for (const q of topic.questions) {
      await press(String(q.answer + 1))
      assert.equal(await page.textContent('.courseAsk'), q.q.replace('___', q.options[q.answer]))
      if (q.id === '01-g8') await shot(page, 'grammar-answer')
      await press('Enter')
    }
  }
  for (const group of lesson.listening)
    for (const q of group.questions) {
      const last = q === group.questions.at(-1)
      assert.ok(!(await text(page)).includes(group.lines[0][1]))
      await press(String(q.answer + 1))
      assert.equal((await text(page)).includes(group.lines[0][1]), last, q.id)
      if (q.id === '01-l7') await shot(page, 'listening-answer')
      await press('Enter')
    }
  // The words again, typed from their meaning. The sound comes after the answer.
  for (const word of lesson.words) {
    assert.ok((await text(page)).includes(word.vi) && !(await text(page)).includes(word.example))
    assert.equal(await page.evaluate(() => document.activeElement.id), 'typeWord')
    if (word === lesson.words[0]) {
      await press('Enter') // An empty answer is not an answer.
      assert.equal(await page.locator('.courseReply').count(), 0)
    }
    // One is misspelled, and an ending as in the sentence is fine.
    await page.keyboard.type({ agenda: 'agneda', attach: ' Attached ' }[word.en] ?? word.en)
    await press('Enter')
    assert.match(await text(page, '.courseReply'), word.en === 'agenda' ? /Chưa đúng. Từ đúng: agenda/ : /Đúng rồi/)
    if (word.en === 'agenda') await shot(page, 'type')
    await press('Enter')
  }
  for (const line of lesson.speak) {
    assert.equal(await page.textContent('.readLine'), line.en)
    await press('l')
    assert.match((await page.evaluate(() => played)).at(-1), /^\/audio\/toeic\//)
    if (line === lesson.speak[0]) await shot(page, 'speak')
    await press('n')
  }

  // Writing: Nano opens only when asked, comments without a score, and can always be skipped.
  const [first, second] = lesson.write
  assert.ok((await text(page)).includes(first.question))
  assert.equal(await page.evaluate(() => window.models?.length ?? 0), 0)
  await page.evaluate(() => (window.reply = async () => ({ text: 'ok|We discussed the budget.', finish_reason: 'stop' })))
  await press('Enter')
  assert.match(await text(page, '.courseReply'), /viết một câu trước/)
  const secret = 'We discuss the budget zebra.'
  await page.keyboard.type(secret)
  await page.evaluate(() => {
    window.readSentence = readSentence = async (engine, said, asked, signal) => {
      window.sent = [said, asked.question, asked.time]
      return { kind: 'repair', answer: 'We discussed the budget.', edits: [{ title: 'discuss → discussed', reason: 'Quá khứ' }] }
    }
  })
  await press('Enter')
  await page.waitForFunction(() => /Nano gợi ý sửa/.test(document.querySelector('.courseReply').textContent))
  assert.deepEqual(await page.evaluate(() => sent), [secret, first.question, 'past'])
  await shot(page, 'write')
  await page.keyboard.type(' x')
  assert.equal(await text(page, '.courseReply'), '')
  await press('Control+Enter')
  assert.ok((await text(page)).includes(second.question))
  await page.evaluate(() => (readSentence = async () => { throw Error('no') }))
  await page.keyboard.type('We meet every Monday.')
  await press('Enter')
  await page.waitForFunction(() => /chưa xem được/.test(document.querySelector('.courseReply').textContent))
  await press('Control+Enter')
  await press('Control+Enter')
  assert.match(await text(page), /Xong ngày 1✓ Ôn câu sai4 \/ 4✓ Đọc hiểu4 \/ 4✓ Ngữ pháp12 \/ 12✓ Nghe10 \/ 10✓ Gõ lại từ15 \/ 16✓ Nói và viết4 \/ 4/)
  assert.match(await text(page), /đã đạt mọi mốc/)
  await shot(page, 'result')
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage)), /zebra/)

  // One mistake is left. Getting it right clears the list.
  // The export names each mistake with what was chosen, for an AI tutor to read.
  await page.locator('.course button', { hasText: 'Xuất cho AI' }).click()
  const report = await page.inputValue('.course textarea')
  assert.match(report, /## Kiểm tra đầu vào \(đã xong\)\n- Từ vựng: đúng 6\/7, câu khó 2\/2\n- Ngữ pháp: đúng 5\/8/)
  assert.match(report, /\[Ngữ pháp · test-g2\].*\n  Đã chọn: Chưa biết · Đáp án: clearly/)
  assert.match(report, /Ôn câu sai cũ: đúng 3\/4\n\n### Câu sai\n\n- \[Từ vựng · 01-w2\].*\n  Gõ sai từ này · Nghĩa: chương trình họp\n\n- \[Ngữ pháp · test-g2\].*\n  Đã chọn: clear · Đáp án: clearly/)
  assert.match(report, /- Gõ lại từ: đúng 15\/16\n[^]*## Còn cần ôn\ntest-v1, test-g2, test-g3, test-g4, 01-w2\n/)
  assert.match(report, /zebra/) // Only what is still in this tab.
  await shot(page, 'export')
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('.course button >> text=Tải file .md')])
  assert.match(file.suggestedFilename(), /^daylish-toeic-\d{4}-\d\d-\d\d\.md$/)
  assert.equal(require('node:fs').readFileSync(await file.path(), 'utf8'), report)
  await press('Escape')
  await card(page, /Ngày 2: Lịch trình chuyến công tác.*Hôm nay bạn đã xong ngày 1.*Bắt đầu học/s)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function skipTest(browser, site) {
  const page = await open(browser, site, 1280)
  await page.click('#courseCard button >> text=Bỏ qua, vào ngày 1')
  assert.equal(await page.textContent('.courseWord'), 'reschedule')
  await page.keyboard.press('Escape')
  await card(page, /Ngày 1.*Bận\? Học 10 phút/s)
  // "h" in the writing box is text.
  await page.click('#grammar')
  await page.fill('#sentence', '')
  await page.locator('#sentence').press('h')
  assert.equal(await page.evaluate(() => extra.open), false)
  // Damaged storage starts over instead of breaking the page.
  await page.evaluate(() => localStorage.setItem('daylish.v8.course.' + profile, '{"units":3'))
  await page.reload()
  await card(page, /Kiểm tra đầu vào/)
  assert.deepEqual(page.errors, [])
  await page.close()
}

// Every kind of screen can be the first one after coming back.
async function resume(browser, site) {
  const page = await open(browser, site, 1280)
  const screens = 16 + 4 + 14 + 10 + 16 + 1 + 3
  for (let at = 0; at <= screens; at++) {
    const title = await page.evaluate(([at, screens]) => {
      if (extra.open) extra.close()
      const key = 'daylish.v8.course.' + profile
      localStorage.setItem(key, JSON.stringify({ units: { '01': { at, n: screens, picks: {}, review: [] } }, wrong: [] }))
      course.reload()
      course.open('01')
      return document.querySelector('.course h3')?.textContent
    }, [at, screens])
    assert.ok(title, 'screen ' + at)
    if (at === screens) assert.equal(title, 'Xong phần này')
  }
  assert.deepEqual(page.errors, [])
  await page.close()
}

;(async () => {
  const server = await serve()
  const site = 'http://127.0.0.1:' + server.address().port + '/'
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await Promise.all([flow(browser, site, 1366), flow(browser, site, 360), skipTest(browser, site), resume(browser, site)])
    console.log('course ok')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
