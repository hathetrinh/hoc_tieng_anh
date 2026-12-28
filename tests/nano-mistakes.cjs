// "Sổ lỗi của tôi" on the self-study page, with a stand-in for the model.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { serve } = require('./nano-server.cjs')
const drills = require('../assets/tutor/drills.json')

const source = fs.readFileSync('src/nano/grade.js', 'utf8')
for (const [title, { rule, items }] of Object.entries(drills)) {
  assert(source.includes("'" + title + "'"), title + ' is a title the page uses')
  assert(rule && items.length === 4, title)
  for (const [sentence, right, wrong] of items) {
    assert.equal(sentence.split('___').length, 2, sentence)
    assert(right && wrong && right !== wrong, sentence)
  }
}

const day = (n) => new Date('2026-12-' + n + 'T10:00:00')
async function test(browser, site, width) {
  const context = await browser.newContext({ viewport: { width, height: 800 } })
  const errors = []
  await context.addInitScript(() => {
    window.models = [{ get url() { return nanoModel }, remove: async () => {} }]
    window.verdict = ''
    window.reply = async () => ({ text: verdict, finish_reason: 'stop' })
  })
  const page = await context.newPage()
  page.setDefaultTimeout(4000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.clock.setFixedTime(day(10))
  await page.goto(site + 'self-study.html')
  await page.waitForFunction(() => /đang bật/.test(nanoText.textContent))
  const card = page.locator('#mistakeCard')
  const input = page.locator('#sentence')
  const active = () => page.evaluate(() => document.activeElement.textContent)
  const stored = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem(mistakeKey)))
  const say = async (text, verdict) => {
    await page.evaluate((x) => (window.verdict = x), verdict)
    await input.fill(text)
    await input.press('Enter')
    await page.waitForSelector('#feedback .good h3')
  }
  assert(await card.isHidden())

  // Each kind counts once a sentence, and rechecking while fixing adds nothing.
  await page.click('#grammar')
  await say(
    'I go to the zoo and buy a orange.',
    'fit|tense|I went to the zoo and bought an orange.',
  )
  const once = await stored()
  assert.equal(once['Thì quá khứ'].count, 1)
  assert.equal(once['Mạo từ'].count, 1)
  await say(
    'I went to the zoo and buy a orange.',
    'fit|tense|I went to the zoo and bought an orange.',
  )
  assert.deepEqual(await stored(), once)
  // Capital letters are not a mistake to practise, and a right sentence adds nothing.
  await say('i went to the zoo.', 'fit|none|I went to the zoo.')
  assert.deepEqual(await stored(), once)
  await say('We eat rice yesterday.', 'fit|tense|We ate rice yesterday.')
  await say('My brother sleep early.', 'fit|tense|My brother slept early.')
  assert.equal((await stored())['Thì quá khứ'].count, 3)
  // Only kinds and numbers are stored.
  assert.doesNotMatch(JSON.stringify(await stored()), /zoo|rice|brother/)

  // The practice is offered now and asked for the next day.
  await page.click('#homeTab')
  assert.match(await card.textContent(), /Sổ lỗi của tôi.*Thì quá khứ · 3 lần/)
  await page.clock.setFixedTime(day(11))
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  assert.match(await card.textContent(), /Hôm nay luyện lại/)
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  )
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + '/card-' + width + '.png' })

  // Leaving in the middle keeps the invitation. The whole drill works by keyboard.
  await card.locator('.primary').click()
  await page.keyboard.press('Escape')
  assert.match(await card.textContent(), /Hôm nay luyện lại/)
  await card.locator('.primary').press('Enter')
  await page.keyboard.press('1')
  assert.match(await page.textContent('#extra .verdict'), /Chưa đúng/)
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + '/drill-' + width + '.png' })
  for (const [i, [sentence, right]] of drills['Thì quá khứ'].items.entries()) {
    assert.match(await page.textContent('#extra h3'), new RegExp(i + 1 + ' / 4'))
    await page.keyboard.press(i % 2 ? '1' : '2')
    assert(
      (await page.textContent('#extra')).includes(sentence.replace('___', right)),
    )
    await page.keyboard.press('Enter')
  }
  assert.match(await page.textContent('#extra'), /đã luyện xong/)
  assert.equal(await active(), 'Viết câu của tôi')
  assert.equal((await stored())['Thì quá khứ'].fresh, 0)
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => document.activeElement.id === 'sentence')
  await page.click('#homeTab')
  assert.doesNotMatch(await card.textContent(), /Hôm nay luyện lại/)

  // The book lists every kind and can be erased, with a way back.
  await card.getByText('Xem sổ lỗi').click()
  assert.equal(await page.locator('#extra .mistake').count(), 2)
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + '/book-' + width + '.png' })
  const before = await stored()
  await page.getByText('Xóa sổ lỗi', { exact: true }).click()
  assert.equal(await stored(), null)
  await page.locator('#extra .deleted button').click()
  assert.deepEqual(await stored(), before)
  await page.getByText('Xóa sổ lỗi', { exact: true }).click()
  await page.keyboard.press('Escape')
  await card.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => document.activeElement.id), 'homeTab')

  // Broken data is ignored.
  await page.evaluate(() => localStorage.setItem(mistakeKey, '{"x":{"count":"a"}}'))
  await page.reload()
  await page.waitForSelector('#threeCard')
  assert(await card.isHidden())
  assert.deepEqual(errors, [])
  await context.close()
}

;(async () => {
  const server = await serve()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const site = 'http://127.0.0.1:' + server.address().port + '/'
    await Promise.all([1280, 375].map((width) => test(browser, site, width)))
    console.log('Mistake book tests passed')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
