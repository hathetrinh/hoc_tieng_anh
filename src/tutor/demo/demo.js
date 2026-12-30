const writingDemo = Boolean(document.getElementById('topics'))
const field = document.querySelector('textarea')
const result = document.querySelector('#feedback')
function add(parent, tag, text = '', style = '') {
  const node = document.createElement(tag)
  node.className = style
  node.textContent = text
  parent.append(node)
  return node
}
const exercises = [
  ['I go to school yesterday.', 'go', 'went'],
  ['I drink water yesterday.', 'drink', 'drank'],
  ['I study English yesterday.', 'study', 'studied'],
]
let exercise = 0
const explanations = [
  'Go là động từ bất quy tắc. Dạng quá khứ là went.',
  'Drink là động từ bất quy tắc. Khi kể chuyện hôm qua, dùng drank.',
  'Study kết thúc bằng phụ âm và y. Đổi y thành i rồi thêm -ed để được studied.',
]
function showSummary(focus = true) {
  stopReading()
  result.replaceChildren()
  const count = exercise + 1
  const done = count === exercises.length
  const panel = add(result, 'section', '', 'recap')
  add(panel, 'h3', done ? '✓ Hoàn thành bài học' : 'Tạm dừng tại đây')
  add(panel, 'h2', count + ' / ' + exercises.length + ' câu đã sửa đúng')
  for (const [sample, before, after] of exercises.slice(0, count)) {
    const row = add(panel, 'div', '', 'pair')
    add(row, 'span', before)
    add(row, 'span', '→')
    add(row, 'b', after)
    listen(row, sample.replace(before, after), 'Nghe')
  }
  if (!done)
    action(
      result,
      'Tiếp tục',
      () => {
        startExercise(count)
        field.focus()
      },
      'primary',
    )
  action(
    result,
    'Luyện lại từ đầu',
    () => {
      startExercise(0)
      field.focus()
    },
    'restart',
  )
  if (focus) result.focus()
}

