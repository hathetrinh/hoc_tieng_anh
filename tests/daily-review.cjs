// Review comes before new lessons, answered words can be looked at again, and one word can be
// practised through all six skills. Build first: NANO_MODEL=any-file python3 scripts/package_site.py
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')

async function open(browser, site, width, days, more = {}) {
  const page = await browser.newPage({ viewport: { width, height: 800 } })
  page.setDefaultTimeout(5000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.addInitScript(() => { HTMLMediaElement.prototype.play = async () => {} })
  await page.goto(site + 'self-study.html')
  // Finished lessons whose words are all due today.
  await page.evaluate(([days, more]) => {
    const units = { test: { at: 99, picks: {}, review: [], done: true } }
    const words = {}
    for (const unit of courseUnits.filter((x) => days.includes(x.id))) {
      const picks = {}
      for (const q of [...unit.grammar.flatMap((x) => x.questions), ...unit.listening.flatMap((x) => x.questions), ...unit.reading.questions]) picks[q.id] = q.answer
      unit.words.forEach((word, i) => {
        picks[word.id] = picks['type.' + word.id] = i % 3
        words[word.id] = [0, plan.day(), 0]
      })
      units[unit.id] = { at: 99, picks, review: [], done: true, on: plan.day(-1) }
    }
    const today = more.today && { on: plan.day(), count: more.today }
    localStorage.setItem('daylish.v8.course.' + profile, JSON.stringify({ units, wrong: [], due: {}, words, today }))
  }, [days, more])
  await page.reload()
  await page.evaluate(() => document.activeElement.blur())
  return page
}
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('daylish.v8.course.' + profile)))
const text = (page, selector = '.course') => page.textContent(selector)
const fits = (page) => page.evaluate(() => extra.scrollWidth <= extra.clientWidth && document.documentElement.scrollWidth <= innerWidth)
const answer = async (page, value) => {
  await page.fill('.memoryRound label input', value)
  await page.keyboard.press('Enter')
}

