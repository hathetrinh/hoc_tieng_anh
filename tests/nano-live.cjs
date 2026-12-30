// Sentence frames and the check that starts by itself, with a stand-in for the model.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')

async function test(browser, site, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 } })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(site + 'self-study.html')
  await page.click('#grammar')
  const input = page.locator('#sentence')
  const note = page.locator('#liveNote')
  const says = (text) =>
    page.waitForFunction((x) => byId('liveNote').textContent.includes(x), text)

  // Frames need no model. They are shown to read, so the learner still types the sentence.
  const frames = page.locator('#frames')
  assert(await frames.isHidden())
  await page.click('#frameButton')
  assert.equal(await page.getAttribute('#frameButton', 'aria-expanded'), 'true')
  assert.match(await frames.textContent(), /I went to ___ with ___\./)
  assert.equal(await input.inputValue(), '')
  assert(await input.evaluate((x) => x === document.activeElement))

  // Without the model nothing starts by itself.
  await input.fill('I go home.')
  await page.waitForTimeout(900)
  assert(await note.isHidden())

  await page.evaluate(() => {
    window.calls = 0
    window.text = 'fit|tense|I went to the park.'
    window.reply = async () => (calls++, { text, finish_reason: 'stop' })
    return startNano()
  })
  const calls = () => page.evaluate(() => window.calls)
  // An unfinished sentence, or one the learner trails off from, is left alone.
  for (const text of ['I go to park', 'I go to...']) {
    await input.fill(text)
    await page.waitForTimeout(900)
  }
  assert.equal(await calls(), 0)

  // The full stop starts it. It names the places, keeps the answer back and the focus in place.
  await input.fill('')
  await input.pressSequentially('I go to park.')
  await says('2 chỗ')
  assert.equal(await calls(), 1)
  assert.match(await note.textContent(), /Thì quá khứ · “go”/)
  assert.doesNotMatch(await note.textContent(), /went/)
  assert(await input.evaluate((x) => x === document.activeElement))
  assert.equal(await page.evaluate(() => localStorage.getItem(mistakeKey)), null)
  // The full feedback reuses the reply, and it is the learner's own check that counts.
  await note.getByRole('button').click()
  await page.waitForSelector('#feedback .miss')
  assert.equal(await calls(), 1)
  assert(await note.isHidden())
  assert.doesNotMatch(await page.textContent('#feedback'), /went/)
  await page.getByText('Xem đáp án').click()
  assert.match(await page.textContent('#feedback'), /I went to the park\./)
  assert.notEqual(await page.evaluate(() => localStorage.getItem(mistakeKey)), null)

  await page.evaluate(() => (text = 'fit|none|I went home.'))
  await input.fill('I went home.')
  await says('chưa phát hiện lỗi')
  await page.evaluate(() => (text = 'time|none|I will go home.'))
  await input.fill('I will go home.')
  await says('mốc thời gian')
  await page.evaluate(() => (text = 'time|article|I will eat an orange.'))
  await input.fill('I will eat a orange.')
  await says('Mạo từ · “a”')
  await page.evaluate(() => (text = 'unrelated|none|I like cats.'))
  await input.fill('I like cats.')
  await says('chưa trả lời')
  // Not sure, or not English: say nothing until asked.
  await page.evaluate(() => (text = 'nonsense'))
  await input.fill('I blue it.')
  await page.waitForTimeout(900)
  assert(await note.isHidden())

  // Typing on drops a late reply.
  await page.evaluate(() => {
    window.reply = () => new Promise((done) => (window.answer = done))
  })
  await input.fill('I go out.')
  await page.waitForFunction(() => window.answer)
  await input.fill('I go out. And')
  await page.evaluate(() => answer({ text: 'fit|tense|I went out.', finish_reason: 'stop' }))
  await page.waitForTimeout(100)
  assert(await note.isHidden())

  // Enter before the pause ends asks once, and only the full feedback appears.
  await page.evaluate(() => {
    calls = 0
    window.reply = async () => (calls++, { text: 'fit|tense|I went out.', finish_reason: 'stop' })
  })
  await input.fill('I go out.')
  await input.press('Enter')
  await page.waitForSelector('#feedback .miss')
  await page.waitForTimeout(900)
  assert.equal(await calls(), 1)
  assert(await note.isHidden())

  // Each question has its own frames, and a new question closes the old ones.
  await page.evaluate(() => startThree())
  // The first step can ask about yesterday, as free writing does.
  for (const step of [1, 2]) {
    await page.evaluate((x) => openStep(x), step)
    assert(await frames.isHidden())
    await page.click('#frameButton')
  }
  assert.match(await frames.textContent(), /I will/)
  assert(await page.evaluate(() =>
    threeQuestions.flat().every((x) => sentenceFrames[x.question]?.length >= 3)))
  await page.evaluate(() => pauseThree())
  // Guided exercises bring their own words and are checked without Nano.
  await page.getByLabel('Chọn thì').selectOption('Quá khứ đơn')
  assert(await page.isHidden('#frameButton'))
  await page.evaluate(() => (calls = 0))
  await input.fill('I eat an apple.')
  await page.waitForTimeout(900)
  assert.equal(await calls(), 0)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  await page.close()
  console.log(width, 'OK')
}
async function run() {
  const server = await serve()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const site = 'http://127.0.0.1:' + server.address().port + '/'
    await Promise.all([1366, 360].map((width) => test(browser, site, width)))
  } finally {
    await browser.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
