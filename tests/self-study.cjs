const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function test(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 740 } })
  page.setDefaultTimeout(3500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (request) => {
    if (request.url().startsWith('http')) errors.push(request.url())
  })
  await page.addInitScript(() => {
    speechSynthesis.speak = (speech) => {
      window.lastSpeech = speech
    }
    speechSynthesis.cancel = () => {}
    localStorage.setItem('daylish.words', '["light"]')
  })
  await page.goto(pathToFileURL(resolve('dist/daylish/index.html')).href)
  await page.waitForSelector('nav button')
  if (process.env.DEMO_SHOTS)
    await page.screenshot({
      path: resolve(process.env.DEMO_SHOTS, 'home' + width + '.png'),
    })
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  await page.click('nav button:nth-child(2)')
  await page.click('.study-link')
  await page.waitForSelector('#routes button')
  const fits = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)
  const shot = async (name) => {
    if (process.env.DEMO_SHOTS)
      await page.screenshot({
        path: resolve(process.env.DEMO_SHOTS, name + width + '.png'),
      })
    assert.ok(await fits(), name + ' overflow')
  }
  await shot('study')
  assert.equal(await page.textContent('header .version'), 'V8')
  assert.doesNotMatch(await page.textContent('main'), /[Mm]ô phỏng|ngoại tuyến/)
  // Words saved in V7 are still here.
  assert.equal(await page.textContent('#recentWords button'), 'light')
  assert.equal(await page.evaluate(() => window.lastSpeech), undefined)
  await page.click('#grammar')
  await page.fill('#sentence', ' yesterday I  go   to work. ')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Meta+Enter')
  assert.equal(
    await page.evaluate(() =>
      field.value.slice(field.selectionStart, field.selectionEnd),
    ),
    'go',
  )
  await page.keyboard.type('went')
  await page.keyboard.press('Enter')
  await shot('writing')
  await page.click('#feedback .listen')
  assert.equal(
    await page.evaluate(() => window.lastSpeech.text),
    'Yesterday I went to work.',
  )
  await page.evaluate(() => window.lastSpeech.onerror())
  assert.match(await page.textContent('#feedback'), /Không đọc được/)
  await page.click('#storeLine')
  await page.click('#openBook')
  await page.fill('#query', 'yesterday')
  await page.click('#saveWord')
  await page.keyboard.press('Escape')
  await page.click('#voice')
  await page.fill('#passage', 'My first lesson')
  await page.selectOption('#accent', 'en-GB')
  await page.click('#play')
  assert.equal(await page.evaluate(() => window.lastSpeech.lang), 'en-GB')
  // The course opens where it was left, and so does this page.
  await page.click('.home-link')
  await page.waitForSelector('nav button')
  assert.equal(await page.innerText('nav .active'), 'Lộ trình')
  await page.click('.study-link')
  await page.waitForSelector('#routes button')
  assert.deepEqual(
    await page.locator('#recentWords button').allTextContents(),
    ['yesterday', 'light', 'Tất cả từ đã lưu →'],
  )
  assert.match(await page.textContent('#totals'), /1bài đã xong.*1câu đã lưu/)
  await page.click('#voice')
  assert.equal(await page.inputValue('#passage'), 'My first lesson')
  assert.equal(await page.inputValue('#accent'), 'en-GB')
  await page.click('#homeTab')
  await page.click('#resume')
  assert.equal(
    await page.inputValue('#sentence'),
    ' yesterday I  went   to work. ',
  )
  // Recorded audio is embedded, so it plays without the device voice.
  await page.click('#conversation')
  await page.click('#extra .listen')
  await page.waitForFunction(() => current?.clip?.currentTime > 0)
  await page.keyboard.press('Escape')
  // A changed form opens its base word, and drafted entries say so.
  await page.evaluate(() => lookup('bought'))
  assert.equal(await page.textContent('#entry .meaning'), 'mua')
  assert.match(await page.textContent('#entry'), /bought → buy/)
  assert.match(await page.textContent('#entry'), /AI soạn/)
  await shot('bought')
  // The base word stays open once the full dictionary adds the form itself.
  for (const [form, base] of [['bought', 'buy'], ['brought', 'bring']]) {
    await page.evaluate((x) => lookup(x), form)
    await page.waitForFunction(
      (x) => !needsLoad(x) && Object.hasOwn(words, x),
      form,
    )
    assert.equal(await page.evaluate(() => activeWord()), base)
    assert.match(await page.textContent('#entry'), new RegExp(form + ' → ' + base))
  }
  // A saved form still opens its own entry.
  await page.evaluate(() => lookup('bought', 1))
  assert.equal(await page.evaluate(() => activeWord()), 'bought')
  assert.match(await page.textContent('#entry .meaning'), /Sự mua/)
  await page.evaluate(() => lookup('light'))
  assert.doesNotMatch(await page.textContent('#entry'), /AI soạn/)
  await page.keyboard.press('Escape')
  await page.evaluate(() => peek(document.querySelector('#grammar'), 'Friends'))
  assert.match(await page.textContent('#quick'), /friends → friend/)
  await page.click('#quick button:text("Đóng")')
  // The full dictionary loads one part at a time, straight from disk.
  await page.click('#openBook')
  await page.fill('#query', 'mountains')
  await page.waitForSelector('#entry h2')
  assert.match(await page.textContent('#entry h2'), /^mountain/)
  assert.match(await page.textContent('#entry'), /Núi/)
  assert.match(await page.textContent('#entry'), /Wiktionary.*CC BY-SA/)
  await shot('mountain')
  await page.click('#saveWord')
  await page.fill('#query', 'zqxv')
  await page.waitForFunction(() => /Không có kết quả/.test(entry.textContent))
  await page.reload()
  await page.waitForFunction(() =>
    /mountain/.test(document.querySelector('#recentWords').textContent),
  )
  await page.click('#openBook')
  const loaded = () =>
    page.waitForFunction(
      () => !needsLoad(search.value) && !/Đang mở/.test(entry.textContent),
    )
  // The search box stays where it is while results change.
  const tops = new Set()
  for (const text of ['co', 'get', 'umbrela', 'chợ', 'mountain']) {
    await page.fill('#query', text)
    await loaded()
    await page.waitForTimeout(250)
    tops.add(
      await page.evaluate(() => Math.round(search.getBoundingClientRect().top)),
    )
    if (text === 'co') {
      assert.match(await page.textContent('#entry h2'), /^come/)
      await shot('common')
    }
    if (text === 'umbrela') await shot('typo')
    if (text === 'chợ')
      assert.match(await page.textContent('#entry'), /tra từ tiếng Anh/)
  }
  assert.equal(tops.size, 1, [...tops].join())
  // The list marks the word whose meaning is shown.
  await page.fill('#query', 'get')
  await page.click('#nextWord')
  assert.equal(
    await page.textContent('#matches [aria-current=true]'),
    await page.evaluate(() => activeWord()),
  )
  await page.fill('#query', 'umbrela')
  await page.click('#entry button:text-is("umbrella")')
  assert.match(await page.textContent('#entry h2'), /^umbrella/)
  await page.reload()
  // A part that cannot load offers another try and keeps lesson words working.
  await page.evaluate(() => {
    window.realAppend = document.head.append
    document.head.append = (script) => setTimeout(() => script.onerror())
  })
  await page.click('#openBook')
  await page.fill('#query', 'umbrella')
  await page.waitForFunction(() => /Không tải được/.test(entry.textContent))
  await page.evaluate(() => (document.head.append = realAppend))
  await page.click('#entry button:text("Thử lại")')
  await page.waitForSelector('#entry h2')
  assert.match(await page.textContent('#entry .meaning'), /Ô/i)
  assert.deepEqual(errors, [])
  await page.close()
}
async function saveAcrossTabs(browser) {
  const context = await browser.newContext()
  const pages = [await context.newPage(), await context.newPage()]
  for (const [index, page] of pages.entries()) {
    page.setDefaultTimeout(4000)
    await page.goto(pathToFileURL(resolve('dist/daylish/self-study.html')).href + '#dictionary')
    await page.fill('#query', index ? 'mountain' : 'yesterday')
    await page.waitForFunction((word) => activeWord() === word && document.querySelector('#saveWord'),
      index ? 'mountain' : 'yesterday')
  }
  const saved = () => pages[0].evaluate(() => JSON.parse(localStorage.getItem(favoritesKey)))
  for (const page of pages) {
    await page.click('#saveWord')
    await page.waitForSelector('#saveWord:enabled')
  }
  assert.deepEqual(await saved(), [['mountain', 0], ['yesterday', 0]])
  await pages[0].click('#saveWord')
  await pages[0].waitForSelector('#saveWord:enabled')
  assert.deepEqual(await saved(), [['mountain', 0]])
  await context.close()
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await saveAcrossTabs(browser)
    for (const width of [1200, 901, 768, 360, 320]) await test(browser, width)
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
