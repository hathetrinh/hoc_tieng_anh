// Layout and navigation of the dictionary in the published self-study page.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { resolve } = require('node:path')

async function test(browser, width, height) {
  const phone = width <= 700
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = pathToFileURL(resolve('dist/daylish/self-study.html')).href
  await page.goto(url + '#dictionary', { timeout: 20000 })
  await page.waitForSelector('#book[open]')
  const search = async (text) => {
    await page.fill('#query', text)
    await page.waitForFunction(() => !needsLoad(search.value))
    await page.waitForFunction(() => !/Đang mở/.test(entry.textContent))
    await page.waitForTimeout(50)
  }
  const word = () => page.evaluate(() => activeWord())
  const inView = (selector) =>
    page.evaluate((s) => {
      const box = document.querySelector(s).getBoundingClientRect()
      const frame = book.getBoundingClientRect()
      return box.top >= frame.top && box.bottom <= frame.bottom + 1
    }, selector)
  const shot = async (name) => {
    if (process.env.DEMO_SHOTS)
      await page.screenshot({
        path: resolve(process.env.DEMO_SHOTS, 'dict-' + name + width + '.png'),
      })
    const wide = await page.evaluate(() =>
      [book, entry, entry.parentElement].some(
        (x) => x.scrollWidth > x.clientWidth,
      ),
    )
    assert(!wide, name + ' overflow')
  }

  // Any layer on the title would cover the top of the search box's focus ring.
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.querySelector('.book-head')).zIndex,
    ),
    'auto',
  )

  // A lesson word also offers the meanings of the full dictionary.
  await search('bank')
  // Pressing the mouse takes focus from the search box; no button may move then.
  for (const alt of ['⌥', 'Alt']) {
    const places = (focus) =>
      page.evaluate(
        ([alt, focus]) => {
          for (const x of entry.querySelectorAll('[data-alt]')) x.dataset.alt = alt
          if (focus) search.focus()
          else entry.focus()
          return [...entry.querySelectorAll('button')].map((x) => {
            const { x: left, y, width, height } = x.getBoundingClientRect()
            return [left, y, width, height].map(Math.round).join()
          })
        },
        [alt, focus],
      )
    assert.deepEqual(await places(false), await places(true), alt)
    // The name fits its label.
    assert(
      await page.evaluate(() =>
        [...entry.querySelectorAll('[data-alt]')].every((x) => x.scrollWidth <= x.clientWidth),
      ),
      alt,
    )
  }
  assert.equal(await page.textContent('#entry .meaning'), 'ngân hàng')
  await page.click('#fullMeanings')
  assert.match(await page.textContent('#entry'), /Bờ \(sông/)
  assert.match(await page.textContent('#entry'), /Wiktionary.*CC BY-SA/)
  await shot('bank')

  // Typing shows several matches on a phone; choosing one folds the list.
  await search('lig')
  const rows = () => page.locator('#matches button').count()
  assert.equal(await rows(), phone ? 4 : 6)
  await shot('typing')
  await page.click('#matches button:nth-child(2)')
  assert.equal(await word(), 'lights')
  assert.equal(await rows(), phone ? 1 : 6)

  // The search box and the key hints stay in view beside a long entry.
  await search('set')
  await page.keyboard.press('Enter')
  await page.click('#entry button:text("Xem thêm")')
  await page.evaluate(() => {
    for (const x of [book, entry.parentElement, entry]) x.scrollTop = 9999
  })
  assert(await inView('#query'), 'search box')
  if (!phone) assert(await inView('#book footer'), 'key hints')
  await shot('long')
  await search('light')
  assert.equal(
    await page.evaluate(() => entry.scrollTop + entry.parentElement.scrollTop),
    0,
  )
  // The meaning, its example and the verb forms show at once; the family may need scrolling.
  if (height === 768)
    assert(await inView('#entry .verbForms'), 'light shows its verb forms on a laptop')
  // Other computers have wider fonts, which leave less room for the title bar and the key hints.
  const wide = await page.addStyleTag({
    content: '#book :is(.book-head, footer), #book :is(.book-head, footer) * { font-family: Verdana, "DejaVu Sans" !important }',
  })
  const room = await page.evaluate(() => ({
    book: book.scrollWidth <= book.clientWidth,
    title: byId('bookTitle').scrollWidth <= byId('bookTitle').clientWidth,
    close: byId('closeBook').getBoundingClientRect().right <= book.getBoundingClientRect().right,
    hints: document.querySelector('#book footer').offsetHeight < 50,
  }))
  if (height !== 768) delete room.hints
  assert(Object.values(room).every(Boolean), 'wide font ' + width + ' ' + JSON.stringify(room))
  await wide.evaluate((x) => x.remove())

  // Following related words keeps a way back to the word and sense.
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowRight')
  await page.click('#entry .family button:has-text("lighter")')
  await page.waitForFunction(() => activeWord() === 'lighter')
  await page.click('#entry .family button:has-text("enlighten")')
  await page.waitForFunction(() => activeWord()?.startsWith('enlighten'))
  await shot('back')
  await page.click('#backWord')
  assert.equal(await word(), 'lighter')
  await page.click('#backWord')
  assert.equal(await word(), 'light')
  assert.equal(await page.inputValue('#query'), 'light')
  assert.equal(await page.textContent('#entry .meaning'), 'nhẹ')
  // Synonyms work the same way, and the word stays reachable after a new search.
  await search('happy')
  await page.click('#entry .relations button:has-text("glad")')
  await page.waitForFunction(() => activeWord() === 'glad')
  assert.equal(await page.getAttribute('#backWord', 'aria-label'), 'Từ trước: happy')
  await search('glad')
  assert.equal(await page.getAttribute('#backWord', 'aria-label'), 'Từ trước: happy')

  // Chips that wrap stay beside their label.
  await search('light')
  const edges = await page.evaluate(() => ({
    label: document.querySelector('.family b').getBoundingClientRect().right,
    chips: [...document.querySelectorAll('.family button')].map(
      (x) => x.getBoundingClientRect().left,
    ),
  }))
  assert(edges.chips.every((x) => x >= edges.label))
  await shot('light')

  // Word forms: V2 and V3, the family, its place in a sentence and an example from the dictionary.
  await search('confirm')
  await page.waitForSelector('#entry .family button:has-text("confirmation")')
  assert.match(await page.textContent('#entry .verbForms'), /V2confirmedV3confirmedV-ingconfirming/)
  const nouns = page.locator('#entry .family', { hasText: 'Danh từ' })
  assert.match(await nouns.textContent(), /sau a, the, my/)
  assert.match(await nouns.textContent(), /the confirmation of a report/)
  assert(await page.evaluate(() => entry.scrollWidth <= entry.clientWidth))
  await shot('forms')

  // Enter opens the first suggestion for a misspelled word.
  await search('umbrela')
  assert.match(await page.textContent('#mode'), /Mở gợi ý/)
  assert(await page.isVisible('#entry button:text("Xóa ô tìm")'))
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => activeWord() === 'umbrella')
  assert.match(await page.textContent('#mode'), /Xem nghĩa/)

  // Tabs with the same part of speech say which meaning they hold.
  await search('table')
  const tabs = await page.locator('.switcher button').allTextContents()
  assert.match(tabs[0], /Danh từ: cái bàn/)
  await shot('table')
  // Key names are for computers; phones keep their numbered tabs.
  await search('light')
  assert.equal(await page.isVisible('#entry .keyLabel'), !phone)
  assert.equal(await page.isVisible('.tabNumber'), phone)
  if (!phone) await keys(page)
  await fastTyping(page)
  await lostPart(page)
  assert.deepEqual(errors, [])
  await page.close()
}
async function keys(page) {
  const word = () => page.evaluate(() => activeWord())
  const press = (key) => page.keyboard.press(key)
  const open = async (text) => {
    await page.fill('#query', text)
    await page.waitForFunction(() => !needsLoad(search.value))
    await press('Enter')
    assert.equal(await page.evaluate(() => document.activeElement.id), 'entry')
  }
  await page.evaluate(() => {
    window.spoken = []
    speechSynthesis.speak = (speech) => spoken.push(speech.text)
    HTMLMediaElement.prototype.play = async function () {
      spoken.push(this.src.split('/').pop())
    }
    speechSynthesis.cancel = () => {}
  })
  const spoken = () => page.evaluate(() => spoken.splice(0))

  await open('light')
  await press('l')
  assert.deepEqual(await spoken(), ['us-light.mp3'])
  await press('e')
  assert.deepEqual(await spoken(), ['us-' + (await page.evaluate(() => lineName('The room was full of light.'))) + '.mp3'])
  const saved = () => page.evaluate(() => favorites.includes('light'))
  await press('s')
  assert.equal(await saved(), true)
  assert.match(await page.textContent('#saveWord'), /Đã lưu\s*S$/)
  await press('s')
  assert.equal(await saved(), false)
  await press('m')
  assert.match(await page.textContent('#entry .full'), /Lửa, tia lửa/)
  // M goes on to the next part of a long list.
  const count = () => page.locator('.full li').count()
  const before = await count()
  await press('m')
  assert((await count()) > before)

  // Numbers follow the related words in the order shown; Backspace steps back.
  if (process.env.DEMO_SHOTS)
    await page.screenshot({
      path: resolve(process.env.DEMO_SHOTS, 'keys-more.png'),
    })
  await press('1')
  await page.waitForFunction(() => activeWord() === 'illumination')
  await press('Backspace')
  assert.equal(await word(), 'light')
  // Then on to the word looked up before it.
  await press('Backspace')
  assert.equal(await word(), 'umbrella')
  await press('Alt+ArrowRight')
  assert.equal(await word(), 'light')

  // In the search box letters are text, and browser shortcuts are left alone.
  await press('/')
  await page.keyboard.type('lems')
  assert.equal(await page.inputValue('#query'), 'lems')
  assert.deepEqual(await spoken(), [])

  // Alt with the letter works there, and so do digits.
  const prefix = () =>
    page.evaluate(
      () => getComputedStyle(document.querySelector('#saveWord .keyLabel'), '::before').content,
    )
  await page.fill('#query', 'light')
  await page.waitForFunction(() => document.querySelector('#fullMeanings'))
  assert.match(await prefix(), /⌥|Alt/)
  assert.equal(await page.isVisible('.sample .keyLabel'), true)
  await press('Alt+l')
  assert.deepEqual(await spoken(), ['us-light.mp3'])
  await press('Alt+s')
  assert.equal(await saved(), true)
  await press('Alt+s')
  assert.equal(await saved(), false)
  await press('Alt+m')
  assert.match(await page.textContent('#entry .full'), /Lửa, tia lửa/)
  assert.equal(await page.inputValue('#query'), 'light')
  // Focus moves on to the meanings just opened.
  assert.equal(await page.evaluate(() => document.activeElement.id), 'entry')
  await press('/')
  // On a Mac, Option+L arrives as another character, and some layouts need Shift for digits.
  await page.evaluate(() => {
    window.sent = (key, options) =>
      !document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options }),
      )
  })
  assert.equal(await page.evaluate(() => sent('¬', { code: 'KeyL', altKey: true })), true)
  await spoken()
  // AltGr types a character.
  assert.equal(
    await page.evaluate(() => sent('ł', { code: 'KeyL', altKey: true, ctrlKey: true })),
    false,
  )
  assert.deepEqual(await spoken(), [])
  assert.equal(await page.evaluate(() => sent('1', { code: 'Digit1', shiftKey: true })), true)
  await page.waitForFunction(() => activeWord() === 'illumination')
  // The keys keep their names and still work after leaving the search box.
  assert.match(await prefix(), /⌥|Alt/)
  await press('Backspace')
  assert.equal(await word(), 'light')
  await press('/')
  await press('1')
  await page.waitForFunction(() => activeWord() === 'illumination')
  await open('light')
  assert.match(await prefix(), /⌥|Alt/)
  await spoken()
  await press('Alt+l')
  assert.deepEqual(await spoken(), ['us-light.mp3'])
  await press('Alt+s')
  assert.equal(await saved(), true)
  await press('Alt+s')
  assert.equal(await saved(), false)
  await press('Alt+m')
  assert.match(await page.textContent('#entry .full'), /Lửa, tia lửa/)
  await press('Control+l')
  await press('Shift+S')
  assert.deepEqual(await spoken(), [])
  assert.equal(await saved(), false)

  // The quick card: L listens and the arrow keys turn through the meanings.
  await press('Escape')
  await page.evaluate(() => peek(document.querySelector('#grammar'), 'light'))
  await spoken()
  await press('Alt+l')
  assert.deepEqual(await spoken(), ['us-light.mp3'])
  const meaning = () => page.textContent('#quick .meaning')
  // The first press stops the reading that Alt+L started.
  await press('l')
  await press('l')
  assert.deepEqual(await spoken(), ['us-light.mp3'])
  await press('ArrowRight')
  assert.equal(await meaning(), 'nhẹ')
  await press('ArrowLeft')
  assert.equal(await meaning(), 'ánh sáng')
  await press('ArrowLeft')
  assert.match(await page.textContent('#quick'), /Nghĩa 3\/3/)
  await press('Escape')
}
async function fastTyping(page) {
  // Typing on while a part loads still shows the word, and Enter is not lost.
  await page.reload()
  await page.waitForSelector('#openBook')
  await page.evaluate(() => {
    const append = document.head.append.bind(document.head)
    document.head.append = (script) => setTimeout(append, 400, script)
  })
  if (!(await page.isVisible('#book'))) await page.click('#openBook')
  await page.focus('#query')
  await page.keyboard.type('wrench')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => activeWord() === 'wrench')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'entry')
}
async function lostPart(page) {
  // A part that cannot load is tried once, then the learner decides.
  await page.reload()
  await page.waitForSelector('#sentence', { state: 'attached' })
  await page.evaluate(() => {
    const append = document.head.append.bind(document.head)
    window.tries = 0
    window.offline = true
    document.head.append = (script) => {
      tries++
      if (offline) script.src = 'missing.js'
      append(script)
    }
    if (book.open) book.close()
    startWriting()
    field.value = 'wrench'
    field.setSelectionRange(6, 6)
    peekText()
  })
  await page.waitForSelector('#quick[open]')
  await page.waitForTimeout(200)
  assert.equal(await page.evaluate(() => tries), 1)
  assert.match(await page.textContent('#quick'), /Không tải được từ điển/)
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Thử lại')
  await page.keyboard.press('l')
  await page.keyboard.press('ArrowRight')
  // Opening the full dictionary from here reports the same problem.
  await page.keyboard.press('Control+k')
  await page.waitForSelector('#book[open]')
  await page.waitForTimeout(200)
  assert.match(await page.textContent('#entry'), /Không tải được từ điển/)
  assert.equal(await page.evaluate(() => tries), 2)
  await page.keyboard.press('Escape')
  await page.evaluate(() => peekText())
  await page.waitForSelector('#quick[open]')
  await page.evaluate(() => {
    offline = false
  })
  await page.keyboard.press('Enter')
  await page.waitForSelector('#quick .meaning')
  assert.match(await page.textContent('#quick'), /wrench/)
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'sentence')
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const sizes = [
      [1366, 768],
      [1200, 680],
      [768, 1024],
      [360, 740],
      [320, 568],
    ]
    // Two at a time: quicker, without starving a page while it loads.
    const next = async () => {
      for (let size; (size = sizes.shift()); ) await test(browser, ...size)
    }
    await Promise.all([next(), next()])
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