async function lookBack(browser, site, width) {
  const page = await open(browser, site, width, ['01', '02'])
  const press = (key) => page.keyboard.press(key)
  assert.match(await text(page, '#reviewCard'), /Ôn 28 từ đã học.*Ngày 1.*16 từ.*Ngày 2.*12 từ/)
  assert.ok(await fits(page))
  await press('o')
  const back = page.getByRole('button', { name: 'Từ trước' })
  const forth = page.getByRole('button', { name: 'Từ sau' })
  assert.ok(await back.isDisabled() && await forth.isDisabled())
  await answer(page, 'reschedule')
  await press('Enter')
  await answer(page, 'wrong')
  await press('Enter')
  const before = await stored(page)
  // What was typed stays while an earlier word is on screen, and nothing is graded again.
  await page.fill('.memoryRound label input', 'atten')
  await back.click()
  assert.match(await text(page), /agenda.*Bạn chưa nhớ từ này.*kết quả giữ nguyên/)
  await press('ArrowLeft')
  assert.match(await text(page), /reschedule.*Bạn đã trả lời đúng/)
  assert.ok(await back.isDisabled())
  assert.ok(await fits(page))
  assert.ok(await page.locator('.roundDots button').nth(3).isDisabled(), 'a later word cannot be opened early')
  await page.locator('.roundDots button').nth(2).click()
  assert.equal(await page.inputValue('.memoryRound label input'), 'atten')
  await press('ArrowLeft') // Moves the caret in a box with text.
  assert.equal(await page.inputValue('.memoryRound label input'), 'atten')
  assert.deepEqual(await stored(page), before)
  assert.equal(before.today.count, 2)

  // From an answered word into its skills, and back to the same place.
  await back.click()
  await page.click('.course >> text=Luyện từ này')
  assert.equal(await page.locator('.skillTabs button').count(), 6)
  await press('Escape')
  assert.match(await text(page), /agenda.*Bạn chưa nhớ từ này/)
  await press('Escape')
  await page.waitForFunction(() => !extra.open && /Ôn tiếp/.test(reviewCard.textContent))
  assert.match(await text(page, '#reviewCard'), /Hôm nay đã ôn 2 từ/)
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function sixSkills(browser, site, width) {
  const page = await open(browser, site, width, ['01', '02'])
  await page.keyboard.press('Alt+6')
  assert.match(await text(page, '.bankList'), /Ngày 1 · Mời họp và đổi giờ họp16 từ/)
  await page.selectOption('.memoryBank select', { label: 'Ngày 2 · Lịch trình chuyến công tác' })
  assert.equal(await page.locator('.bankList article').count(), 12)
  assert.ok(await fits(page))
  const schedule = (await stored(page)).words
  await page.locator('.practiseWord').nth(1).click() // depart
  const tab = (name) => page.locator('.skillTabs button', { hasText: name })
  const next = () => page.locator('.course .courseSplit .primary').click()
  const vi = await page.evaluate(() => courseUnits[2].words[1].vi)
  await tab('Chọn nghĩa').first().click()
  await page.getByRole('button', { name: vi, exact: true }).click()
  assert.ok(await fits(page))
  assert.match(await text(page, '.course .primary'), /Tiếp · Nghe và chọn nghĩa/)
  await next()
  await page.locator('[data-key="r"]').click()
  await page.getByRole('button', { name: vi, exact: true }).click()
  await next()
  await answer(page, 'departed')
  // Trying again is practice. Only the first try counts.
  await page.click('.course >> text=Làm lại')
  await answer(page, 'depart')
  await next()
  await answer(page, 'depart')
  await next()
  await answer(page, 'We depart at noon.')
  await page.click('.course >> text=Đúng rồi')
  await page.locator('.wordVoice').waitFor()
  assert.ok(await fits(page))
  await page.click('.course >> text=Mình đọc giống mẫu')
  // All six are done, so the next word of the lesson follows.
  assert.match(await text(page, '.wordPlace'), /Ngày 2.*từ 3 \/ 12/)
  const { words, wordSkills } = await stored(page)
  assert.deepEqual(wordSkills['02-w2'].scores.map((x) => [x.hits, x.tries]), [[1, 1], [1, 1], [0, 1], [1, 1], [1, 1], [1, 1]])
  assert.deepEqual(words, schedule, 'practice keeps the dates')
  await page.getByRole('button', { name: 'Từ sau' }).click()
  assert.match(await text(page, '.wordPlace'), /từ 4 \/ 12/)
  // The bank keeps its filter and shows the word that was open last. Escape leaves one level.
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('.bankList article').count(), 12)
  assert.equal(await page.evaluate(() => document.activeElement.closest('article').dataset.word), '02-w4')
  await page.keyboard.press('Shift+Tab') // Ôn từ này
  await page.keyboard.press('Enter')
  await page.click('.course >> text=Chưa nhớ')
  await page.click('.course >> text=Luyện từ này')
  for (const level of ['.recallFeedback', '.bankList']) {
    await page.keyboard.press('Escape')
    assert.ok(await page.isVisible(level), level)
  }
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function enough(browser, site) {
  // Thirty words are enough for a day. With many left, the lesson can wait, but stays open.
  let page = await open(browser, site, 1366, ['01', '02'], { today: 29 })
  assert.match(await text(page, '#reviewCard'), /Ôn 1 từ đã học.*27 từ nữa để ngày mai/)
  await page.keyboard.press('o')
  await answer(page, 'reschedule')
  await page.keyboard.press('Enter')
  assert.match(await text(page, '.nextStep'), /Nên để bài mới sang ngày mai.*Hôm nay ôn 30 từ là đủ\. 27 từ còn lại.*Vẫn học bài/)
  await page.click('.nextStep >> text=Vẫn học bài')
  await page.waitForFunction(() => /Ngày 3/.test(document.getElementById('extraTitle')?.textContent))
  assert.deepEqual(page.errors, [])
  await page.close()

  // A new day starts a new count, and a word typed right three times over eleven days is firm.
  page = await open(browser, site, 1366, ['01'])
  const kinds = []
  for (const word of await page.evaluate(() => [courseUnits[1].words[0]])) {
    for (let i = 0; i < 4; i++) {
      await page.evaluate((id) => {
        const key = 'daylish.v8.course.' + profile
        const saved = JSON.parse(localStorage.getItem(key))
        for (const [name, row] of Object.entries(saved.words)) row[1] = plan.day(name === id ? 0 : 9)
        saved.today = { on: plan.day(-1), count: 30 }
        localStorage.setItem(key, JSON.stringify(saved))
        course.reload()
        course.open('words')
      }, word.id)
      kinds.push((await text(page, '.course .courseKind')).replace('Kỹ năng · ', ''))
      if (i === 1) {
        await page.locator('[data-key="r"]').click()
        await page.getByRole('button', { name: word.vi, exact: true }).click()
      } else await answer(page, i === 3 ? word.example : word.en)
      await page.locator('.course .courseSplit .primary').click()
      assert.equal((await stored(page)).today.count, 1)
      await page.keyboard.press('Escape')
    }
    assert.deepEqual((await stored(page)).words[word.id].slice(0, 2), [4, await page.evaluate(() => plan.day(30))])
  }
  assert.deepEqual(kinds, ['Tự gõ từ', 'Nghe và chọn nghĩa', 'Điền từ', 'Đặt câu'])
  assert.deepEqual(page.errors, [])
  await page.close()
}

async function lesson(browser, site, width) {
  const page = await open(browser, site, width, ['01'])
  await page.evaluate(() => course.open('02', ['Từ vựng']))
  await page.keyboard.press('1')
  await page.keyboard.press('Enter')
  const second = await text(page, '.courseWord')
  const place = (await stored(page)).units['02']
  await page.keyboard.press('ArrowLeft')
  assert.match(await text(page), /itinerary.*(Đúng rồi|Đáp án)/)
  assert.ok(await fits(page))
  await page.click('.course >> text=Luyện từ này')
  assert.equal(await page.locator('.skillTabs').count(), 1)
  await page.keyboard.press('Escape')
  assert.match(await text(page), /itinerary.*(Đúng rồi|Đáp án)/)
  assert.deepEqual((await stored(page)).units['02'], place)
  await page.getByRole('button', { name: 'Câu sau' }).click()
  assert.equal(await text(page, '.courseWord'), second)
  assert.ok(await page.getByRole('button', { name: 'Câu sau' }).isDisabled())
  await page.keyboard.press('Escape')
  // A test never shows its answers.
  await page.evaluate(() => course.open('07'))
  await page.keyboard.press('1')
  assert.equal(await page.locator('.pageTurns').count(), 0)
  assert.deepEqual(page.errors, [])
  await page.close()
}

;(async () => {
  const server = await serve()
  const site = 'http://127.0.0.1:' + server.address().port + '/'
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await Promise.all([lookBack(browser, site, 1366), lookBack(browser, site, 360), sixSkills(browser, site, 1366), sixSkills(browser, site, 360), enough(browser, site), lesson(browser, site, 1366), lesson(browser, site, 360)])
    console.log('daily review ok')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
