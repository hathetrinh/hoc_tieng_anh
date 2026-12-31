// The 30-day plan: what the learner says first, the goals of a day, doing one part again,
// the short day, mistakes that come back later, the weekly check and the map.
// Build first: NANO_MODEL=any-file python3 scripts/package_site.py
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')

async function open(browser, site, width = 1366) {
  const page = await browser.newPage({ viewport: { width, height: 800 } })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.addInitScript(() => { HTMLMediaElement.prototype.play = async () => {} })
  await page.goto(site + 'self-study.html')
  return page
}
// Finishes units with every answer right, except the ones named in wrong.
const finish = (page, ids, wrong = [], extraState = {}) =>
  page.evaluate(([ids, wrong, extraState]) => {
    const units = {}
    for (const unit of courseUnits.filter((x) => ids.includes(x.id))) {
      const picks = {}
      const put = (id, answer) => (picks[id] = wrong.includes(id) ? (answer + 1) % 3 : answer)
      ;(unit.words ?? []).forEach((word, i) => { put(word.id, i % 3); picks['type.' + word.id] = wrong.includes('type.' + word.id) ? -1 : i % 3 })
      for (const q of [...(unit.vocabulary ?? []), ...unit.grammar.flatMap((x) => x.questions), ...unit.listening.flatMap((x) => x.questions), ...unit.reading.questions]) put(q.id, q.answer)
      units[unit.id] = { at: 99, picks, review: [], done: true }
    }
    localStorage.setItem('daylish.v8.course.' + profile, JSON.stringify({ units, wrong: [], due: {}, ...extraState }))
    course.reload()
  }, [ids, wrong, extraState])
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.course.' + profile)))
const text = (page, selector = '.course') => page.textContent(selector)
const fits = (page) => page.evaluate(() => extra.scrollWidth <= extra.clientWidth && document.documentElement.scrollWidth <= innerWidth)

// Answers the rest of a round by typing or choosing, until it ends.
async function answerRound(page) {
  for (let i = 0; i < 30 && !(await page.locator('.nextStep').count()); i++) {
    const right = await page.evaluate(() => {
      const all = [...courseUnits.flatMap((unit) => unit.words ?? []), ...favorites.map((en) => ({ en, vi: words[en].senses[savedSenses.get(en) ?? 0].meaning }))]
      const shown = document.querySelector('.memoryRound .courseWord').textContent
      return all.find((x) => x.vi === shown)?.en
    })
    assert.ok(right)
    await page.fill('.memoryRound label input', right)
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
  }
}

