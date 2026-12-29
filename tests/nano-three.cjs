// "Ba câu về tôi" on the Nano test page, with a stand-in for the model.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')
const trained = require('../scripts/nano/questions.json')

const day = (n, time = '10:00:00') =>
  new Date('2026-12-' + String(n).padStart(2, '0') + 'T' + time)
async function test(browser, site, width) {
  const context = await browser.newContext({ viewport: { width, height: 800 } })
  const errors = []
  // Every tab starts with the model on the device, so it opens by itself.
  await context.addInitScript(() => {
    window.models = [{ get url() { return nanoModel }, remove: async () => {} }]
    window.prompts = []
    window.verdict = 'fit|none|'
    window.reply = async ({ prompt }) => {
      prompts.push(prompt)
      const said = prompt.match(/Answer: (.*?)<\|im_end/)[1]
      return { text: verdict + said, finish_reason: 'stop' }
    }
  })
  async function open() {
    const page = await context.newPage()
    page.setDefaultTimeout(4000)
    page.on('pageerror', (e) => errors.push(e.message))
    await page.clock.setFixedTime(day(10))
    await page.goto(site + 'self-study.html')
    await page.waitForFunction(() => /đang bật/.test(nanoText.textContent))
    return page
  }
  const page = await open()
  const input = page.locator('#sentence')
  const card = page.locator('#threeCard')
  const start = page.locator('#threeCard .primary')
  const next = page.locator('#feedback .primary')
  const bar = () => page.textContent('#threeBar')
  const noOverflow = async () =>
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  const say = async (text, verdict = 'fit|none|') => {
    await page.evaluate((x) => (window.verdict = x), verdict)
    await input.fill(text)
    await input.press('Enter')
    await page.waitForSelector('#feedback section')
  }

  // Only questions that the model was trained on, with the same time.
  const used = await page.evaluate(() => threeQuestions.flat())
  for (const { id, question, time } of used) {
    const match = trained.find((x) => x.id === id)
    assert.deepEqual(
      [match.question, match.time, match.split],
      [question, time, 'train'],
    )
  }

  // A draft written before the round comes back after it.
  await page.click('#grammar')
  await input.fill('My own draft')
  assert.equal(await input.getAttribute('placeholder'), 'Viết một câu tiếng Anh…')
  assert(await page.isHidden('#suggestHint'))
  await noOverflow()
  // Free writing leads straight to the round.
  await page.click('#threeInvite button')
  assert.match(await bar(), /Câu 1 \/ 3/)
  assert.equal(await page.textContent('#threeBar [aria-current]'), 'Đã qua')
  assert(await page.isHidden('#threeInvite'))
  await page.click('#homeTab')
  await page.click('#grammar')
  assert.equal(await input.inputValue(), 'My own draft')
  await page.click('#homeTab')
  assert.match(await start.textContent(), /^Bắt đầu$/)
  await noOverflow()
  await start.focus()
  await page.keyboard.press('Enter')
  assert.match(await bar(), /Câu 1 \/ 3/)
  assert.equal(await input.inputValue(), '')
  assert(await input.evaluate((x) => x === document.activeElement))
  await noOverflow()
  await say('I cooked rice.')
  const first = await page.evaluate(() => nanoQuestion)
  assert.equal(first.time, 'past')
  assert(
    (await page.evaluate(() => prompts.at(-1))).includes(
      'Question: ' + first.question + '\nTime: past\n',
    ),
  )
  assert.match(await page.textContent('#feedback'), /chưa phát hiện lỗi/)
  assert.doesNotMatch(await page.textContent('#feedback'), /câu đúng/i)
  assert.equal(
    await next.evaluate((x) => x.firstChild.textContent),
    'Câu tiếp theo',
  )
  await page.keyboard.press('Enter')
  assert.match(await bar(), /Câu 2 \/ 3/)

  // Going home pauses the round, and a reload keeps the step and the text.
  await input.fill('I often reed')
  await page.reload()
  await page.waitForFunction(() => /đang bật/.test(nanoText.textContent))
  assert.match(await start.textContent(), /Tiếp tục câu 2 \/ 3/)
  await page.click('#grammar')
  assert.equal(await input.inputValue(), 'My own draft')
  assert.match(await page.textContent('.hero'), /Quá khứ đơn/)
  assert(await page.isHidden('#threeBar'))
  assert.equal(await page.evaluate(() => nanoQuestion === yesterday), true)
  await page.keyboard.press('Escape')
  await page.click('#homeTab')
  await start.click()
  assert.equal(await input.inputValue(), 'I often reed')
  await page.keyboard.press('Escape')
  assert(await page.isVisible('#home'))
  await start.click()
  // A sentence with advice can be kept as it is.
  await page.evaluate(() => {
    window.reply = async () => ({
      text: 'fit|spelling|I often read.',
      finish_reason: 'stop',
    })
  })
  await input.press('Enter')
  await page.waitForSelector('#feedback .edits')
  await page.getByText('Giữ câu này, đi tiếp').click()
  assert.match(await bar(), /What will you do tomorrow\?/)
  assert.match(await page.textContent('.hero'), /Tương lai/)
  assert.equal(await page.textContent('#threeBar [aria-current]'), 'Ngày mai')

  // A plan that does not answer the question is not offered for tomorrow.
  await page.evaluate(() => {
    window.reply = async () => ({
      text: 'time|none|I visited my friend.',
      finish_reason: 'stop',
    })
  })
  await input.fill('I visited my friend.')
  await input.press('Enter')
  await page.waitForSelector('#feedback .asked')
  assert.match(
    await page.textContent('#feedback .asked'),
    /What will you do tomorrow\?/,
  )
  await page.getByText('Giữ câu này, đi tiếp').click()
  const review = page.locator('#extra')
  assert.match(await review.textContent(), /I cooked rice/)
  assert.doesNotMatch(await review.textContent(), /đến mai/)
  await noOverflow()
  await page.locator('#extra article button').nth(2).click()
  assert.equal(await input.inputValue(), 'I visited my friend.')
  await page.evaluate(() => {
    window.reply = async () => ({
      text: 'fit|none|I will visit my friend.',
      finish_reason: 'stop',
    })
  })
  await input.fill('I will visit my friend.')
  await input.press('Enter')
  await page.waitForSelector('#feedback .primary')
  await next.click()
  // Nothing is stored until the learner asks for it.
  const plan = () => page.evaluate(() => localStorage.getItem(planKey))
  assert.equal(await plan(), null)
  assert.match(
    await page.evaluate(() => document.activeElement.textContent),
    /Nhớ đến mai/,
  )
  await page.getByText('Nhớ đến mai', { exact: true }).click()
  assert.match(await plan(), /visit my friend/)
  assert.match(await review.textContent(), /Đã nhớ kế hoạch/)
  await page.keyboard.press('Escape')
  assert.match(await start.textContent(), /Xem lại ba câu/)
  assert(await start.evaluate((x) => x === document.activeElement))
  assert.doesNotMatch(await card.textContent(), /visit my friend/)

  // The next day it asks about the plan and always starts with yesterday.
  const wake = async (when) => {
    await page.clock.setFixedTime(when)
    await page.evaluate(() =>
      document.dispatchEvent(new Event('visibilitychange')),
    )
  }
  await wake(day(10, '23:59:00'))
  assert.doesNotMatch(await card.textContent(), /visit my friend/)
  await wake(day(11, '00:01:00'))
  assert.match(await card.textContent(), /I will visit my friend/)
  assert.match(await start.textContent(), /^Kể lại$/)
  await noOverflow()
  // Another profile on this device does not see the plan.
  const key = await page.evaluate(() => planKey)
  assert.equal(key, 'daylish.v8.plan.guest')
  const other = await context.newPage()
  await other.addInitScript(() =>
    localStorage.setItem(
      'daylish-account',
      JSON.stringify({ id: 'other', email: 'a@example.test' }),
    ),
  )
  await other.clock.setFixedTime(day(11))
  await other.goto(site + 'self-study.html')
  await other.waitForSelector('#threeCard')
  assert.doesNotMatch(await other.textContent('#threeCard'), /visit my friend/)
  await other.evaluate(() => localStorage.removeItem('daylish-account'))
  await other.close()
  // The first tab reloads when the profile changes and is a guest again.
  await page.waitForFunction(() => /đang bật/.test(nanoText.textContent))
  await start.click()
  assert.match(await bar(), /What did you do yesterday\?/)
  assert.match(await bar(), /không phải câu mẫu/)
  // Skipping keeps the plan, telling it removes it.
  await page.getByText('Bỏ qua', { exact: true }).click()
  assert.notEqual(await plan(), null)
  await page.getByText('Bỏ qua', { exact: true }).click()
  await page.getByText('Bỏ qua', { exact: true }).click()
  assert.match(await page.textContent('#sessionNote'), /bỏ qua cả ba câu/)
  await start.click()
  await page.evaluate(() => {
    window.reply = async () => ({
      text: 'fit|none|I visited my friend.',
      finish_reason: 'stop',
    })
  })
  await input.fill('I visited my friend.')
  await input.press('Enter')
  await page.waitForSelector('#feedback .primary')
  await next.click()
  assert.equal(await plan(), null)

  // An old plan is removed, and a broken one is ignored.
  await page.click('#homeTab')
  await page.evaluate(() =>
    localStorage.setItem(
      planKey,
      JSON.stringify({ day: dayNumber() - 2, text: 'Old plan' }),
    ),
  )
  await wake(day(11))
  assert.equal(await plan(), null)
  await page.evaluate(() => localStorage.setItem(planKey, '{'))
  await page.reload()
  await page.waitForSelector('#threeCard')
  assert(await start.isVisible())
  await page.evaluate(() => localStorage.removeItem(planKey))

  // The round works, and says so, when the browser refuses to store anything.
  const blocked = await context.newPage()
  blocked.on('pageerror', (e) => errors.push(e.message))
  await blocked.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw Error('blocked')
    }
  })
  await blocked.goto(site + 'self-study.html')
  await blocked.waitForFunction(() => /đang bật/.test(nanoText.textContent))
  await blocked.click('#threeCard .primary')
  for (let i = 0; i < 2; i++)
    await blocked.getByText('Bỏ qua', { exact: true }).click()
  await blocked.fill('#sentence', 'I will rest.')
  await blocked.press('#sentence', 'Enter')
  await blocked.click('#feedback .primary')
  await blocked.getByText('Nhớ đến mai', { exact: true }).click()
  assert.match(await blocked.textContent('#extra'), /Không cập nhật được/)

  // Without the model the samples must not judge a question they do not know.
  await page.evaluate(() => removeNano())
  assert.match(await start.textContent(), /Tải gia sư/)
  await page.evaluate(() => {
    nanoQuestion = threeQuestions[2][0]
  })
  assert.equal(
    await page.evaluate(() => tutor('Yesterday I drove to work.', 'check').kind),
    'unknown',
  )
  assert.deepEqual(errors, [])
  await context.close()
  console.log(width, 'OK')
}
async function run() {
  const server = await serve()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const site = 'http://127.0.0.1:' + server.address().port + '/'
    await Promise.all([1366, 360, 320].map((w) => test(browser, site, w)))
  } finally {
    await browser.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
