// Every self-study page uses the window on a computer, at the sizes learners have.
// Build first: NANO_MODEL=any-file python3 scripts/package_site.py
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { serve } = require('./nano-server.cjs')

const open = {
  home: () => {},
  write: () => {
    grammar.click()
    document.querySelector('.writeBar button').click()
  },
  voice: () => voice.click(),
  book: () => openBook.click(),
  conversation: () => openExtra('conversation'),
  explore: () => openExtra('explore'),
  listening: () => openExtra('listening'),
  readAloud: () => openExtra('readAloud'),
}

async function test(browser, site, width, height, scale) {
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  for (const [name, act] of Object.entries(open)) {
    await page.goto(site)
    await page.evaluate(act)
    const seen = await page.evaluate(() => {
      const dialog = document.querySelector('dialog[open]')
      const area = dialog ?? document.documentElement
      const box = (dialog?.id === 'extra' ? dialog.lastElementChild : dialog ?? document.querySelector('main')).getBoundingClientRect()
      return {
        wide: box.width / innerWidth,
        inside: box.left >= 0 && box.right <= innerWidth + 1,
        side: area.scrollWidth - area.clientWidth,
        // The dialog ends with the window, and what is longer can be scrolled to.
        bottom: !dialog || dialog.getBoundingClientRect().bottom <= innerHeight + 1,
        reach: dialog?.id !== 'extra' || box.bottom <= dialog.scrollHeight + 1,
        title: dialog?.id === 'extra' ? parseFloat(getComputedStyle(extraTitle).fontSize) : 20,
      }
    })
    const label = name + ' at ' + width + ': ' + JSON.stringify(seen)
    assert.ok(seen.inside && seen.bottom && seen.reach && seen.side <= 0 && seen.title < 40, label)
    if (width > 1600) assert.ok(seen.wide > 0.5, label)
    // The pages opened most show whole, without scrolling.
    if (width > 1600 && ['home', 'write', 'listening'].includes(name))
      assert.ok(await page.evaluate(() => { const x = extra.open ? extra : document.documentElement; return x.scrollHeight <= x.clientHeight + 1 }), name + ' needs scrolling at ' + width)
  }
  // The word box stays by its word and in the window, whatever the scale.
  await page.goto(site)
  await page.evaluate(open.write)
  const word = page.locator('#question button').first()
  await word.click()
  const [at, box] = [await word.boundingBox(), await page.locator('#quick').boundingBox()]
  assert.ok(Math.abs(box.x - at.x) < 3 && box.y >= 0 && box.y + box.height <= height, JSON.stringify({ at, box }))
  assert.equal(await page.evaluate(() => Number(getComputedStyle(document.querySelector('main')).zoom)), scale)
  // The words to use sit above the sentence, and free writing has none.
  assert.match(await page.locator('.writeCue').innerText(), /^I · /i)
  await page.goto(site)
  assert.equal(await page.locator('.writeCue').evaluate((x) => x.checkVisibility()), false)
  assert.deepEqual(errors, [])
  await page.close()
}

// Green is right and red is wrong in every activity, on the option and on the message.
async function colours(browser, site) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  page.setDefaultTimeout(6000)
  const tone = (selector) =>
    page.locator(selector).first().evaluate((x) => {
      const [r, g, b] = getComputedStyle(x).backgroundColor.match(/[\d.]+/g).map(Number)
      return r > g + 8 && r > b + 8 ? 'red' : g > r + 8 && g > b + 3 ? 'green' : 'plain'
    })
  const activities = {
    conversation: [() => openExtra('conversation'), 2, 1],
    explore: [() => openExtra('explore'), 1, 2],
    warmUp: [() => (openExtra('listening'), listenWarmUp.click()), 2, 1],
  }
  for (const [name, [act, wrong, right]] of Object.entries(activities)) {
    await page.goto(site)
    await page.evaluate(act)
    await page.keyboard.press(String(wrong))
    assert.equal(await tone('#extra .choice.wrong'), 'red', name)
    assert.equal(await tone('#extra .verdict'), 'red', name)
    await page.keyboard.press(String(right))
    assert.equal(await tone('#extra .choice.right'), 'green', name)
    assert.equal(await tone('#extra .verdict'), 'green', name)
    assert.equal(await tone('#extra .choice.wrong'), 'red', name) // Both stay in view to compare.
  }
  await page.goto(site)
  await page.evaluate(open.write)
  for (const [text, expected] of [['I eats an apple every week', 'red'], ['I eat an apple every week', 'green']]) {
    await page.fill('#sentence', text)
    await page.click('#check')
    assert.equal(await tone('#feedback section'), expected, text)
  }
  // The words that decide the answer are marked in the sentence and in the explanation.
  await page.evaluate(() => {
    localStorage.setItem('daylish.v8.course.' + profile, JSON.stringify({ units: { '01': { at: 27, picks: {}, review: [] } }, wrong: [] }))
    course.reload()
    course.open('01')
  })
  assert.equal(await page.locator('#extra mark.key').count(), 0) // Not before answering.
  await page.keyboard.press('1')
  const marked = await page.locator('#extra mark.key').allTextContents()
  assert.equal(marked.filter((x) => /^yesterday afternoon$/i.test(x)).length, 2, marked.join())
  assert.equal(await page.locator('#extra .courseAsk mark.key .word').count(), 2) // Still opens the dictionary.
  await page.close()
}

;(async () => {
  const server = await serve()
  const site = 'http://127.0.0.1:' + server.address().port + '/self-study.html'
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await Promise.all([test(browser, site, 2520, 1216, 1.3), test(browser, site, 1728, 960, 1), test(browser, site, 1366, 768, 1), colours(browser, site)])
    console.log('desktop ok')
  } finally {
    await browser.close()
    server.close()
  }
})().catch((error) => {
  console.error(error)
  process.exit(1)
})