const step = document.querySelector('#step')
function startExercise(i) {
  exercise = i
  step.textContent = 'Quá khứ đơn · Câu ' + (i + 1) + ' / ' + exercises.length
  field.value = exercises[i][0]
  checkAnswer()
}
function selectError(start, length) {
  field.focus()
  field.setSelectionRange(start, start + length)
}
function checkAnswer(focus = true) {
  stopReading()
  result.replaceChildren()
  const [sample, before, after] = exercises[exercise]
  const answer = sample.replace(before, after)
  const input = field.value.trim()
  const tokens = [...input.replace(/[.!?]$/, '').matchAll(/\S+/g)]
  const parts = tokens.map((token) => token[0])
  const attempted = parts[1] || ''
  const expected = sample.slice(0, -1).split(' ')
  if (
    !/^[a-z]+$/i.test(attempted) ||
    parts.length !== expected.length ||
    expected.some(
      (part, i) => i !== 1 && part.toLowerCase() !== parts[i].toLowerCase(),
    )
  ) {
    add(
      result,
      'p',
      'Bài này chỉ kiểm tra động từ trong câu mẫu. Giữ phần còn lại của câu và thử lại nhé.',
      'note',
    )
    add(result, 'p', sample, 'en')
    action(result, 'Tiếp tục sửa', () => field.focus(), 'retry')
    return
  }
  const correct = attempted.toLowerCase() === after
  const card = add(result, 'section', '', correct ? 'good' : 'old')
  add(card, 'h3', correct ? '✓ Đúng dạng quá khứ' : 'Một động từ cần sửa')
  const line = add(card, 'p', '', 'en')
  line.lang = 'en'
  const start = tokens[1].index
  const end = start + attempted.length
  line.append(input.slice(0, start))
  add(line, 'mark', input.slice(start, end))
  line.append(input.slice(end))
  clickable(line)
  if (!correct) {
    const hint = add(result, 'article')
    add(hint, 'h3', 'Gợi ý')
    const fix = add(hint, 'div', '', 'fix')
    add(fix, 'del', attempted)
    fix.append(' → ')
    add(fix, 'ins', after)
    add(
      hint,
      'p',
      attempted.toLowerCase() === before
        ? '“Yesterday” cho biết việc đã xảy ra hôm qua. Thử đổi “' +
            before +
            '” thành “' +
            after +
            '”.'
        : explanations[exercise],
    )
    action(
      result,
      'Tự sửa lại',
      () => selectError(field.value.indexOf(input) + start, attempted.length),
      'primary',
    )
    listen(result, answer, 'Nghe câu đúng')
    action(result, 'Luyện đọc câu đúng', () => switchView(true, answer))
  } else {
    add(card, 'p', 'Bạn đã dùng đúng “' + after + '” để kể chuyện hôm qua.')
    listen(card, answer, 'Nghe lại')
    const last = exercise === exercises.length - 1
    const next = action(
      result,
      last ? 'Xem tổng kết →' : 'Câu tiếp theo →',
      () => {
        if (last) return showSummary()
        startExercise(exercise + 1)
        field.focus()
      },
      'primary',
    )
    if (!last) action(result, 'Kết thúc', showSummary)
    action(result, 'Luyện nói', () => switchView(true, answer))
    if (focus) next.focus({ preventScroll: true })
  }
}
field.oninput = () => {
  stopReading()
  result.replaceChildren()
}
function submitAnswer(event) {
  event.preventDefault()
  if (!field.value.trim()) return field.focus()
  checkAnswer()
  if (innerWidth <= 800) result.scrollIntoView({ block: 'nearest' })
}
field.form.onsubmit = submitAnswer
field.onkeydown = (event) => {
  if (
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return
  if (event.key === 'Enter' && !event.repeat) submitAnswer(event)
}
const book = document.querySelector('#book')
const search = document.querySelector('#query')
const entry = document.querySelector('#entry')
const saved = document.querySelector('#saved')

function currentProfile() {
  try {
    const account = JSON.parse(localStorage.getItem('daylish-account'))
    if (
      account &&
      typeof account.id === 'string' &&
      /^[a-z0-9-]{1,64}$/i.test(account.id) &&
      typeof account.email === 'string'
    )
      return 'account.' + account.id
  } catch {}
  return 'guest'
}
const profile = currentProfile()
const v7Words =
  profile === 'guest' ? 'daylish.words' : 'daylish.words.' + profile
const favoritesKey = writingDemo
  ? 'daylish.v8.words.' + profile
  : demoMode
    ? 'daylish.demo.words'
    : v7Words
let favorites = []
let savedSenses = new Map()
function readFavorites() {
  const senses = new Map()
  // Words saved in V7 carry over until the first change made in V8.
  const stored = JSON.parse(
    localStorage.getItem(favoritesKey) ||
      (!demoMode && localStorage.getItem(v7Words)) ||
      '[]',
  )
  for (const entry of stored) {
    const [word, sense] = Array.isArray(entry) ? entry : [entry, 0]
    const known = Object.hasOwn(words, word)
    // A word from the full dictionary stays saved while its part is loading.
    if (!known && (typeof word !== 'string' || partState(word) === 'none'))
      continue
    const valid =
      Number.isInteger(sense) &&
      sense >= 0 &&
      (!known || words[word].senses[sense])
    senses.set(word, valid ? sense : 0)
  }
  return senses
}
try {
  savedSenses = readFavorites()
  favorites = [...savedSenses.keys()]
} catch {}
const savedReady = Promise.all(
  favorites.filter((w) => !Object.hasOwn(words, w)).map(loadPart),
).then(() => {
  for (const [word, sense] of savedSenses)
    if (Object.hasOwn(words, word) && !words[word].senses[sense])
      savedSenses.set(word, 0)
})
// 3 for the 1,000 most common words, 2 up to 3,000, 1 for other recorded words, 0 for the rest.
// The build sorts the recorded words by level, so it is known before a part is loaded.
const wordLevel = new Map(
  wordClips
    .split('|')
    .flatMap((list, i) => list.split(' ').filter(Boolean).map((word) => [word, 3 - i])),
)
const levelOf = (word) => wordLevel.get(word) ?? 0
// Words opened lately, newest first. They stay on this device.
const recentKey =
  writingDemo || !demoMode
    ? 'daylish.v8.recent.' + profile
    : 'daylish.demo.recent'
let recentWords = []
function readRecent() {
  try {
    const stored = JSON.parse(localStorage.getItem(recentKey) || '[]')
    recentWords = stored.filter(
      (x) =>
        typeof x === 'string' &&
        (Object.hasOwn(words, x) || partState(x) !== 'none'),
    )
  } catch {
    recentWords = []
  }
}
function writeRecent(list) {
  recentWords = list.slice(0, 100)
  try {
    localStorage.setItem(recentKey, JSON.stringify(recentWords))
  } catch {} // Looking up words still works without a history.
}
// Going through the history itself must not reorder it.
function remember(word) {
  if (!word || !Object.hasOwn(words, word)) return
  visit(word)
  if (view === 'recent') return
  readRecent()
  writeRecent([word, ...recentWords.filter((x) => x !== word)])
}
// Staying on a word counts as opening it, unless it is only the first match of a half-typed word.
let staying
function rememberLater(word) {
  clearTimeout(staying)
  const query = cleanWord(search.value)
  if (!(query && (word === query || word === baseWord(query))) && !index) return
  staying = setTimeout(() => {
    if (book.open && activeWord() === word) remember(word)
  }, 2000)
}
function action(parent, label, click, style = 'chip') {
  const item = add(parent, 'button', label, style)
  if (parent === result && (style === 'primary' || style === 'retry')) {
    item.setAttribute('aria-keyshortcuts', 'Meta+Enter Control+Enter')
    add(item, 'kbd', modifier + ' Enter')
  }
  item.type = 'button'
  item.onclick = click
  return item
}
// Names the key that runs a control. style.css shows the name on computers only.
function keyLabel(control, key) {
  control.setAttribute('aria-keyshortcuts', key)
  const label = add(control, 'kbd', key, 'keyLabel')
  label.setAttribute('aria-hidden', 'true')
  if (!/^[a-z1-9]$/i.test(key)) return
  control.setAttribute('aria-keyshortcuts', key + ' Alt+' + key)
  label.dataset.alt = altName
}
// Letters are text in the search box, so there they need Alt. Alt works in the rest of the dictionary too,
// so the keys on the buttons never change. It also gets past Vimium, which takes plain letters and digits
// before the page sees them. Two keys need another letter with Alt: Vimium mutes the tab with Alt+M, and
// Option+E types an accent on a Mac.
const altKeys = { l: 'l', s: 's', a: 'm', m: 'm', v: 'e' }
// Option changes the character on a Mac, so go by the key's position.
function plainKey(event) {
  if (/^[a-z1-9/]$/i.test(event.key)) return event.key.toLowerCase()
  if (event.code === 'Slash') return '/'
  return /^(Key[A-Z]|Digit[1-9])$/.test(event.code)
    ? event.code.at(-1).toLowerCase()
    : undefined
}
function searchKey(event) {
  if (!(book.open || quick.open) || event.ctrlKey || event.metaKey) return
  if (!event.altKey)
    return event.target === search && /^[1-9]$/.test(event.key)
      ? event.key
      : undefined
  const key = plainKey(event)
  return /^[1-9]$/.test(key) ? key : altKeys[key]
}
// Outside the dictionary, Alt with a key does what the key does alone. Text fields keep Alt for typing.
window.addEventListener(
  'keydown',
  (event) => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.isComposing) return
    const key = plainKey(event)
    if (!key || ((book.open || quick.open) && key !== '/')) return
    if (event.target.matches?.('textarea,input,select,[contenteditable=true]')) return
    const plain = new KeyboardEvent('keydown', {
      key,
      code: event.code,
      repeat: event.repeat,
      bubbles: true,
      cancelable: true,
    })
    if (!event.target.dispatchEvent(plain)) event.preventDefault()
  },
  true,
)
const byId = (id) => document.getElementById(id)
const mobile = matchMedia('(max-width:700px)')
const modifier = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'
// Labels name the Alt form of a key: the plain key works too, but not with Vimium.
const altName = modifier === '⌘' ? '⌥' : 'Alt'
document.querySelector('#openBook kbd').textContent = modifier + ' K'
byId('savedKey').textContent = modifier + ' ⇧ Enter'
byId('searchKey').textContent = modifier + ' K'
byId('relatedKey').textContent = altName + ' 1–9'
saved.title = 'Mở danh sách đã lưu · ' + modifier + ' Shift Enter'
saved.setAttribute('aria-keyshortcuts', 'Meta+Shift+Enter Control+Shift+Enter')
// On a phone the list shows several words while searching and one while reading.
let listOpen = false
function showEntry() {
  remember(activeWord())
  listOpen = false
  renderList()
  entry.focus()
}
let filtered = [],
  index = 0,
  senseIndex = 0,
  view = 'all' // 'all', 'recent' or 'saved'
