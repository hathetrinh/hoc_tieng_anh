const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const topics = require('../assets/tutor/workspace-v8.json')
async function test(browser, width) {
  const page = await browser.newPage({
    viewport: { width, height: width === 1366 ? 768 : 800 },
    offline: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url())
  })
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  const key = (k) => page.keyboard.press(k)
  const click = (s) => page.click(s)
  const input = page.locator('#sentence')
  const feedback = () => page.textContent('#feedback')
  const cursor = () =>
    input.evaluate((el) => [
      document.activeElement.id,
      el.selectionStart,
      el.selectionEnd,
    ])
  const shot = async (name) => {
    if (process.env.DEMO_SHOTS)
      await page.screenshot({
        path: resolve(process.env.DEMO_SHOTS, name + width + '.png'),
        fullPage: true,
      })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      width + ' overflow',
    )
  }
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v8.html')).href)
  assert.deepEqual(errors, [])
  await shot('home')
  assert.equal(await page.locator('#routes button').count(), 6)
  await key('2')
  await click('#extra .choice:last-child')
  assert.match(await page.textContent('#extra .verdict'), /Chưa đúng/)
  await click('#extra .choice:first-child')
  await click('#extra .primary')
  await click('#extra .choice:last-child')
  await click('#extra .primary')
  await key('3')
  await click('#extra .choice:first-child')
  assert.match(await page.textContent('#extra'), /Noah từng/)
  await click('#extra .choice:nth-child(2)')
  await click('#extra .primary')
  await key('5')
  assert(await page.isVisible('.listeningPanel'))
  assert(await page.isHidden('.listeningPanel p'))
  await shot('listening')
  await key('r')
  await page.waitForFunction(() => current?.clip?.currentTime > 0)
  await click('.listeningPanel .choices .chip')
  await page.waitForFunction(
    () => current?.clip?.playbackRate === 0.75 && current.clip.currentTime > 0,
  )
  await key('t')
  assert(await page.isVisible('.listeningPanel p'))
  await key('Escape')
  await page.waitForFunction(() => current === null)
  await key('5')
  await click('#extra .choice:last-child')
  assert.match(await page.textContent('#extra'), /từ đầu tiên/)
  for (const [index, answer] of [1, 2, 1, 2, 3].entries()) {
    if (index === 1) {
      await key('Escape')
      await page.waitForFunction(() =>
        document
          .querySelector('#routes')
          .textContent.includes('Tiếp tục câu 2'),
      )
      await key('5')
    }
    await click('#extra .choice:nth-child(' + answer + ')')
    await click('#extra .primary')
  }
  await page.waitForFunction(() => !document.querySelector('#extra').open)
  await click('#voice')
  assert(await page.isVisible('#reader'))
  await key('Escape')
  await key('4')
  assert(await page.isVisible('#book'))
  await key('Escape')
  await key('6')
  await click('#extra .primary')
  await page.waitForSelector('#book')
  await key('Escape')
  await key('1')
  await shot('write')
  assert.equal((await cursor())[0], 'sentence')
  await key('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.id), 'suggest')
  await key('Shift+Tab')
  await key('Control+Enter')
  assert.match(await feedback(), /Hãy viết/)
  await input.fill('not in sample')
  await key('Enter')
  assert.match(await feedback(), /ngoài/)
  await click('#topics button')
  await click('#feedback .choices button')
  for (const t of topics) {
    await input.fill(t.vi)
    await click('#suggest')
    assert.equal(await input.inputValue(), t.vi)
    assert.match(await feedback(), new RegExp(t.en))
    await click('#feedback .primary')
    assert.equal(await input.inputValue(), t.en)
    await click('#undoLine')
    assert.equal(await input.inputValue(), t.vi)
    await input.fill('  ' + t.wrong.replaceAll(' ', '  '))
    await key('Meta+Enter')
    // The learner tries first. The answer appears only on request.
    assert.doesNotMatch(await feedback(), new RegExp('\\b' + t.after + '\\b'))
    assert.equal(await page.textContent('#feedback mark'), t.before)
    if (t.id === 'work') await shot('repair')
    await click('#feedback .choices button')
    assert.match(await feedback(), new RegExp(t.before + ' → ' + t.after))
    await click('#feedback .listen')
    assert.match(await feedback(), /Dừng/)
    await click('#feedback .listen')
    await key('Control+Enter')
    assert.equal(
      await input.evaluate((el) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      ),
      t.before,
    )
    await page.keyboard.insertText(t.after)
    assert.match(await feedback(), /Kiểm tra lại/)
    await key('Enter')
    assert.match(await feedback(), /đúng thì/)
    await click('#feedback .primary')
    assert.equal(await input.inputValue(), '')
    assert.match(await page.textContent('#previous'), new RegExp(t.next))
  }
  await input.fill('I went to work yesterday.')
  await input.evaluate((el) => el.setSelectionRange(2, 6))
  await key('F2')
  assert.equal(await page.textContent('#quick strong'), 'went')
  await key('Escape')
  assert.deepEqual(await cursor(), ['sentence', 2, 6])
  await key('Meta+k')
  await page.fill('#query', 'light')
  await key('Enter')
  await key('ArrowRight')
  await key('Meta+Enter')
  await key('Meta+Shift+Enter')
  await key('Meta+Shift+Enter')
  assert.equal(await page.inputValue('#query'), 'light')
  assert.equal(await page.textContent('#entry .meaning'), 'nhẹ')
  await key('Escape')
  assert.deepEqual(await cursor(), ['sentence', 2, 6])
  for (const id of ['conversation', 'explore']) {
    await click('#' + id)
    await key('Meta+Enter')
    await key('Escape')
    await page.waitForFunction(() => document.activeElement.id === 'sentence')
    assert.deepEqual(await cursor(), ['sentence', 2, 6])
  }
  await click('#storeLine')
  await click('#storeLine')
  await key('Escape')
  await page.waitForSelector('#home')
  await key('6')
  await click('#extra .primary')
  assert.match(await page.textContent('#extra'), /nhẹ/)
  await click('#extra .primary')
  await page.reload()
  await click('#recentWords button:first-child')
  assert.equal(await page.textContent('#entry .meaning'), 'nhẹ')
  await key('Escape')
  await click('#resume')
  assert.equal(await input.inputValue(), topics[0].en)
  await click('#savedLines')
  assert.equal(await page.locator('#extra article').count(), 1)
  await click('#extra article button:last-child')
  assert.equal(await page.locator('#extra article').count(), 0)
  await key('Escape')
  await page.evaluate(() =>
    localStorage.setItem(
      'daylish-account',
      JSON.stringify({ email: 'demo@example.test', id: 'other' }),
    ),
  )
  await page.reload()
  await click('#grammar')
  assert.equal(await input.inputValue(), '')
  await input.fill('I went to work yesterday.')
  await input.evaluate((el) => {
    for (const data of [{ isComposing: true }, { repeat: true }]) {
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          bubbles: true,
          ctrlKey: true,
          ...data,
        }),
      )
    }
  })
  assert.equal(await feedback(), '')
  await page.evaluate(async () => {
    let resolveOld
    const old = evaluateDraft(
      'check',
      () =>
        new Promise((resolve) => {
          resolveOld = resolve
        }),
    )
    await evaluateDraft('check', async () => ({
      kind: 'correct',
      answer: field.value,
      topic: topics[0],
    }))
    resolveOld({ kind: 'unknown' })
    await old
  })
  assert.match(await feedback(), /đúng thì/)
  await page.evaluate(async () => {
    await evaluateDraft('check', async () => ({ kind: 'repair' }))
  })
  assert.match(await feedback(), /phản hồi hợp lệ/)
  await page.evaluate(async () => {
    let calls = 0
    await evaluateDraft('check', async (text, mode) => {
      if (!calls++) throw Error('offline')
      return matchExample(text, mode)
    })
  })
  await click('#feedback .retry')
  assert.match(await feedback(), /đúng thì/)
  await input.fill('Still here')
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw Error('blocked')
    }
  })
  await click('#storeLine')
  assert.match(await page.textContent('#writeNote'), /Không lưu/)
  assert.equal(await input.inputValue(), 'Still here')
  assert.deepEqual(errors, [])
  await page.close()
  console.log(width, 'OK')
}
async function draftTest(browser) {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v8.html')).href)
  await page.click('#grammar')
  const text = () => page.inputValue('#sentence')
  const example = async (n) => {
    await page.click('#topics button:nth-child(' + n + ')')
    await page.click('#feedback .choices button')
  }
  // Undo must not discard text typed after the replacement.
  await page.fill('#sentence', 'First draft')
  await example(1)
  await page.fill('#sentence', 'Newer draft')
  await page.click('#undoLine')
  assert.equal(await text(), 'First draft')
  await page.click('#undoLine')
  assert.equal(await text(), 'Newer draft')
  // Two replacements and a reload must still lead back to the learner's text.
  await example(1)
  await example(2)
  await page.reload()
  await page.click('#grammar')
  assert.equal(await text(), topics[1].vi)
  await page.click('#undoLine')
  assert.equal(await text(), topics[0].vi)
  await page.click('#undoLine')
  assert.equal(await text(), 'Newer draft')
  // Pasted Vietnamese may use decomposed accents.
  await page.fill('#sentence', topics[0].vi.normalize('NFD'))
  await page.click('#suggest')
  assert.match(await page.textContent('#feedback'), new RegExp(topics[0].en))
  assert.deepEqual(errors, [])
  await page.close()
}
async function designTest(browser) {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 360, height: 740 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v8.html')).href)
  const focused = () => page.evaluate(() => document.activeElement.textContent)
  const input = page.locator('#sentence')
  // Opening an activity must not put Enter on the close button.
  for (const key of ['2', '3', '5', '6']) {
    await page.keyboard.press(key)
    assert.doesNotMatch(await focused(), /Đóng/)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !extra.open)
  }
  await page.click('#grammar')
  // A second wrong form still gets a hint, in either word order.
  for (const [text, verb] of [
    ['Yesterday I goed to work.', 'goed'],
    ['I wented to work yesterday.', 'wented'],
    ['I go to work yesterday.', 'go'],
  ]) {
    await input.fill(text)
    await input.press('Enter')
    assert.equal(await page.textContent('#feedback mark'), verb)
    assert.match(await focused(), /Tự sửa/)
    assert.doesNotMatch(await page.textContent('#feedback'), /\bwent\b/)
    await page.keyboard.press('Enter')
    assert.equal(
      await input.evaluate((el) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      ),
      verb,
    )
  }
  // A valid verb that is not in the samples must not be marked wrong.
  await input.fill('I drove to work yesterday.')
  await input.press('Enter')
  assert.match(await page.textContent('#feedback'), /ngoài/)
  await input.fill('I went to work yesterday.')
  await input.press('Enter')
  assert.match(await focused(), /Viết tiếp/)
  // The save message is visible where the learner tapped.
  for (const text of ['First line', 'Second line']) {
    await input.fill(text)
    await page.click('#storeLine')
    const box = await page.locator('#writeNote').boundingBox()
    assert(box.y >= 0 && box.y + box.height <= 740)
  }
  await page.click('#savedLines')
  const lines = () => page.locator('#extra article p').allTextContents()
  await page.click('#extra article:last-of-type button:last-child')
  assert.deepEqual(await lines(), ['Second line'])
  assert.match(await focused(), /Hoàn tác/)
  await page.keyboard.press('Enter')
  assert.deepEqual(await lines(), ['Second line', 'First line'])
  await page.keyboard.press('Escape')
  await page.click('#homeTab')
  assert(await page.isHidden('#sessionNote'))
  assert.deepEqual(errors, [])
  await page.close()
}
async function editsTest(browser, width) {
  const page = await browser.newPage({
    offline: true,
    viewport: { width, height: 740 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v8.html')).href)
  await page.click('#grammar')
  const input = page.locator('#sentence')
  const feedback = () => page.textContent('#feedback')
  const items = () =>
    page.locator('#feedback .edits li button').allTextContents()
  const selection = () =>
    input.evaluate((el) => [
      document.activeElement.id,
      el.selectionStart,
      el.value.slice(el.selectionStart, el.selectionEnd),
    ])
  const shot = async (name) => {
    if (process.env.DEMO_SHOTS)
      await page.screenshot({
        path: resolve(process.env.DEMO_SHOTS, name + width + '.png'),
        fullPage: true,
      })
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  }
  const long = 'yesterday i go to park and eat a ice cream'
  await page.click('#topics button:last-child')
  await page.click('#feedback .choices button:last-child')
  assert.equal(await input.inputValue(), long)
  await input.press('Enter')
  assert.match(await feedback(), /Có 4 chỗ cần sửa/)
  assert.deepEqual(await items(), [
    'Thì quá khứ · “go”',
    'Mạo từ · trước “park”',
    'Thì quá khứ · “eat”',
    'Mạo từ · “a”',
  ])
  assert.doesNotMatch(await feedback(), /went|\bate\b|\bthe\b|\ban\b/)
  assert.match(await feedback(), /Chi tiết nhỏ: viết “Yesterday”, viết “I”/)
  await shot('edits')
  // Fix every place in one pass. The rest of the list follows the typing.
  await page.keyboard.press('Enter')
  assert.deepEqual(await selection(), ['sentence', 12, 'go'])
  await page.keyboard.type('went')
  assert.match(await feedback(), /Còn 3 chỗ/)
  await page.click('#feedback .edits li:nth-child(1) button')
  assert.deepEqual(await selection(), ['sentence', 20, ''])
  await page.keyboard.type('the ')
  await page.click('#feedback .edits li:nth-child(2) button')
  assert.equal((await selection())[2], 'a')
  await page.keyboard.type('an')
  assert.deepEqual(await items(), ['Thì quá khứ · “eat”'])
  // Checking early keeps the learner on the sample, with only the open mistake.
  await page.keyboard.press('Enter')
  assert.match(await feedback(), /Có một chỗ cần sửa/)
  await page.keyboard.press('Enter')
  assert.equal((await selection())[2], 'eat')
  await page.keyboard.type('ate')
  assert.match(await feedback(), /Kiểm tra lại/)
  await page.keyboard.press('Enter')
  assert.match(await feedback(), /chưa phát hiện lỗi/)
  assert.match(await feedback(), /thêm dấu chấm/)
  await page.click('#feedback .primary')
  assert.match(
    await page.textContent('#previous'),
    /Yesterday I went to the park and ate an ice cream\./,
  )
  // The answer gives each change and its reason.
  await input.fill(long)
  await input.press('Enter')
  await page.click('#feedback .choices button')
  for (const part of ['go → went', 'thêm “the”', 'eat → ate', 'a → an'])
    assert((await feedback()).includes(part), part)
  await shot('answer')
  // Answers in the shape a model adapter returns.
  const reply = (text, response) =>
    page.evaluate(
      async ([text, response]) => {
        field.value = text
        await evaluateDraft('check', async () => response)
      },
      [text, response],
    )
  const edit = (start, before, after) => ({
    start,
    end: start + before.length,
    before,
    after,
    title: 'Mạo từ',
    reason: 'Lý do.',
  })
  // A repeated word uses its position, and an emoji counts as two units.
  await reply('The cat saw 😀 the the dog.', {
    kind: 'repair',
    answer: 'The cat saw 😀 the dog.',
    edits: [edit(19, 'the', '')],
  })
  await page.click('#feedback .primary')
  assert.deepEqual(await selection(), ['sentence', 19, 'the'])
  await page.click('#feedback .choices button')
  assert.match(await feedback(), /bỏ “the”/)
  await reply('I went to park.', {
    kind: 'time',
    answer: 'I went to the park.',
    edits: [edit(10, '', 'the')],
  })
  assert.match(await feedback(), /mốc thời gian.*What did you do yesterday/)
  assert.doesNotMatch(await feedback(), /đáp án/)
  await page.click('#feedback .choices button')
  assert.match(await feedback(), /thêm “the”/)
  await reply('I will fly soon.', { kind: 'time', edits: [] })
  assert.match(await feedback(), /mốc thời gian/)
  await reply('I like cats.', { kind: 'unrelated' })
  assert.match(await feedback(), /chưa trả lời câu hỏi.*What did you do/)
  await reply('I like cats.', { kind: 'unsure' })
  assert.match(await feedback(), /chưa chắc/)
  assert.doesNotMatch(await feedback(), /✓/)
  await reply('Mình đi chơi.', { kind: 'vietnamese' })
  assert.doesNotMatch(await feedback(), /Gợi ý cách nói/)
  assert.equal(await input.inputValue(), 'Mình đi chơi.')
  // Only a capital letter is wrong: a light note, and the learner may go on.
  await reply('i left.', {
    kind: 'repair',
    answer: 'I left.',
    edits: [edit(0, 'i', 'I')],
  })
  assert.match(await feedback(), /Chi tiết nhỏ.*Viết tiếp/)
  for (const edits of [
    undefined,
    [],
    [edit(0, 'You', 'We')],
    [edit(7, 'to', 'at'), edit(0, 'I', 'We')],
    [{ ...edit(0, 'I', 'We'), title: '' }],
  ]) {
    await reply('I went to park.', { kind: 'repair', answer: 'x', edits })
    assert.match(await feedback(), /phản hồi hợp lệ/)
  }
  assert.deepEqual(errors, [])
  await page.close()
}
async function voiceTest(browser) {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.addInitScript(() => {
    speechSynthesis.speak = (utterance) => {
      window.lastVoice = utterance
    }
    speechSynthesis.cancel = () => {
      window.cancelled = true
    }
  })
  await page.goto(pathToFileURL(resolve('dist/daylish-voice-v8.html')).href)
  await page.click('#grammar')
  await page.fill('#sentence', topics[0].en)
  await page.click('#check')
  await page.click('#feedback .listen')
  assert.equal(await page.evaluate(() => lastVoice.text), topics[0].en)
  await page.click('#feedback .listen')
  assert(await page.evaluate(() => cancelled))
  await page.click('#feedback .listen')
  await page.evaluate(() => lastVoice.onerror())
  assert.match(await page.textContent('#feedback'), /Không đọc được/)
  await page.click('#storeLine')
  assert.match(await page.textContent('#writeNote'), /Đã lưu/)
  await page.focus('#sentence')
  await page.keyboard.press('Control+k')
  assert(await page.isVisible('#book'))
  assert.deepEqual(errors, [])
  await page.close()
}
// Every exercise can be answered with number keys, and closing one keeps the place on Home.
async function numberKeysTest(browser) {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v8.html')).href)
  const key = (k) => page.keyboard.press(k)
  const verdict = () => page.textContent('#extra .verdict')
  await key('2')
  assert.deepEqual(
    await page.locator('#extra .choice kbd').allTextContents(),
    [await page.evaluate(() => altName + ' 1'), await page.evaluate(() => altName + ' 2')],
  )
  // Keys without an answer, shortcuts and a held key do nothing.
  await key('9')
  await key('0')
  await key('Control+1')
  await page.evaluate(() => {
    for (const data of [{ repeat: true }, { isComposing: true }])
      document.activeElement.dispatchEvent(
        new KeyboardEvent('keydown', { key: '1', bubbles: true, ...data }),
      )
  })
  assert.equal(await verdict(), '')
  await key('2')
  assert.match(await verdict(), /Chưa đúng/)
  await key('1')
  assert.match(await verdict(), /✓ Good morning/)
  await key('Enter')
  await key('2')
  await key('Enter')
  assert(await page.isHidden('#extra'))
  await key('3')
  await key('2')
  assert.match(await verdict(), /✓/)
  await key('Enter')
  assert(await page.isHidden('#extra'))
  await key('5')
  for (const answer of [1, 2, 1, 2, 3]) {
    await key(String(answer))
    assert.match(await verdict(), /✓/)
    await key('Enter')
  }
  assert(await page.isHidden('#extra'))
  assert.deepEqual(errors, [])
  await page.close()
}
async function homeFocusTest(browser) {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v8.html')).href)
  const key = (k) => page.keyboard.press(k)
  // Home redraws after the close event, so wait for it before reading focus.
  const closeDialog = async () => {
    await page.evaluate(() => {
      window.redrawn = false
      document
        .querySelector('dialog[open]')
        .addEventListener('close', () => (window.redrawn = true), {
          once: true,
        })
    })
    await key('Escape')
    await page.waitForFunction(() => window.redrawn)
  }
  const focused = () =>
    page.evaluate(() => {
      const el = document.activeElement
      return el.getAttribute('aria-keyshortcuts') ?? el.textContent.slice(0, 40)
    })
  for (const route of ['2', '3', '4', '5', '6']) {
    await key(route)
    await closeDialog()
    assert.equal(await focused(), route + ' Alt+' + route)
  }
  // The recent words are redrawn when the dictionary closes.
  await page.evaluate(() =>
    localStorage.setItem(
      favoritesKey,
      JSON.stringify([
        ['light', 0],
        ['book', 0],
      ]),
    ),
  )
  await page.reload()
  await page.focus('#recentWords button:nth-child(2)')
  await key('Enter')
  await closeDialog()
  assert.equal(await focused(), 'book')
  await key('Enter')
  await key('Control+Enter')
  await closeDialog()
  assert.equal(await focused(), 'light')
  assert.deepEqual(errors, [])
  await page.close()
}
// Every writing action has a key, and only keys that work are named.
async function writingKeysTest(browser) {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1366, height: 768 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(2500)
  page.setDefaultNavigationTimeout(15000)
  await page.goto(pathToFileURL(resolve('dist/daylish-demo-v8.html')).href)
  const key = (k) => page.keyboard.press(k)
  const focused = () =>
    page.evaluate(
      () => document.activeElement.id || document.activeElement.textContent,
    )
  const badges = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('#lesson .actions kbd, #feedback kbd')]
        .filter((x) => x.getClientRects().length)
        .map((x) => x.parentElement.firstChild.data + '|' + x.textContent),
    )
  await key('1')
  assert.deepEqual(await badges(), ['Kiểm tra câu|Enter'])
  await page.fill('#sentence', 'yesterday i go to park and eat a ice cream')
  await key('Enter')
  const [primary, reveal, ...others] = await badges()
  assert.match(primary, /^Tự sửa\|.+ Enter$/)
  assert.match(reveal, /^Xem đáp án\|(⌥|Alt) A$/)
  assert.deepEqual(others, [])

  // A number goes to that mistake, and typing it later is only text.
  await key('3')
  assert.equal(
    await page.evaluate(() =>
      field.value.slice(field.selectionStart, field.selectionEnd),
    ),
    'eat',
  )
  assert.deepEqual(await badges(), ['Kiểm tra câu|Enter'])
  await key('Enter')

  // The answer opens beside the learner's own sentence, which stays in view.
  await key('a')
  assert.match(await focused(), /^Dùng câu này/)
  const inView = (selector) =>
    page.evaluate((s) => {
      const box = document.querySelector(s).getBoundingClientRect()
      return box.top >= 0 && box.bottom <= innerHeight
    }, selector)
  assert(await inView('#sentence'), 'sentence out of view')
  assert(await inView('#feedback .answer .word'), 'answer out of view')
  assert(
    await page.evaluate(() => {
      const box = document.activeElement.getBoundingClientRect()
      return box.top >= 6 && box.bottom <= innerHeight - 6
    }),
    'focus out of view',
  )
  await key('s')
  assert.match(await page.textContent('#writeNote'), /Đã lưu “Yesterday I went/)
  await key('l')
  assert.match(await page.textContent('#feedback .listen'), /Dừng/)
  await key('l')

  // Escape leaves the feedback first, then the page.
  await key('Escape')
  assert.equal(await focused(), 'sentence')
  assert(await page.isHidden('#home'))
  await key('Escape')
  assert(await page.isVisible('#home'))

  // The letters are ordinary text while writing.
  await key('1')
  await page.fill('#sentence', '')
  await page.keyboard.type('sal1')
  assert.equal(await page.inputValue('#sentence'), 'sal1')

  // A checked sentence is one Tab stop, with arrows between its words.
  await page.fill('#sentence', 'I went to work yesterday.')
  await key('Enter')
  assert.match(await focused(), /^Viết tiếp/)
  assert.equal(
    await page.locator('#feedback .word[tabindex="0"]').count(),
    1,
  )
  await page.focus('#feedback .word')
  await key('ArrowLeft')
  assert.equal(await focused(), 'I')
  await key('ArrowRight')
  assert.equal(await focused(), 'went')
  await key('Enter')
  assert.equal(await page.textContent('#quick strong'), 'went')
  await key('Escape')
  assert.equal(await focused(), 'went')
  await key('Tab')
  assert.match(await focused(), /Nghe câu/)

  // F2 after the full stop looks up the last word, but not part of a Vietnamese one.
  const peekAtEnd = async (text) => {
    await page.fill('#sentence', text)
    await page.evaluate(() => {
      field.focus()
      field.setSelectionRange(field.value.length, field.value.length)
    })
    await key('F2')
  }
  await peekAtEnd('I went to school. ')
  assert.equal(await page.textContent('#quick strong'), 'school')
  await key('Escape')
  await peekAtEnd('Hôm qua mình đi học.')
  assert(await page.isHidden('#quick'))
  assert(await page.isVisible('#book'))
  assert.equal(await page.inputValue('#query'), '')
  assert.deepEqual(errors, [])
  await page.close()
}
async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    await voiceTest(browser)
    await draftTest(browser)
    await designTest(browser)
    await numberKeysTest(browser)
    await homeFocusTest(browser)
    await writingKeysTest(browser)
    for (const width of [1366, 360, 320]) await editsTest(browser, width)
    for (const width of [1366, 360, 320, 768]) await test(browser, width)
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
