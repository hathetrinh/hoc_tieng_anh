const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { fakeLibrary } = require('./nano-server.cjs')

async function test(browser, origin) {
  const real = Boolean(process.env.REAL_NANO)
  const page = await browser.newPage({ viewport: { width: 375, height: 810 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  if (!real) await page.route('**/wllama/index.min.js', route =>
    route.fulfill({ contentType: 'text/javascript', body: fakeLibrary }))
  await page.goto(origin)
  await page.waitForSelector('.starter')
  await page.evaluate(() => {
    localStorage.setItem('daylish.starter.v1.guest', JSON.stringify({
      1: { step: 5, lines: ['I am from Vietnam.', 'I lives in Hanoi.', ''], answers: {} }
    }))
    const answers = Array(31).fill(3)
    answers.splice(26, 3, null, 'I go to school yesterday.', 'I will study tomorrow.')
    localStorage.setItem('daylish.placement.v1.guest', JSON.stringify({ started: true, index: 31, answers }))
    window.models = []
    window.reply = async () => ({ text: 'fit|agreement|I live in London.', finish_reason: 'stop' })
    render()
  })
  const line = page.locator('dialog .nano-line')
  const check = async i => {
    const btn = line.nth(i).getByText('Kiểm tra với Nano')
    await btn.click()
    await page.waitForFunction(i => !box.querySelectorAll('.nano-line')[i].querySelector('button').disabled,
      i, { timeout: real ? 150000 : 5000 })
    const feedback = await line.nth(i).locator('[role=status]').innerText()
    console.log(feedback)
    assert(feedback && !feedback.includes('Không mở được'))
  }
  await page.click('.starter .primary')
  await check(2)
  await check(1)
  if (!real) {
    assert.match(await line.nth(1).innerText(), /I live in Hanoi/)
    await line.nth(1).getByText('Dùng gợi ý').click()
    assert.equal(await page.locator('#week-writing input').nth(1).inputValue(), 'I live in Hanoi.')
    await page.evaluate(() => {
      window.reply = () => new Promise(resolve => { window.finish = resolve })
    })
    await line.nth(1).locator('button').first().click()
    await page.waitForFunction(() => window.finish)
    await page.locator('#week-writing input').nth(1).fill('I live in Hue.')
    await page.evaluate(() => finish({ text: 'fit|none|I live in London.', finish_reason: 'stop' }))
    assert.equal(await line.nth(1).locator('[role=status]').innerText(), '')
    await page.evaluate(() => {
      window.reply = async () => ({ text: 'fit|tense|I went to school yesterday.', finish_reason: 'stop' })
    })
  }
  await page.keyboard.press('Escape')
  await page.click('.placement-invite button')
  await page.getByText('Viết · Xem gợi ý Nano').click()
  assert.equal(await line.count(), 2)
  await check(0)
  if (!real) {
    assert.match(await page.evaluate(() => asked.prompt), /Time: past/)
    assert.match(await line.first().innerText(), /I went to school yesterday/)
  }
  assert.equal(await page.getByText('Dùng gợi ý').count(), 0)
  assert.equal(await page.evaluate(() => placement.read().answers[27]), 'I go to school yesterday.')
  assert.deepEqual(errors, [])
}

async function run() {
  const server = spawn('python3', ['-u', '-m', 'http.server', '0', '--directory', 'dist/daylish', '--bind', '127.0.0.1'],
    { stdio: ['ignore', 'pipe', 'ignore'] })
  let browser
  try {
    const [banner] = await once(server.stdout, 'data')
    const port = banner.toString().match(/port (\d+)/)[1]
    browser = await chromium.launch({ channel: 'chrome' })
    await test(browser, 'http://127.0.0.1:' + port + '/')
  } finally {
    server.kill()
    await browser?.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