const activeWord = () => filtered[index]
const viewTabs = { all: byId('allWords'), recent: byId('recent'), saved }
function focusQuery() {
  search.focus()
  search.select()
}
const views = {}
function rememberView() {
  views[view] = {
    query: search.value,
    word: activeWord(),
    index,
    senseIndex,
  }
}
function restoreView(name) {
  view = name
  if (name === 'recent') readRecent()
  // The history always opens at the newest word.
  const state = name === 'recent' ? undefined : views[name]
  search.value = state?.query ?? ''
  filter(state)
  focusQuery()
}
// The words opened, oldest first, and the place among them: Back and Forward work as in a browser.
let visits = []
let visitAt = -1
let visitsRead = false
function readVisits() {
  visits = recentWords.map((word) => ({ word, query: word, view: 'all' })).reverse()
  visitAt = visits.length - 1
}
function visit(word = activeWord()) {
  if (!word || visits[visitAt]?.word === word) return
  visits = [...visits.slice(0, visitAt + 1), { word, query: search.value, senseIndex, view }].slice(-100)
  visitAt = visits.length - 1
  renderSteps()
}
// False while another word is on screen, such as the first match of a half-typed one.
function onVisit() {
  const here = visits[visitAt]
  if (!here) return false
  const loading = view === here.view && search.value === here.query && needsLoad(cleanWord(here.query))
  return activeWord() === here.word || loading
}
const backTo = () => (onVisit() ? visitAt - 1 : visitAt)
function goTo(to) {
  const target = visits[to]
  if (!target) return
  visitAt = to
  view = target.view
  search.value = target.query
  listOpen = openWhenLoaded = false
  filter(target)
  // It may have left the saved words since.
  if (view !== 'all' && activeWord() !== target.word) {
    view = 'all'
    search.value = target.query = target.word
    target.view = 'all'
    filter(target)
  }
  entry.focus()
}
function renderSteps() {
  for (const [id, to, label, key] of [
    ['backWord', backTo(), 'Từ trước', '←'],
    ['nextVisit', visitAt + 1, 'Từ sau', '→'],
  ]) {
    const control = byId(id)
    const word = visits[to]?.word
    control.disabled = !word
    control.setAttribute('aria-label', word ? label + ': ' + word : label)
    control.title = control.getAttribute('aria-label') + ' · ' + altName + ' ' + key
  }
}
byId('backWord').onclick = () => goTo(backTo())
byId('nextVisit').onclick = () => goTo(visitAt + 1)
function follow(word) {
  visit()
  lookup(word, 0)
}
// Given a sense, opens that exact entry. Otherwise a changed form opens its base word.
function lookup(word = '', sense) {
  if (!visitsRead) {
    visitsRead = true
    readRecent()
    readVisits()
  }
  listOpen = false
  stopReading()
  if (quick.open) quick.close()
  if (!book.open) book.showModal()
  if (!word) return restoreView('all')
  view = 'all'
  search.value = word
  filter({
    word: sense === undefined ? undefined : word,
    index: 0,
    senseIndex: sense,
    open: true,
  })
  if (activeWord()) {
    remember(activeWord())
    entry.focus()
  } else focusQuery()
}
byId('openBook').onclick = () => lookup()
byId('closeBook').onclick = () => book.close()
book.addEventListener('beforetoggle', (e) => {
  if (e.newState === 'closed') rememberView()
})
book.onclose = () => {
  if (!book.open) {
    rememberView()
    stopReading()
  }
}
// Enter pressed while the word is loading opens it on arrival.
let openWhenLoaded = false
function filter(state, load = true) {
  byId('mode').lastChild.textContent = ' Xem nghĩa'
  byId('savedKey').parentElement.lastChild.textContent =
    view === 'saved' ? ' Về tra từ' : ' Đã lưu'
  search.placeholder = {
    all: 'Gõ để tra ngay…',
    recent: 'Tìm trong từ vừa tra…',
    saved: 'Tìm trong từ đã lưu…',
  }[view]
  const query = cleanWord(search.value)
  const list =
    view === 'recent'
      ? recentWords
      : view === 'saved'
        ? favorites.filter((w) => Object.hasOwn(words, w))
        : [
        ...new Set([
          'light',
          'went',
          'school',
          'book',
          'fast',
          'home',
          ...(query ? Object.keys(words) : coreWords).sort(),
        ]),
      ]
  filtered = list.filter((w) => w.startsWith(query))
  if (query && view !== 'recent')
    filtered.sort((a, b) => (b === query) - (a === query) || byUse(a, b))
  const base = query && baseWord(query)
  if (base && base !== query && list.includes(base))
    filtered = [base, ...filtered.filter((w) => w !== base)]
  for (const [name, tab] of Object.entries(viewTabs))
    tab.setAttribute('aria-pressed', String(name === view))
  byId('clearRecent').hidden = view !== 'recent' || !recentWords.length
  const found = filtered.indexOf(state?.word)
  selectWord(
    found >= 0
      ? found
      : Math.min(state?.index ?? 0, Math.max(0, filtered.length - 1)),
    found >= 0 ? state.senseIndex : undefined,
  )
  if (!load || view !== 'all' || !query || !needsLoad(query)) return
  // Show matches from the full dictionary once they arrive, unless the search moved on.
  loadWord(query).then(() => {
    if (view !== 'all' || cleanWord(search.value) !== query) return
    const picked = index > 0 && activeWord()
    filter(picked ? { word: picked, index, senseIndex } : state, false)
    if ((state?.open || openWhenLoaded) && book.open && activeWord()) showEntry()
    openWhenLoaded = false
  })
  if (!activeWord()) renderSense()
}
function selectWord(i, sense) {
  index = filtered.length ? (i + filtered.length) % filtered.length : 0
  senseIndex =
    sense ?? (writingDemo && view === 'saved' ? savedSenses.get(activeWord()) : 0) ?? 0
  renderSteps()
  const inList = byId('matches').contains(document.activeElement)
  renderList()
  renderSense()
  if (inList) byId('matches').querySelector('[aria-current=true]')?.focus()
}
function renderList() {
  const matches = byId('matches')
  matches.replaceChildren()
  const open = listOpen && (view !== 'all' || cleanWord(search.value))
  const size = mobile.matches ? (open ? 4 : 1) : 6
  // A single row is always the word being shown.
  const before = size === 1 ? 0 : size === 4 ? 1 : 2
  matches.parentElement.classList.toggle('open', size === 4)
  const first = Math.max(0, Math.min(index - before, filtered.length - size))
  filtered.slice(first, first + size).forEach((word, i) => {
    const row = action(matches, word, () => {
      selectWord(first + i)
      showEntry()
    })
    row.setAttribute('aria-current', String(word === activeWord()))
  })
  const basic = view === 'all' && wordFolder && !cleanWord(search.value)
  byId('position').textContent =
    (basic ? 'Từ cơ bản ' : '') +
    (filtered.length ? index + 1 : 0) +
    '/' +
    filtered.length
  byId('moreWords').hidden = !basic
  byId('prevWord').disabled = byId('nextWord').disabled = filtered.length < 2
}
mobile.onchange = renderList
byId('prevWord').onclick = () => selectWord(index - 1)
byId('nextWord').onclick = () => selectWord(index + 1)
for (const [name, tab] of Object.entries(viewTabs))
  tab.onclick = () => {
    rememberView()
    restoreView(name)
    if (view !== 'saved' && location.hash === '#saved')
      history.replaceState(null, '', location.pathname)
  }
