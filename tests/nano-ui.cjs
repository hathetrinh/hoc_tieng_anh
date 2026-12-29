const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { serve } = require('./nano-server.cjs')

async function test(browser, site, width) {
  const page = await browser.newPage({ viewport: { width, height: 800 } })
  page.setDefaultTimeout(4000)
  page.setDefaultNavigationTimeout(15000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(site)) errors.push(r.url())
  })
  await page.goto(site + 'self-study.html')
  // Nano is part of the course, which it links back to.
  assert.equal(await page.getAttribute('.home-link', 'href'), 'index.html')
  assert.doesNotMatch(await page.textContent('header'), /Demo|Thử/)
  assert.match(await page.textContent('#nano'), /bản thử/)
  assert.equal(
    await page.evaluate(() => nanoModel.startsWith(location.origin + '/nano/model-')),
    true,
  )
  await page.click('#grammar')
  // Words outside the lesson come from the full dictionary beside the page.
  await page.click('#openBook')
  await page.fill('#query', 'mountains')
  await page.waitForFunction(() => /Núi/.test(entry.textContent))
  await page.keyboard.press('Escape')
  const input = page.locator('#sentence')
  const feedback = () => page.textContent('#feedback')
  const check = async (text, reply, finish = 'stop') => {
    await page.evaluate(
      ([text, finish_reason]) => {
        window.reply = async () => ({ text, finish_reason })
      },
      [reply, finish],
    )
    await input.fill(text)
    await input.press('Enter')
    await page.waitForSelector('#feedback section')
  }
  // A failed start leaves the samples usable and can be tried again.
  await page.evaluate(() => {
    window.beforeLoad = async () => {
      throw Error('offline')
    }
    console.error = () => {}
  })
  const start = page.locator('#nano button').first()
  assert.match(await start.textContent(), /Tải gia sư/)
  await start.click()
  await page.waitForFunction(() => /Không mở được/.test(nanoText.textContent))
  await input.fill('Yesterday I go to work.')
  await input.press('Enter')
  assert.match(await feedback(), /Yesterday cho biết/)
  // A sentence outside the samples says that the model is off and offers it.
  await input.fill('I visited my aunt.')
  await input.press('Enter')
  assert.match(await feedback(), /Gia sư Nano chưa bật/)
  assert.match(await page.textContent('#feedback .primary'), /Tải gia sư/)
  await page.evaluate(() => {
    window.beforeLoad = () => new Promise((done) => (window.finishLoad = done))
  })
  await page.click('#feedback .primary')
  await page.waitForFunction(() => /25%/.test(nanoText.textContent))
  // A check made while the model loads is answered once it is ready.
  await page.evaluate(() => {
    window.reply = async () => ({
      text: 'fit|none|I visited my aunt.',
      finish_reason: 'stop',
    })
  })
  await input.press('Enter')
  assert.match(await feedback(), /Đang mở gia sư/)
  await page.evaluate(() => finishLoad())
  await page.waitForFunction(() => /đang bật/.test(nanoText.textContent))
  assert.equal(await page.getAttribute('#nano', 'data-state'), 'on')
  assert.match(await page.textContent('#writeNote'), /Nano đã sẵn sàng/)
  await page.waitForFunction(() =>
    /chưa phát hiện lỗi/.test(byId('feedback').textContent),
  )
  assert.equal(await page.evaluate(() => compat), null)
  assert.equal(await page.evaluate(async () => (await askNano('123!!!')).kind), 'empty')
  for (const id of ['#suggest', '#topics']) assert(await page.isHidden(id), id)
  assert.match(await page.textContent('#scope'), /có thể bỏ sót lỗi/)

  await check(
    'last night i drive to hue and buy a orange',
    // The model is shown a familiar city, and the page puts the learner's own back.
    'fit|tense|Last night I drove to London and bought an orange.',
  )
  assert.match(await feedback(), /viết “Hue”/)
  assert.match(await page.evaluate(() => asked.prompt), /drive to London and/)
  assert.match(await feedback(), /Có 3 chỗ cần sửa/)
  assert.deepEqual(
    await page.locator('#feedback .edits button').allTextContents(),
    ['Thì quá khứ · “drive”', 'Thì quá khứ · “buy”', 'Mạo từ · “a”'],
  )
  assert.match(
    await page.evaluate(() => asked.prompt),
    /Question: What did you do yesterday\?\nTime: past\nAnswer: Last night I drive/,
  )
  await check('I drove home.', 'fit|none|I drove home.')
  assert.match(await feedback(), /chưa phát hiện lỗi/)
  await check('I will fly.', 'time|none|I will fly.')
  assert.match(await feedback(), /mốc thời gian/)
  await check('I like cats.', 'unrelated|none|I like cats.')
  assert.match(await feedback(), /chưa trả lời/)
  await check('I went home.', 'nonsense')
  assert.match(await feedback(), /chưa chắc/)
  await check('I went home and slept.', 'fit|none|I went home.', 'length')
  assert.match(await feedback(), /chưa chắc/)
  // Vietnamese is answered by the page itself.
  await page.evaluate(() => (window.asked = null))
  await input.fill('Hôm qua mình đi làm.')
  await input.press('Enter')
  await page.waitForSelector('#feedback section')
  assert.match(await feedback(), /chỉ xem được câu tiếng Anh/)
  await input.fill('')
  await input.press('Enter')
  assert.match(await feedback(), /Hãy viết một câu tiếng Anh/)
  assert.equal(await page.evaluate(() => asked), null)
  // Editing while the model is reading drops the old answer.
  await page.evaluate(() => {
    window.calls = 0
    window.reply = () => {
      calls++
      return new Promise((done) => (window.answer = done))
    }
  })
  await input.fill('I go home.')
  await input.press('Enter')
  await page.waitForFunction(() => window.answer)
  assert.match(await feedback(), /Nano đang đọc câu/)
  // Asking again about the same sentence must not start over.
  await page.click('#check')
  await input.press('Enter')
  assert.equal(await page.evaluate(() => calls), 1)
  await input.fill('I went home early.')
  await page.evaluate(() =>
    answer({ text: 'fit|tense|I went home.', finish_reason: 'stop' }),
  )
  assert.doesNotMatch(await feedback(), /chỗ cần sửa/)
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  // The question on screen reaches the model, and a new question asks again.
  await page.evaluate(() => {
    window.prompts = []
    window.reply = (options) => {
      prompts.push(options.prompt)
      return new Promise(() => {})
    }
    nanoQuestion = { question: 'What will you do tomorrow?', time: 'future' }
  })
  await input.press('Enter')
  await page.waitForFunction(() => prompts.length === 1)
  await page.evaluate(() => (nanoQuestion = yesterday))
  await page.click('#check')
  await page.waitForFunction(() => prompts.length === 2)
  const prompts = await page.evaluate(() => window.prompts)
  assert.match(prompts[0], /Question: What will you do tomorrow\?\nTime: future\n/)
  assert.match(prompts[1], /Question: What did you do yesterday\?\nTime: past\n/)
  // Removing the model brings the samples back.
  await page.getByText('Xóa gia sư khỏi máy').click()
  await page.waitForFunction(() => /chấm được câu/.test(nanoText.textContent))
  assert.equal(await page.evaluate(() => models.length), 0)
  assert(await page.evaluate(() => stopped))
  assert(await page.isVisible('#topics'))
  assert.equal(await input.inputValue(), 'I went home early.')
  assert.deepEqual(errors, [])
  await page.close()
  // A model saved on an earlier visit starts by itself.
  const again = await browser.newPage({ viewport: { width, height: 800 } })
  await again.addInitScript(() => {
    window.models = [{ get url() { return nanoModel }, remove: async () => {} }]
  })
  await again.goto(site + 'self-study.html')
  await again.waitForFunction(() => /đang bật/.test(nanoText.textContent))
  await again.close()
  console.log(width, 'OK')
}
async function run() {
  const server = await serve()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const site = 'http://127.0.0.1:' + server.address().port + '/'
    for (const width of [1366, 360]) await test(browser, site, width)
  } finally {
    await browser.close()
    server.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