async function wayIn(browser, site, width) {
  const page = await open(browser, site, width)
  await page.keyboard.press('Alt+h')
  const fields = page.locator('.planForm input')
  await fields.nth(0).fill('999')
  await page.click('.planForm .primary')
  assert.ok(await page.isVisible('.planForm'), 'a score over 495 is refused')
  await fields.nth(0).fill('280')
  await fields.nth(1).fill('320')
  await page.selectOption('.planForm select >> nth=0', '750')
  await fields.nth(2).fill(await page.evaluate(() => plan.day(10)))
  await page.selectOption('.planForm select >> nth=1', '15')
  assert.ok(await fits(page))
  await page.click('.planForm .primary')
  // Four misses in a row end an area, so a beginner is not asked everything.
  for (let i = 0; i < 16; i++) await page.keyboard.press(String(await page.locator('.choice').count()))
  assert.match(await text(page), /Xong bài kiểm tra/)
  const said = await text(page)
  assert.match(said, /Từ vựng0 \/ 4Mức: Cần xây nềnNgữ pháp0 \/ 4.*Nghe0 \/ 4.*Đọc hiểu0 \/ 4/)
  assert.match(said, /Điểm gần nhất 600 \(Nghe 280, Đọc 320\), còn 150 điểm tới mục tiêu 750/)
  assert.match(said, /Còn 10 ngày tới ngày thi.*Lộ trình xong sau ngày thi/)
  assert.equal(await page.evaluate(() => plan.summary(30)[1].includes(plan.shown(plan.day(59)))), true) // Two sittings a day.
  assert.ok(await fits(page))
  await page.keyboard.press('Escape')
  // With 15 minutes, a day begins with its short half: old mistakes and the text.
  await page.waitForFunction(() => /Ngày 1/.test(courseCard.textContent))
  await page.click('#courseCard .primary')
  assert.match(await text(page), /Ôn câu sai · 1 \/ 8/)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function goals(browser, site) {
  const page = await open(browser, site)
  const listening = ['01-l1', '01-l2', '01-l3', '01-l4']
  await finish(page, ['test', '01'], listening)
  // The part that was missed comes before the next day, and only that part.
  assert.match(await text(page, '#courseCard'), /Ngày 1.*Còn 1 mốc.*○ Nghe6 \/ 8.*Làm lại Nghe.*Sang ngày 2/s)
  await page.click('#courseCard .primary')
  const answers = await page.evaluate(() => courseUnits[1].listening.flatMap((x) => x.questions.map((q) => q.answer)))
  assert.equal(answers.length, 10)
  for (const answer of answers) {
    assert.match(await text(page, '.course > h3'), /^Nghe/)
    await page.keyboard.press(String(answer + 1))
    await page.keyboard.press('Enter')
  }
  assert.match(await text(page), /✓ Nghe10 \/ 10.*đã đạt mọi mốc/)
  // Doing it again badly later does not take the goal away.
  await page.keyboard.press('Escape')
  await page.evaluate(() => course.open('01', ['Nghe']))
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press(String(((answers[i] + 1) % 3) + 1))
    await page.keyboard.press('Enter')
  }
  assert.match(await text(page), /đã đạt mọi mốc/)
  assert.ok((await stored(page)).units['01'].met.includes('Nghe'))
  assert.equal((await stored(page)).wrong.length, 10)
  await page.keyboard.press('Escape')

  // A short day: the text now, the rest later, from the first thing not done.
  await finish(page, ['test', '01'])
  await page.click('#courseCard >> text=Bận? Học 10 phút')
  for (const answer of await page.evaluate(() => courseUnits[2].reading.questions.map((q) => q.answer))) {
    await page.keyboard.press(String(answer + 1))
    await page.keyboard.press('Enter')
  }
  assert.match(await text(page), /Xong phần này✓ Đọc hiểu4 \/ 4○ Ngữ pháp0 \/ 8 · cần 6/)
  await page.keyboard.press('Enter')
  assert.equal(await text(page, '.courseWord'), 'itinerary')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => /Học tiếp/.test(courseCard.innerText) && !/Bận/.test(courseCard.innerText))

  // The rest skips what was read already.
  const stages = await page.evaluate(() => {
    const key = 'daylish.v8.course.' + profile
    const saved = JSON.parse(localStorage.getItem(key))
    courseUnits[2].words.forEach((word, i) => (saved.units['02'].picks[word.id] = i % 3))
    delete saved.units['02'].n
    localStorage.setItem(key, JSON.stringify(saved))
    course.reload()
    course.open('02')
    return document.querySelector('.course > h3').textContent
  })
  assert.equal(stages, 'Ngữ pháp')
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function comingBack(browser, site) {
  const page = await open(browser, site)
  const at = (step, ahead) => page.evaluate(([step, ahead]) => [step, plan.day(ahead)], [step, ahead])
  // A word comes back as typing, a question as a question. What is not due stays away.
  await finish(page, ['test', '01'], [], {
    wrong: ['01-w2', 'test-g1', 'test-g2'],
    due: { '01-w2': await at(0, 0), 'test-g1': await at(2, -1), 'test-g2': await at(1, 2) },
  })
  await page.click('#courseCard >> text=Ôn câu sai (2)')
  assert.match(await text(page), /chương trình họp/)
  await page.keyboard.type('agenda')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.press(String(await page.evaluate(() => courseUnits[0].grammar[0].questions[0].answer + 1)))
  await page.keyboard.press('Enter')
  assert.match(await text(page), /Đúng 2 \/ 2 câu/)
  // Right for the third time: gone. The others wait longer.
  const saved = await stored(page)
  assert.deepEqual(saved.wrong, ['01-w2', 'test-g2'])
  assert.deepEqual(saved.due, { '01-w2': await at(1, 3), 'test-g2': await at(1, 2) })
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !/Ôn câu sai \(/.test([...document.querySelectorAll('#courseCard button:not([hidden])')].map((x) => x.textContent).join()))
  // Progress from before the plan had no dates or typed words.
  await page.evaluate(() => {
    const key = 'daylish.v8.course.' + profile
    const saved = JSON.parse(localStorage.getItem(key))
    delete saved.due
    for (const id of Object.keys(saved.units['01'].picks)) if (/^type|r4$/.test(id)) delete saved.units['01'].picks[id]
    localStorage.setItem(key, JSON.stringify(saved))
    course.reload()
  })
  assert.match(await text(page, '#courseCard'), /✓ Nói và viết/)
  assert.match(await text(page, '#courseCard'), /Làm lại Gõ lại từ.*Ôn câu sai \(2\)/)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function words(browser, site, width) {
  const page = await open(browser, site, width)
  const day = (ahead) => page.evaluate((ahead) => plan.day(ahead), ahead)
  // Words learned before the schedule are due; one that waits or is on the list of mistakes is not.
  await finish(page, ['test', '01'], [], {
    wrong: ['01-w2'],
    due: { '01-w2': [0, await day(1)] },
    words: { '01-w1': [2, await day(0), 0], '01-w3': [3, await day(5), 0] },
  })
  // The home page asks for the review first and says which lesson the words are from.
  assert.match(await text(page, '#reviewCard'), /Ôn 14 từ đã học.*Ngày 1 · Mời họp và đổi giờ họp14 từ.*Khoảng 3 phút/)
  assert.ok(await fits(page))
  await page.evaluate(() => document.activeElement.blur())
  await page.keyboard.press('o')
  const word = (id) => page.evaluate((id) => courseUnits[1].words.find((x) => x.id === id), id)
  // The words were typed in the lesson, so typing comes first, without the answer in view.
  const missed = await word('01-w4')
  assert.match(await text(page), /Nhớ từ · 1 \/ 10/)
  assert.ok((await text(page)).includes(missed.vi) && !(await text(page)).includes(missed.example))
  assert.ok(await fits(page))
  await page.keyboard.type('wrong')
  await page.keyboard.press('Enter')
  assert.ok((await text(page)).includes(missed.example))
  assert.ok(await fits(page))
  await page.keyboard.press('Enter')
  await answerRound(page)
  assert.match(await text(page), /Bạn đã ôn 10 từ.*Nhớ ngay lần đầu · 9\/10.*Đã tự sửa đúng · available.*Còn 4 từ hôm nay/)
  assert.ok(await fits(page))
  await page.keyboard.press('Enter')
  await answerRound(page)
  assert.match(await text(page), /Bạn đã ôn 4 từ.*Hôm nay đã ôn 14 từ · Nhớ chắc 2 \/ 16.*Sẵn sàng học bài.*Ngày 2/)
  const saved = (await stored(page)).words
  assert.deepEqual(saved['01-w4'], [0, await day(1), 1])
  assert.deepEqual(saved['01-w5'], [1, await day(3), 0])
  assert.deepEqual(saved['01-w1'], [3, await day(14), 0])
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !extra.open && reviewCard.hidden && /đã ôn 14 từ.*Ngày mai có 1 từ/.test(courseCard.textContent))
  // A word met in a lesson enters the schedule.
  await page.evaluate(() => course.open('02', ['Từ vựng']))
  await page.keyboard.press('1')
  assert.deepEqual((await stored(page)).words['02-w1'], [0, await day(1), 0])
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function savedWords(browser, site, width) {
  const page = await open(browser, site, width)
  const key = await page.evaluate(() => favoritesKey)
  await page.keyboard.press('Alt+6')
  assert.match(await text(page), /không có từ nào cần ôn.*từ bạn lưu trong từ điển/)
  await page.keyboard.press('Escape')
  // Saved from the lesson words and from a dictionary part, and one that a lesson taught.
  await finish(page, ['test', '01'], [], { words: Object.fromEntries(await page.evaluate(() => courseUnits[1].words.map((x) => [x.id, [1, plan.day(3), 0]]))) })
  const taught = await page.evaluate(() => courseUnits[1].words[1].en)
  await page.evaluate(([key, taught]) => localStorage.setItem(key, JSON.stringify([['light', 1], ['umbrella', 0], [taught, 0]])), [key, taught])
  await page.reload()
  assert.match(await text(page, '#reviewCard'), /Ôn 2 từ đã học.*Từ điển · Từ bạn lưu2 từ/)
  await page.click('#reviewCard .primary')
  // A saved word was never typed, so its meaning is chosen first.
  const want = await page.evaluate(() => [words.light.senses[1].meaning, words.umbrella.senses[0].meaning])
  assert.equal(await text(page, '.courseWord'), 'light')
  assert.ok(await fits(page))
  await page.getByRole('button', { name: want[0], exact: true }).click()
  await page.keyboard.press('Enter')
  assert.equal(await text(page, '.courseWord'), 'umbrella')
  await page.click('.course >> text=Chưa nhớ')
  assert.ok((await text(page)).includes(want[1]))
  assert.ok(await fits(page))
  await page.keyboard.press('Enter')
  await answerRound(page)
  assert.match(await text(page), /Nhớ ngay lần đầu · 1\/2.*umbrella/)
  const after = (await stored(page)).words
  assert.deepEqual(after['my.light'], [1, await page.evaluate(() => plan.day(3)), 0])
  assert.deepEqual(after['my.umbrella'], [0, await page.evaluate(() => plan.day(1)), 1])
  assert.equal(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)).length, key), 3)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function twoTexts(browser, site, width) {
  const page = await open(browser, site, width)
  await page.evaluate(() => course.open('08', ['Đọc hiểu']))
  assert.match(await text(page, '.course article'), /Total due: \$1,790.*From: Priya Nair/s)
  assert.ok(await fits(page))
  for (const answer of await page.evaluate(() => courseUnits.find((x) => x.id === '08').reading.questions.map((q) => q.answer))) {
    await page.keyboard.press(String(answer + 1))
    if (await page.locator('details').count()) assert.match(await text(page, 'details'), /Tổng phải trả.*trước ngày 9\/10/s)
    await page.keyboard.press('Enter')
  }
  assert.match(await text(page), /Đọc hiểu6 \/ 6/)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function week(browser, site, width) {
  const page = await open(browser, site, width)
  const grammar = await page.evaluate(() => courseUnits.find((x) => x.id === '07').grammar[0].questions.map((q) => q.id))
  await finish(page, ['test', '01', '02', '03', '04', '05', '06'], ['04-g1', '04-g2'])
  await page.evaluate(() => course.open('07'))
  const all = await page.evaluate(() => {
    const unit = courseUnits.find((x) => x.id === '07')
    return [...unit.vocabulary, ...unit.grammar[0].questions, ...unit.listening.flatMap((x) => x.questions), ...unit.reading.questions].map((q) => [q.id, q.answer, q.options.length])
  })
  for (const [id, answer, count] of all) {
    assert.doesNotMatch(await text(page), /Đúng rồi|Chưa đúng/)
    await page.keyboard.press(String((grammar.includes(id) ? (answer + 1) % count : answer) + 1))
  }
  const result = await text(page)
  assert.match(result, /Xong ngày 7.*Ngữ pháp0 \/ 6Đầu vào: 100% · Giờ: 0%.*Phần dưới 60%/)
  assert.ok(await fits(page))
  // The day that went worst in that area is offered.
  await page.click('.course button >> text=Ôn Ngữ pháp · ngày 4')
  assert.match(await text(page), /V-ing hay to V/)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => /Ngày 8/.test(courseCard.textContent))

  await page.click('#courseCard >> text=Bản đồ 30 ngày')
  assert.equal(await page.locator('.mapDay').count(), 30)
  assert.equal(await page.locator('.mapDay:disabled').count(), 22)
  assert.match(await text(page), /7 \/ 30ngày đã xong76từ tự gõ đúng0 \/ 76từ nhớ chắc/)
  assert.ok(await fits(page))
  await page.locator('.mapDay').nth(2).click()
  assert.match(await text(page), /Xong ngày 3/)
  await page.keyboard.press('Escape')

  // One day opens after another, and a repeated listening mistake is named.
  await finish(page, ['test', '01'], ['01-l1', '01-l6', '01-l8', '01-l10'])
  await page.evaluate(() => {
    const key = 'daylish.v8.course.' + profile
    const saved = JSON.parse(localStorage.getItem(key))
    Object.assign(saved.units['01'].picks, { '01-l1': 2, '01-l6': 0, '01-l8': 0, '01-l10': 0 })
    localStorage.setItem(key, JSON.stringify(saved))
    course.reload()
    course.open('map')
  })
  assert.equal(await page.locator('.mapDay:disabled').count(), 28)
  assert.match(await text(page), /4 \/ 4 lần nghe sai, đáp án bạn chọn có từ vừa nghe thấy/)
  await page.click('.course >> text=Luyện nghe thêm')
  await page.waitForSelector('.listenHub')
  assert.deepEqual(page.errors, [])
  await page.close()
}

;(async () => {
  const server = await serve()
  const site = 'http://127.0.0.1:' + server.address().port + '/'
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await Promise.all([wayIn(browser, site, 1366), wayIn(browser, site, 360), goals(browser, site), comingBack(browser, site), words(browser, site, 1366), words(browser, site, 360), savedWords(browser, site, 1366), savedWords(browser, site, 360), twoTexts(browser, site, 1366), twoTexts(browser, site, 360), week(browser, site, 1366), week(browser, site, 360)])
    console.log('plan ok')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