let clearedWords = []
byId('clearRecent').onclick = () => {
  readRecent()
  clearedWords = recentWords
  writeRecent([])
  readVisits()
  search.value = ''
  filter()
  byId('undoClear').focus()
}
book.addEventListener('focusin', (event) => {
  const target = event.target
  if (target === search && !listOpen) {
    listOpen = true
    renderList()
    scrollToTop()
  }
  byId('focusHint').textContent =
    target === search
      ? 'Đang nhập từ'
      : target === entry
        ? 'Đang xem nghĩa'
        : target.closest('#matches')
          ? 'Đang chọn từ'
          : ''
})
search.oninput = () => {
  listOpen = true
  openWhenLoaded = false
  filter()
}
byId('search').onsubmit = (event) => {
  event.preventDefault()
  openWhenLoaded = !activeWord() && needsLoad(search.value)
  if (activeWord()) showEntry()
  else entry.querySelector('.suggestions button')?.click()
}
document.addEventListener('keydown', (event) => {
  if (event.isComposing || (!book.open && document.querySelector('#extra[open]'))) return
  const fromSearch = searchKey(event)
  if (fromSearch) {
    if (quick.open) {
      if (fromSearch !== 'l') return
      event.preventDefault()
      if (!event.repeat) quick.querySelector('.listen')?.click()
    } else if (activeWord()) runEntryKey(event, fromSearch)
    return
  }
  // Everywhere in the dictionary, or the browser would leave the page.
  if (book.open && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && /^Arrow(Left|Right)$/.test(event.key)) {
    event.preventDefault()
    byId(event.key === 'ArrowLeft' ? 'backWord' : 'nextVisit').click()
    return
  }
  if (event.altKey) return
  if (event.repeat && event.key === 'Enter') {
    event.preventDefault()
    return
  }
  const key = event.key
  const mod = event.metaKey || event.ctrlKey
  const typing = event.target.matches('textarea,input,[contenteditable=true]')
  if (mod && event.shiftKey && key === 'Enter') {
    event.preventDefault()
    if (!book.open) lookup()
    if (view === 'saved') byId('allWords').click()
    else saved.click()
    return
  }
  if ((mod && key.toLowerCase() === 'k') || (!mod && key === '/' && !typing)) {
    event.preventDefault()
    if (quick.open) quickFull()
    else if (!book.open) lookup()
    else if (view !== 'all') byId('allWords').click()
    else focusQuery()
    return
  }
  if (!book.open && !quick.open && !byId('lesson').hidden && !event.shiftKey) {
    if (!mod && key === 'F2') {
      event.preventDefault()
      if (!event.repeat) peekText()
      return
    }
    if (mod && key === 'Enter') {
      event.preventDefault()
      if (event.repeat) return
      if (writingDemo && event.target === field)
        return field.form.requestSubmit()
      const next = result.querySelector('.primary, .retry')
      if (next) next.click()
      else if (!result.querySelector('.recap')) field.form.requestSubmit()
      return
    }
  }
  if (quick.open && !mod && !event.shiftKey) {
    if (key.toLowerCase() === 'l' && !event.repeat)
      quick.querySelector('.listen')?.click()
    else if (key === 'ArrowRight') turnQuick(1)
    else if (key === 'ArrowLeft') turnQuick(-1)
    else return
    event.preventDefault()
    return
  }
  if (!book.open) return
  if (mod && key === 'Enter') {
    event.preventDefault()
    byId('saveWord')?.click()
    return
  }
  // Some layouts, such as Czech, need Shift for digits.
  if (mod || (event.shiftKey && !/^[1-9]$/.test(key)) || !activeWord()) return
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    event.preventDefault()
    selectWord(index + (key === 'ArrowDown' ? 1 : -1))
    if (document.activeElement === document.body) entry.focus()
  } else if (!typing && (key === 'ArrowLeft' || key === 'ArrowRight')) {
    event.preventDefault()
    changeSense(key === 'ArrowRight' ? 1 : -1)
  } else if (!typing && !event.repeat) {
    runEntryKey(event, key)
  }
})
function runEntryKey(event, key) {
  const control = entryControl(key)
  if (!control) return
  event.preventDefault()
  if (event.repeat) return
  // The new meanings appear in place of the button, so bring that place into view.
  if (/^[am]$/i.test(key)) control.scrollIntoView({ block: 'center' })
  control.click()
}
function entryControl(key) {
  if (key === 'Backspace') return byId('backWord')
  if (/^[1-9]$/.test(key))
    return entry.querySelectorAll('button.related')[Number(key) - 1]
  const selector = {
    l: '.tools .listen',
    e: '.sample .listen',
    s: '#saveWord',
    v: '.sample .listen',
    m: '#fullMeanings, .moreButton',
    a: '#fullMeanings, .moreButton',
  }[key.toLowerCase()]
  return selector && entry.querySelector(selector)
}
let openWordBank = null
function saveControl(controls, word, selectedSense = () => senseIndex) {
  const label = () => (favorites.includes(word) ? '✓ Đã lưu' : 'Lưu')
  const save = action(controls, label(), async () => {
    const remove = favorites.includes(word)
    const sense = selectedSense()
    // Apply the action shown in this tab to the latest list, including other tabs' senses.
    function commit() {
      const latest = readFavorites()
      latest.delete(word)
      const next = remove ? latest : new Map([[word, sense], ...latest])
      const keys = [...next.keys()]
      localStorage.setItem(favoritesKey, JSON.stringify(writingDemo ? [...next] : keys))
      savedSenses = next
      favorites = keys
    }
    save.disabled = true
    try {
      // Chrome can defer file:// locks past a reload. Save local files synchronously.
      if (location.protocol !== 'file:' && navigator.locks)
        await navigator.locks.request(favoritesKey, commit)
      else commit()
      save.textContent = label()
      if (save.id) keyLabel(save, 'S')
      if (view === 'saved' && book.open) {
        if (!favorites.length) search.value = ''
        filter({ index })
        focusQuery()
      }
    } catch {
      save.textContent = 'Không lưu được'
    } finally {
      save.disabled = false
    }
  })
  if (!favorites.includes(word))
    save.insertAdjacentHTML(
      'afterbegin',
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    )
  return save
}
const quick = byId('quick')
byId('peekText').onclick = peekText
byId('peekText').setAttribute('aria-keyshortcuts', 'F2')
function peekText() {
  const { value, selectionStart: start, selectionEnd: end } = field
  const selected = value.slice(start, end).trim()
  // The word at the cursor, or the last one before it, as after a full stop.
  const nearest = [
    ...value.matchAll(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu),
  ].findLast((m) => m.index <= start)?.[0]
  field.focus()
  const word = selected || (/^[a-z'’]+$/i.test(nearest ?? '') && nearest)
  if (word) peek(field, word)
  else lookup()
}
quick.onclose = () => {
  if (!book.open) stopReading()
}
quick.onclick = (e) => {
  if (e.target === quick && !quick.matches(':hover')) quick.close()
}
let turnQuick = () => {}
let quickFull = () => lookup()
function peek(anchor, word) {
  word = word.toLowerCase()
  const base = baseWord(word)
  if (!base && needsLoad(word)) {
    loadWord(word).then(() => {
      if (book.open || quick.open || !anchor.isConnected) return
      if (!baseWord(word) && partState(cleanWord(word)) === 'failed')
        peekFailed(anchor, word)
      else peek(anchor, word)
    })
    return
  }
  if (!base) return lookup(word)
  const form = word.replaceAll('’', "'")
  word = base
  stopReading()
  const data = words[word]
  quick.replaceChildren()
  const heading = add(quick, 'div', '', 'line')
  add(heading, 'strong', word).lang = 'en'
  add(heading, 'span', '/' + data.ipa + '/', 'ipa')
  action(heading, 'Đóng', () => quick.close())
  if (form !== word) add(quick, 'p', form + ' → ' + word, 'muted').lang = 'en'
  const meaning = add(quick, 'p', '', 'meaning')
  let sense = 0
  function display() {
    const item = data.senses[sense]
    showMeaning(meaning, item.meaning)
    if (quick.open) positionQuick(anchor)
    if (data.senses.length > 1)
      next.textContent =
        'Nghĩa ' + (sense + 1) + '/' + data.senses.length + ' →'
  }
  turnQuick = (step) => {
    const count = data.senses.length
    sense = (sense + step + count) % count
    display()
  }
  const next = action(quick, '', () => turnQuick(1))
  next.hidden = data.senses.length === 1
  display()
  listen(quick, word, 'Nghe', 'L')
  const status = quick.querySelector('[role=status]')
  status.classList.add('quickStatus')
  saveControl(quick, word, () => sense)
  quickFull = () => lookup(word, sense)
  action(quick, 'Xem đầy đủ', () => quickFull(), 'primary')
  quick.append(status)
  quick.showModal()
  positionQuick(anchor)
}
// Loading again by itself would repeat for as long as the network is down.
function peekFailed(anchor, word) {
  stopReading()
  turnQuick = () => {}
  quickFull = () => lookup(word)
  quick.replaceChildren()
  const heading = add(quick, 'div', '', 'line')
  add(heading, 'strong', word).lang = 'en'
  const close = action(heading, 'Đóng', () => quick.close())
  add(
    quick,
    'p',
    'Không tải được từ điển. Hãy kiểm tra mạng rồi thử lại.',
  ).setAttribute('role', 'alert')
  const retry = action(
    quick,
    'Thử lại',
    () => {
      close.click()
      peek(anchor, word)
    },
    'primary',
  )
  quick.showModal()
  positionQuick(anchor)
  retry.focus()
}
function positionQuick(anchor) {
  const rect = anchor.getBoundingClientRect()
  const above = rect.top - quick.offsetHeight - 8
  const below = rect.bottom + 8
  const writing = field.getBoundingClientRect()
  const coversInput =
    below < writing.bottom && below + quick.offsetHeight > writing.top
  const top =
    above >= 4 && (coversInput || below + quick.offsetHeight > innerHeight)
      ? above
      : Math.min(below, innerHeight - quick.offsetHeight - 4)
  quick.style.top = Math.max(4, top) + 'px'
  quick.style.left =
    Math.max(6, Math.min(rect.left, innerWidth - quick.offsetWidth - 6)) + 'px'
}
// Marks the words that decide the answer, or without a list the words in “quotes”.
// Comes before clickable(), which splits the text into words.
function highlight(line, keys = [...line.textContent.matchAll(/“([^”]+)”/g)].map((x) => x[1])) {
  if (!keys?.length) return line
  const safe = [...keys].sort((a, b) => b.length - a.length).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const pieces = line.textContent.split(new RegExp('(?<![\\p{L}\\d])(' + safe.join('|') + ')(?![\\p{L}\\d])', 'giu'))
  line.replaceChildren()
  pieces.forEach((piece, i) => (i % 2 ? add(line, 'mark', piece, 'key') : line.append(piece)))
  return line
}
function clickable(line) {
  const walker = document.createTreeWalker(line, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const text of nodes) {
    const pieces = document.createDocumentFragment()
    for (const piece of text.data.split(/([a-z]+(?:[-'’][a-z]+)*)/gi)) {
      if (/^[a-z]/i.test(piece)) {
        const item = action(pieces, piece, () => peek(item, piece), 'word')
        item.setAttribute('aria-label', 'Tra từ ' + piece)
      } else pieces.append(piece)
    }
    text.replaceWith(pieces)
  }
  // The sentence is one Tab stop. The arrow keys move between its words.
  const items = [...line.querySelectorAll('.word')]
  const moveTo = (word) => {
    for (const item of items) item.tabIndex = item === word ? 0 : -1
  }
  moveTo(items[0])
  line.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
    const next = step && items[items.indexOf(e.target) + step]
    if (step && items.includes(e.target)) e.preventDefault()
    if (!next) return
    moveTo(next)
    next.focus()
  }
}
function changeSense(delta) {
  if (!Object.hasOwn(words, activeWord())) return
  const count = words[activeWord()].senses.length
  senseIndex = (senseIndex + delta + count) % count
  renderSense()
  entry.focus()
}
// The entry scrolls by itself on a wide screen, together with the list on a phone.
function scrollToTop() {
  entry.scrollTop = entry.parentElement.scrollTop = 0
}
// A word from the history may be in a part of the dictionary that is not loaded yet.
function openRecent(word) {
  const failed = partState(word) === 'failed'
  add(
    entry,
    'p',
    failed
      ? 'Không tải được từ điển. Hãy kiểm tra mạng rồi thử lại.'
      : 'Đang mở từ điển…',
    'meaning',
  )
  const load = () =>
    loadPart(word).then(() => {
      if (activeWord() !== word) return
      if (Object.hasOwn(words, word) || partState(word) === 'failed')
        renderSense()
      else {
        // The dictionary no longer has this word.
        writeRecent(recentWords.filter((x) => x !== word))
        filter({ index })
      }
    })
  if (failed) action(entry, 'Thử lại', load)
  else load()
}
// Recall cards reuse the entry presentation without changing dictionary history or selection.
function dictionaryHeading(parent, word, data, headClass = '') {
  const heading = add(parent, 'div', '', 'heading')
  const title = add(heading, 'h2', headClass ? '' : word)
  if (headClass) add(title, 'span', word, headClass)
  title.lang = 'en'
  if (data.ipa) add(title, 'span', '/' + data.ipa + '/', 'ipa')
  const level = levelOf(word)
  if (level) {
    const line = add(heading, 'p', '', 'level')
    add(line, 'span', '●●●'.slice(0, level) + '○○○'.slice(level)).setAttribute(
      'aria-hidden',
      'true',
    )
    line.append(
      ' ' + ['Khá thông dụng', 'Thông dụng', 'Rất thông dụng'][level - 1],
    )
    line.title = 'Theo tần suất trong phụ đề phim tiếng Anh'
  }
  return heading
}
function dictionaryMeaning(parent, sense, playExample) {
  const panel = add(parent, 'div', '', 'sense')
  showMeaning(add(panel, 'p', '', 'meaning'), sense.meaning)
  if (sense.part.includes(' · '))
    add(panel, 'p', sense.part.split(' · ').slice(1).join(' · '), 'muted')
  if (sense.definition)
    add(panel, 'p', sense.definition, 'definition').lang = 'en'
  if (sense.example) {
    const sample = add(panel, 'div', '', 'sample')
    add(sample, 'b', sense.example).lang = 'en'
    add(sample, 'p', sense.translation)
    playExample(sample, sense.example, 'Ví dụ', 'V')
  }
  return panel
}

function renderSense() {
  stopReading()
  entry.replaceChildren()
  scrollToTop()
  const word = activeWord()
  if (!word) {
    if (view === 'recent' && !recentWords.length) {
      add(entry, 'h2', clearedWords.length ? 'Đã xóa lịch sử' : 'Chưa tra từ nào')
      if (clearedWords.length)
        action(entry, 'Hoàn tác', () => {
          writeRecent([...recentWords, ...clearedWords])
          readVisits()
          clearedWords = []
          filter()
          entry.focus()
        }).id = 'undoClear'
      else add(entry, 'p', 'Những từ bạn mở xem sẽ hiện ở đây.')
      action(entry, 'Tra từ mới', () => byId('allWords').click())
    } else if (view === 'saved' && !favorites.length) {
      add(entry, 'h2', 'Chưa lưu từ nào')
      action(entry, 'Tra từ mới', () => byId('allWords').click())
    } else {
      const state = view !== 'all' ? 'none' : partState(cleanWord(search.value))
      add(
        entry,
        'p',
        state === 'loading'
          ? 'Đang mở từ điển…'
          : state === 'failed'
            ? 'Không tải được từ điển. Hãy kiểm tra mạng rồi thử lại.'
            : 'Không có kết quả cho “' + search.value + '”.',
        'meaning',
      )
      if (state === 'loading') return
      const close =
        state === 'failed' || view !== 'all' ? [] : closeWords(search.value)
      if (close.length) {
        add(entry, 'p', 'Có phải bạn tìm:')
        const row = add(entry, 'p', '', 'suggestions')
        for (const word of close)
          action(row, word, () => lookup(word)).lang = 'en'
        byId('mode').lastChild.textContent = ' Mở gợi ý'
      } else if (view === 'all' && /[^\x00-\x7f’]/.test(search.value))
        add(entry, 'p', 'Từ điển này tra từ tiếng Anh. Hãy gõ từ tiếng Anh.')
      if (state === 'failed') action(entry, 'Thử lại', () => filter())
      if (view === 'saved')
        add(entry, 'p', 'Bạn có ' + favorites.length + ' từ đã lưu.')
      if (view === 'recent')
        add(entry, 'p', 'Bạn có ' + recentWords.length + ' từ tra gần đây.')
      action(
        entry,
        view !== 'all' ? 'Xóa bộ lọc' : 'Xóa ô tìm',
        () => {
          search.value = ''
          filter()
          focusQuery()
        },
        'chip clearFilter',
      )
    }
    return
  }
  if (!Object.hasOwn(words, word)) return openRecent(word)
  if (visits[visitAt]?.word === word) visits[visitAt].senseIndex = senseIndex
  rememberLater(word)
  const data = words[word]
  const heading = dictionaryHeading(entry, word, data)
  const controls = add(heading, 'div', '', 'tools')
  listen(controls, word, 'Nghe', 'L')
  const save = saveControl(controls, word)
  if (openWordBank && !byId('extra').open)
    action(controls, 'Kho từ của tôi', openWordBank).id = 'openWordBank'
  save.id = 'saveWord'
  save.title = modifier + ' Enter'
  keyLabel(save, 'S')
  const typed = cleanWord(search.value)
  if (typed !== word && baseWord(typed) === word)
    add(entry, 'p', typed + ' → ' + word, 'muted').lang = 'en'
  const tabs = add(entry, 'div', '', 'switcher')
  const partName = (item) => item.part.split(' · ')[0]
  data.senses.forEach((item, i) => {
    const part = partName(item)
    // Tabs with the same part of speech also name their meaning.
    const twin = data.senses.some((x) => x !== item && partName(x) === part)
    const hint = twin
      ? ': ' + item.meaning.replace(/^\([^)]*\) /, '').split(/[,;(]/)[0].trim()
      : ''
    const tab = action(tabs, '', () => changeSense(i - senseIndex))
    // Hidden on computers, where numbers open related words instead.
    add(tab, 'span', i + 1 + ' · ', 'tabNumber')
    tab.append(part + hint)
    tab.setAttribute('aria-pressed', String(i === senseIndex))
  })
  const sense = data.senses[senseIndex]
  const panel = dictionaryMeaning(entry, sense, listen)
  if (sense.more?.length) moreMeanings(panel, sense.more)
  for (const [key, label] of [
    ['synonyms', 'Đồng nghĩa'],
    ['antonyms', 'Trái nghĩa'],
  ]) {
    if (!sense[key].length) continue
    const row = add(panel, 'div', '', 'relations')
    add(row, 'b', label)
    const terms = add(row, 'div')
    const style = key === 'synonyms' ? 'related' : 'related opposite'
    for (const term of sense[key])
      (canOpen(term)
        ? action(terms, term, () => follow(term), style)
        : add(terms, 'span', term, 'plain')
      ).lang = 'en'
  }
  const family = wordFamilies[word]?.filter(([x]) => x !== word).slice(0, 6)
  if (family?.length) {
    const row = add(panel, 'div', '', 'relations family')
    add(row, 'b', 'Họ từ')
    const terms = add(row, 'div')
    for (const [member, part] of family) {
      const item = action(terms, member, () => follow(member), 'related')
      item.lang = 'en'
      add(item, 'small', wordParts[part].toLowerCase()).lang = 'vi'
    }
  } else queueMicrotask(() => loadFamily(word))
  entry.querySelectorAll('button.related').forEach((item, i) => {
    if (i < 9) keyLabel(item, String(i + 1))
  })
  if (fullEntries[word]) fullMeanings(panel, fullEntries[word])
  const credits = add(panel, 'div', '', 'credits muted')
  if (data.draft) add(credits, 'p', 'Mục từ do AI soạn.')
  if (data.wiki) creditWiki(credits, data.wiki)
  if (family?.length)
    creditLink(
      credits,
      'Họ từ: ',
      'MorphyNet',
      'https://github.com/kbatsuren/MorphyNet',
      ' · CC BY-SA 3.0',
    )
}
function creditLink(parent, before, name, href, after) {
  const credit = add(parent, 'p', before)
  const link = add(credit, 'a', name)
  link.href = href
  link.target = '_blank'
  link.rel = 'noopener'
  credit.append(after)
}
const creditWiki = (parent, title) =>
  creditLink(
    parent,
    'Nguồn: ',
    'Wiktionary tiếng Việt',
    'https://vi.wiktionary.org/wiki/' + encodeURIComponent(title),
    ' · CC BY-SA 4.0',
  )
// A related word is a button when the dictionary has it, or may have it in a part
// not loaded yet. Phrases can be missing, so they need an entry already.
const canOpen = (term) =>
  Object.hasOwn(words, term) ||
  (!term.includes(' ') && ['new', 'loading'].includes(partState(term)))
// Lesson entries are short; this adds what the full dictionary says about the word.
function fullMeanings(panel, full) {
  const total = full.senses.reduce((n, x) => n + 1 + x.more.length, 0)
  const button = action(panel, 'Xem ' + total + ' nghĩa trong từ điển', () => {
    const box = document.createElement('div')
    box.className = 'full'
    for (const sense of full.senses) {
      add(box, 'h3', sense.part)
      moreMeanings(box, [sense, ...sense.more], 1)
    }
    creditWiki(add(box, 'div', '', 'credits muted'), full.wiki)
    button.replaceWith(box)
    labelMore()
    entry.focus({ preventScroll: true })
  })
  button.id = 'fullMeanings'
  keyLabel(button, 'A')
}
// A lesson word opened from the list: its family and full entry are in a part not loaded yet. This runs
// after filter(), which loads the part itself while someone is typing.
async function loadFamily(word) {
  if (partState(word) !== 'new') return
  await loadPart(word)
  if (!book.open || activeWord() !== word || !(wordFamilies[word] || fullEntries[word]))
    return
  const focused = document.activeElement === entry
  renderSense()
  if (focused) entry.focus()
}
// Sets a leading label such as "(đếm được)" apart from the meaning itself.
function showMeaning(node, text) {
  const [, label, rest] = text.match(/^(\((?!thuộc)[^()]{1,40}\)) (.+)/i) ?? []
  node.textContent = rest ?? text
  if (!label) return
  const note = document.createElement('small')
  note.textContent = label + ' '
  node.prepend(note)
}
function moreMeanings(panel, more, start = 2) {
  const list = add(panel, 'ol', '', 'more')
  list.start = start
  const show = (from, to) => {
    for (const item of more.slice(from, to)) {
      const row = add(list, 'li', item.meaning)
      if (!item.example) continue
      const line = add(row, 'p', '', 'muted')
      add(line, 'span', item.example).lang = 'en'
      line.append(' · ' + item.translation)
    }
  }
  show(0, 4)
  if (more.length <= 4) return
  const button = action(
    panel,
    'Xem thêm ' + (more.length - 4) + ' nghĩa',
    () => {
      button.remove()
      show(4)
      labelMore()
      entry.focus({ preventScroll: true })
    },
    'chip moreButton',
  )
  labelMore()
}
// A opens the first list that has more to show, so only that button names the key.
function labelMore() {
  entry.querySelectorAll('.moreButton').forEach((button, i) => {
    button.querySelector('.keyLabel')?.remove()
    button.removeAttribute('aria-keyshortcuts')
    if (!i) keyLabel(button, 'A')
  })
}
const grammar = document.querySelector('#grammar')
const voice = document.querySelector('#voice')
const passage = document.querySelector('#passage')
const accent = document.querySelector('#accent')
const speed = document.querySelector('#speed')
let current = null
// Common words and their example sentences have a recording in an American voice.
const recordedWords = new Set(wordLevel.keys())
const recordedLines = new Set(lineClips.split(' ').filter(Boolean))
// FNV-1a, 32 bits. name() in scripts/line_voice.py must give the same result.
function lineName(text) {
  let value = 0x811c9dc5
  for (const letter of text.toLowerCase())
    value = Math.imul(value ^ letter.codePointAt(0), 0x01000193)
  return (value >>> 0).toString(16).padStart(8, '0')
}
function recordingOf(text) {
  const word = text.toLowerCase()
  if (recordedWords.has(word)) return 'audio/words/us-' + word + '.mp3'
  const line = lineName(text)
  return recordedLines.has(line) ? 'audio/lines/us-' + line + '.mp3' : ''
}

function stopReading() {
  if (!current) return
  const previous = current
  current = null
  if (previous.clip) previous.clip.pause()
  if (previous.speech) window.speechSynthesis.cancel()
  clearInterval(previous.timer)
  byId('playback').hidden = true
  previous.control.replaceChildren(...previous.label)
  previous.status.textContent = ''
}

// file names a recording of its own, such as a conversation with two voices.
function bindReader(control, text, rate, file) {
  const label = [...control.childNodes]
  const status = add(control.parentElement, 'span', '', 'muted')
  status.setAttribute('role', 'status')
  control.onclick = () => {
    const stopping = current?.control === control
    stopReading()
    status.textContent = ''
    if (stopping) return
    const value = text().trim()
    if (!value) {
      status.textContent = 'Nhập nội dung tiếng Anh để nghe.'
      passage.focus()
      return
    }
    const reading = { control, label, status }
    current = reading
    function finish(error) {
      if (current !== reading) return
      current = null
      control.replaceChildren(...label)
      status.textContent = error
        ? control.parentElement === quick
          ? 'Thiết bị chưa đọc được tiếng Anh.'
          : 'Không đọc được. Kiểm tra giọng tiếng Anh trên thiết bị.'
        : ''
    }
    function deviceVoice() {
      try {
        const speech = new SpeechSynthesisUtterance(value)
        speech.lang = accent.value
        speech.rate = Number(speed.value)
        speech.onend = () => finish(false)
        speech.onerror = () => finish(true)
        reading.speech = speech
        window.speechSynthesis.speak(speech)
      } catch {
        finish(true)
      }
    }
    control.textContent = '■ Dừng'
    const recording = file || (accent.value === 'en-US' && recordingOf(value))
    if (recording) {
      const clip = new Audio(recording)
      reading.clip = clip
      clip.playbackRate = rate ?? Number(speed.value)
      clip.onended = () => finish(false)
      // Without a network the device reads it. Both events can report one failure.
      const failed = () => {
        if (current !== reading || !reading.clip) return
        reading.clip = null
        deviceVoice()
      }
      clip.onerror = failed
      clip.play().catch(failed)
      return
    }
    if (writingDemo && Object.hasOwn(activities.recordings, value)) {
      const clip = new Audio(activities.recordings[value])
      reading.clip = clip
      clip.playbackRate = rate ?? Number(speed.value)
      clip.onended = () => finish(false)
      clip.onerror = () => finish(true)
      clip.play().catch(() => finish(true))
      return
    }
    if (!demoMode) return deviceVoice()
    status.textContent =
      control.parentElement === quick
        ? 'Demo · Không âm thanh'
        : ' Mô phỏng phát âm · Không có âm thanh'
    const duration = 2200 / Number(speed.value)
    const started = performance.now()
    const progress = byId('playback')
    if (control.id === 'play') {
      progress.value = 0
      progress.hidden = false
    }
    reading.timer = setInterval(() => {
      progress.value = Math.min(1, (performance.now() - started) / duration)
      if (progress.value >= 1) {
        clearInterval(reading.timer)
        progress.hidden = true
        finish(false)
      }
    }, 80)
  }
}

function listen(parent, text, label, key) {
  const control = action(parent, '▶ ' + label, null, 'chip listen')
  if (book.contains(control)) {
    control.innerHTML =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/></svg>'
    control.append(label)
  }
  if (key) keyLabel(control, key)
  bindReader(control, () => text)
}

function switchView(reading, text) {
  stopReading()
  document.querySelector('#lesson').hidden = reading
  document.querySelector('#reader').hidden = !reading
  grammar.setAttribute('aria-pressed', String(!reading))
  voice.setAttribute('aria-pressed', String(reading))
  if (text) {
    if (!lessonVersions.has(text)) lessonVersions.set(text, text)
    lessonKey = text
    chooseText('lesson')
    voice.focus()
  }
}
let draft = ''
let lessonKey = passage.value
const lessonVersions = new Map([[lessonKey, lessonKey]])
const historyText = byId('historyText')
historyText.onchange = () => {
  lessonKey = historyText.value
  chooseText('lesson')
}
let source = 'draft'
function chooseText(name) {
  stopReading()
  source = name
  passage.value = name === 'draft' ? draft : lessonVersions.get(lessonKey)
  byId('historyLabel').hidden = name !== 'lesson' || lessonVersions.size < 2
  historyText.replaceChildren()
  for (const original of lessonVersions.keys()) {
    const option = add(historyText, 'option', original)
    option.value = original
  }
  historyText.value = lessonKey
  byId('draftText').setAttribute('aria-pressed', String(name === 'draft'))
  byId('lessonText').setAttribute('aria-pressed', String(name === 'lesson'))
}
byId('draftText').onclick = () => {
  chooseText('draft')
  passage.focus()
}
byId('lessonText').onclick = () => chooseText('lesson')
chooseText('draft')
grammar.onclick = () => switchView(false)
voice.onclick = () => switchView(true)
bindReader(document.querySelector('#play'), () => passage.value)
passage.oninput = () => {
  stopReading()
  if (source === 'draft') draft = passage.value
  else lessonVersions.set(lessonKey, passage.value)
}
accent.onchange = speed.onchange = stopReading
addEventListener('pagehide', stopReading)
const question = document.querySelector('#question')
listen(question.parentElement, question.textContent, 'Nghe câu hỏi')
clickable(question)
for (const line of document.querySelectorAll('details .en')) {
  const row = document.createElement('div')
  line.after(row)
  listen(row, line.textContent, 'Nghe mẫu')
  clickable(line)
}
document.querySelector('#preview').onclick = () => {
  if (!field.value.trim()) return field.focus()
  switchView(true, field.value)
}

// Return to the course page and position that opened this page.
const homeLink = document.querySelector('.home-link')
const cameFrom = /^\?from=([0-4])&offset=(\d+)$/.exec(location.search)
if (homeLink && cameFrom)
  homeLink.href =
    'index.html?studyReturn=' + cameFrom[1] + '&offset=' + cameFrom[2]
// Keep learner text in this tab, never in links or the course progress store.
function initStudySession() {
  const key = 'daylish.study.v1.' + profile
  const note = byId('sessionNote')
  function warn() {
    note.hidden = false
    note.textContent =
      'Không thể lưu phiên học. Hãy sao chép phần đang viết trước khi rời trang.'
  }
  function saveSession() {
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({
          exercise,
          sentence: field.value,
          selection: [field.selectionStart, field.selectionEnd],
          feedback: result.querySelector('.recap')
            ? 'summary'
            : result.childElementCount
              ? 'checked'
              : 'editing',
          draft,
          versions: [...lessonVersions],
          lessonKey,
          source,
          reading: byId('lesson').hidden,
          accent: accent.value,
          speed: speed.value,
          position: scrollY,
        }),
      )
      return true
    } catch {
      warn()
      return false
    }
  }
  try {
    const state = JSON.parse(sessionStorage.getItem(key))
    if (
      state &&
      Number.isInteger(state.exercise) &&
      exercises[state.exercise] &&
      typeof state.sentence === 'string'
    ) {
      startExercise(state.exercise)
      field.value = state.sentence
      if (state.feedback === 'summary') showSummary(false)
      else if (state.feedback === 'checked') checkAnswer(false)
      else result.replaceChildren()
      field.setSelectionRange(...state.selection)
      draft = state.draft
      lessonVersions.clear()
      for (const [original, edited] of state.versions)
        lessonVersions.set(original, edited)
      lessonKey = state.lessonKey
      chooseText(state.source)
      accent.value = state.accent
      speed.value = state.speed
      switchView(state.reading)
      requestAnimationFrame(() => scrollTo(0, state.position))
    }
  } catch {
    warn()
  }
  addEventListener('pagehide', saveSession)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveSession()
  })
  homeLink.addEventListener('click', (e) => {
    if (
      !saveSession() &&
      !confirm('Chưa lưu được nội dung đang học. Vẫn về trang chính?')
    )
      e.preventDefault()
  })
  function checkProfile() {
    if (currentProfile() !== profile) location.reload()
  }
  addEventListener('pageshow', checkProfile)
  addEventListener('storage', (e) => {
    if (!e.key || e.key === 'daylish-account') checkProfile()
  })
}
if (!writingDemo) startExercise(0)
if (!demoMode && !writingDemo) initStudySession()
function openDictionaryView() {
  if (location.hash !== '#saved' && location.hash !== '#dictionary') return
  lookup()
  if (location.hash === '#saved') saved.click()
}
addEventListener('hashchange', openDictionaryView)
openDictionaryView()
