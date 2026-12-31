const sessionKey = 'daylish.v8.draft.' + profile
const linesKey = 'daylish.v8.lines.' + profile
const extra = byId('extra')
let drafts = [],
  previous = '',
  nextId
const normalize = (value) =>
  value
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.!?]$/, '')
    .trim()
    .toLowerCase()
// Edits use the offsets of selectionStart, in the text exactly as typed.
// An empty "before" inserts a word in front of the text at "start".
const isMinor = ({ before, after }) => {
  const plain = (x) => x.toLowerCase().replace(/[.,!?]/g, '')
  return plain(before) === plain(after)
}
const byPosition = (a, b) => a.start - b.start || a.end - b.end
function minorEdits(text) {
  const edits = []
  const replace = (start, before, after, title) =>
    edits.push({
      start,
      end: start + before.length,
      before,
      after,
      title,
      reason: '',
    })
  const first = text.match(/^\s*([a-z]+)/)
  if (first)
    replace(
      first[0].length - first[1].length,
      first[1],
      first[1][0].toUpperCase() + first[1].slice(1),
      'Viết hoa',
    )
  for (const { index } of text.matchAll(/\bi\b/g))
    if (index !== edits[0]?.start) replace(index, 'i', 'I', 'Viết hoa')
  if (!/[.!?]\s*$/.test(text))
    replace(text.trimEnd().length, '', '.', 'Dấu câu')
  return edits
}
function applyEdits(text, edits) {
  let answer = text
  for (const edit of [...edits].sort(byPosition).reverse()) {
    const gap = !edit.before && /\w$/.test(edit.after) ? ' ' : ''
    answer =
      answer.slice(0, edit.start) + edit.after + gap + answer.slice(edit.end)
  }
  return answer.trim().replace(/\s+/g, ' ')
}
function sampleResponse(text, mistakes, topic) {
  const edits = [...mistakes, ...minorEdits(text)].sort(byPosition)
  return {
    kind: mistakes.length ? 'repair' : 'correct',
    topic,
    answer: applyEdits(text, edits),
    edits,
  }
}
// Only clearly wrong forms are matched. "Drove to work" stays outside the samples.
function wrongVerb(text, topic) {
  const { before, after } = topic
  const input = normalize(text)
  const forms = [before, before + 's', before + 'es', before + 'ing']
  const added = [before + 'ed', after + 'ed']
  const corrected = topic.wrong.replace(before, after)
  for (const answer of [corrected, topic.en])
    for (const attempt of [...forms, ...added])
      if (input === normalize(answer.replace(after, attempt))) {
        const start = text.search(new RegExp('\\b' + attempt + '\\b', 'i'))
        const end = start + attempt.length
        return {
          start,
          end,
          before: text.slice(start, end),
          after,
          title: 'Thì quá khứ',
          reason: topic.why,
          hint: added.includes(attempt)
            ? 'Bạn đã thêm -ed vào “' +
              attempt +
              '”. Đây là động từ bất quy tắc nên có dạng quá khứ riêng.'
            : 'Yesterday cho biết chuyện đã xảy ra, nhưng “' +
              attempt +
              '” chưa ở dạng quá khứ.',
        }
      }
}
// One longer sentence with several mistakes. Any part may already be fixed.
const longSample = {
  topic: 'Câu nhiều lỗi',
  vi: 'Hôm qua mình đi công viên và ăn một cây kem.',
  en: 'Yesterday I went to the park and ate an ice cream.',
  wrong: 'yesterday i go to park and eat a ice cream',
  // Each group captures only the wrong form, so its position is the mistake.
  pattern:
    /^\s*(?:yesterday,?\s+)?i\s+(?:went|(go|goes|goed|going|wented))\s+to\s+(?:the\s+|())park\s+and\s+(?:ate|(eat|eats|eated|ated|eating))\s+(?:an|(a))\s+ice\s+cream(?:\s+yesterday)?\s*[.!?]?\s*$/di,
  fixes: [
    [
      'went',
      'Thì quá khứ',
      'Chuyện đã xảy ra hôm qua. Dạng quá khứ của go là went.',
    ],
    [
      'the',
      'Mạo từ',
      'Park đếm được nên cần mạo từ. Go to the park là cách nói quen thuộc.',
    ],
    [
      'ate',
      'Thì quá khứ',
      'Việc ăn kem cũng xảy ra hôm qua. Dạng quá khứ của eat là ate.',
    ],
    ['an', 'Mạo từ', 'Ice bắt đầu bằng nguyên âm nên dùng an.'],
  ],
}
function matchLongSample(text) {
  const match = text.match(longSample.pattern)
  if (!match || text.match(/yesterday/gi)?.length !== 1) return
  const mistakes = longSample.fixes.flatMap(([after, title, reason], i) => {
    const position = match.indices[i + 1]
    if (!position) return []
    const [start, end] = position
    return { start, end, before: text.slice(start, end), after, title, reason }
  })
  return sampleResponse(text, mistakes)
}
function matchExample(value, mode) {
  const input = normalize(value)
  if (!input) return { kind: 'empty' }
  for (const topic of [...topics, longSample])
    if (input === normalize(topic.vi))
      return {
        kind: mode === 'suggest' ? 'suggest' : 'vietnamese',
        topic,
        answer: topic.en,
      }
  for (const topic of topics) {
    const corrected = topic.wrong.replace(topic.before, topic.after)
    if ([topic.en, corrected].some((x) => normalize(x) === input))
      return sampleResponse(value, [], topic)
    const mistake = wrongVerb(value, topic)
    if (mistake) return sampleResponse(value, [mistake], topic)
  }
  return matchLongSample(value) ?? { kind: 'unknown' }
}
function notifyUser(message) {
  // While writing, report next to the buttons instead of above the fold.
  const shown = byId(byId('lesson').hidden ? 'sessionNote' : 'writeNote')
  for (const note of [byId('sessionNote'), byId('writeNote')]) {
    note.textContent = note === shown ? message : ''
    note.hidden = !note.textContent
  }
}
function snapshot() {
  return {
    text: field.value,
    start: field.selectionStart,
    end: field.selectionEnd,
    previous,
    nextId,
  }
}
function persist() {
  try {
    sessionStorage.setItem(
      sessionKey,
      JSON.stringify({
        ...snapshot(),
        drafts,
        reading: {
          draft,
          versions: [...lessonVersions],
          lessonKey,
          source,
          accent: accent.value,
          speed: speed.value,
        },
      }),
    )
  } catch {
    notifyUser('Không lưu được bản nháp. Hãy sao chép câu trước khi rời trang.')
  }
}
function restoreCursor(state) {
  field.focus({ preventScroll: true })
  field.setSelectionRange(state.start, state.end)
}
let revision = 0
// live.js sets these for the check that starts by itself and the sentence frames.
let clearLive = null
let refreshFrames = null
// Edits still open in the text, and that text, so they can follow the typing.
let openEdits = [],
  checkedText = '',
  revealed = false
function clearFeedback() {
  revision++
  clearLive?.()
  refreshFrames?.()
  openEdits = []
  stopReading()
  result.replaceChildren()
  byId('starter').hidden = false
}
const sameDraft = (a, b) => a.text === b.text && a.previous === b.previous
// Undo rotates through replaced drafts, so text typed after a replacement is kept too.
function setDraft(text, prior = previous, follow = nextId) {
  const replaced = snapshot()
  if (!sameDraft(replaced, { text, previous: prior }))
    drafts = [...drafts.filter((x) => !sameDraft(x, replaced)), replaced].slice(
      -20,
    )
  showDraft(text, prior, follow)
}
function showDraft(text, prior, follow) {
  byId('undoLine').hidden = !drafts.length
  field.value = text
  previous = prior
  nextId = follow
  renderPrevious()
  clearFeedback()
  field.focus()
  persist()
}
byId('undoLine').onclick = () => {
  const state = drafts.pop()
  const replaced = snapshot()
  drafts = drafts.filter((x) => !sameDraft(x, replaced))
  if (!sameDraft(replaced, state)) drafts.unshift(replaced)
  showDraft(state.text, state.previous, state.nextId)
  restoreCursor(state)
  persist()
}
function renderPrevious() {
  const box = byId('previous')
  box.replaceChildren()
  if (previous) {
    add(box, 'p', 'Câu trước · ' + previous)
    const first = topics.find((t) => t.follow === nextId)
    if (first) add(box, 'b', first.next)
  }
}
function savedSentences() {
  const entries = JSON.parse(localStorage.getItem(linesKey) || '[]')
  if (!Array.isArray(entries) || entries.some((x) => typeof x !== 'string'))
    throw Error('Invalid saved text')
  return entries
}
function saveSentence(text) {
  text = text.trim()
  if (!text) {
    field.focus()
    return notifyUser('Viết một câu trước khi lưu.')
  }
  try {
    const lines = savedSentences()
    if (lines.some((x) => normalize(x) === normalize(text)))
      return notifyUser('Câu này đã có trong Câu đã lưu.')
    localStorage.setItem(linesKey, JSON.stringify([text, ...lines]))
    notifyUser('Đã lưu “' + text + '” vào Câu đã lưu.')
  } catch {
    notifyUser('Không lưu được câu. Nội dung vẫn còn trong ô viết.')
  }
}
byId('storeLine').onclick = () => saveSentence(field.value)
function examples(parent, topic) {
  const row = add(parent, 'div', '', 'choices')
  action(row, 'Thử tiếng Việt', () => setDraft(topic.vi))
  action(row, 'Thử sửa lỗi', () => setDraft(topic.wrong))
}
function panel() {
  clearFeedback()
  byId('starter').hidden = true
  return add(result, 'section', '', 'good')
}
for (const topic of [...topics, longSample]) {
  action(byId('topics'), topic.topic, () => {
    const box = panel()
    add(box, 'h3', topic.topic)
    add(box, 'p', topic.vi)
    add(box, 'p', topic.wrong).lang = 'en'
    examples(result, topic)
    result.focus()
  })
}
function editPlace({ start, before }) {
  if (before) return '“' + before + '”'
  const next = field.value.slice(start).match(/^\s*([\p{L}\p{N}'’-]+)/u)
  return next ? 'trước “' + next[1] + '”' : 'ở cuối câu'
}
function editChange({ before, after }) {
  if (!before) return 'thêm “' + after + '”'
  return after ? before + ' → ' + after : 'bỏ “' + before + '”'
}
const selectEdit = ({ start, end }) => selectError(start, end - start)
function listEdits(parent) {
  parent.replaceChildren()
  if (openEdits.length === 1 && openEdits[0].hint && !revealed)
    return add(parent, 'p', openEdits[0].hint, 'hint')
  const list = add(parent, 'ol')
  for (const edit of openEdits) {
    const item = add(list, 'li')
    const label = edit.title + ' · ' + editPlace(edit)
    action(item, label, () => selectEdit(edit)).title = 'Tới chỗ này trong câu'
    if (revealed) {
      add(item, 'b', editChange(edit))
      add(item, 'p', edit.reason)
    }
  }
}
function minorNote(edits) {
  const parts = edits.map(({ before, after }) => {
    if (!after) return 'bỏ “' + before + '”'
    if (!before && after === '.') return 'thêm dấu chấm cuối câu'
    return (before ? 'viết “' : 'thêm dấu “') + after + '”'
  })
  return 'Chi tiết nhỏ: ' + parts.join(', ') + '.'
}
function markedLine(parent, edits) {
  const text = field.value
  const line = add(parent, 'p', '', 'answer')
  line.lang = 'en'
  let at = 0
  for (const { start, end } of edits) {
    line.append(text.slice(at, start))
    if (start < end) add(line, 'mark', text.slice(start, end))
    else {
      add(line, 'mark', '', 'gap')
      line.append(' ')
    }
    at = end
  }
  line.append(text.slice(at))
}
function currentQuestion() {
  const asked = previous && topics.find((t) => t.follow === nextId)
  return asked ? asked.next : byId('question').textContent
}
// Letter keys work while no text field is being edited, see below.
function shortcut(control, letter) {
  control.dataset.key = letter
  control.setAttribute('aria-keyshortcuts', letter + ' Alt+' + letter)
  add(control, 'kbd', altName + ' ' + letter)
}
function present(response) {
  const { kind, topic, answer } = response
  const box = panel()
  const edits = ['repair', 'correct', 'time'].includes(kind)
    ? (response.edits ?? [])
    : []
  const minor = edits.filter(isMinor)
  openEdits = edits.filter((x) => !isMinor(x)).map((x) => ({ ...x }))
  checkedText = field.value
  revealed = false
  // Capital letters and final punctuation alone do not hold the learner back.
  const correct = ['correct', 'repair'].includes(kind) && !openEdits.length
  const samples = tutor === matchExample
  const messages = {
    empty: samples
      ? 'Hãy viết một câu hoặc chọn ví dụ bên dưới.'
      : 'Hãy viết một câu tiếng Anh trước.',
    unknown:
      'Câu này nằm ngoài các câu mẫu. Bản thử chưa thể đánh giá câu của bạn.',
    vietnamese: topic
      ? 'Đây là câu tiếng Việt. Bạn muốn xem cách nói bằng tiếng Anh?'
      : 'Gia sư chỉ xem được câu tiếng Anh. Hãy thử viết ý này bằng tiếng Anh.',
  }
  const headings = {
    suggest: 'Một cách diễn đạt',
    time: 'Xem lại mốc thời gian',
    unrelated: 'Câu này chưa trả lời câu hỏi',
    unsure: 'Gia sư chưa chắc về câu này',
  }
  function showAnswer(before = null) {
    const part = document.createElement('div')
    box.insertBefore(part, before)
    const line = add(part, 'p', answer, 'answer')
    line.lang = 'en'
    clickable(line)
    const row = add(part, 'div', '', 'heard')
    listen(row, answer, 'Nghe câu')
    add(row, 'small', altName + ' L · Nghe     ← → · Chọn từ để tra', 'keyHint')
  }
  const accept = () => {
    setDraft(answer)
    evaluateDraft('accepted')
  }
  if (kind === 'unknown' && offerTutor) offerTutor(box)
  else if (messages[kind]) {
    add(box, 'p', messages[kind])
    if (kind !== 'vietnamese' && samples)
      examples(box, topics.find((t) => t.id === nextId) || topics[0])
    else if (kind === 'vietnamese' && topic)
      action(box, 'Gợi ý cách nói', () => evaluateDraft('suggest'))
  } else if (correct) {
    add(
      box,
      'h3',
      topic ? '✓ Bạn dùng đúng thì quá khứ' : '✓ Gia sư chưa phát hiện lỗi',
    )
    showAnswer()
    if (minor.length) add(box, 'p', minorNote(minor), 'minor')
    const row = add(result, 'div', '', 'choices')
    shortcut(
      action(row, topic ? 'Lưu câu đúng' : 'Lưu câu', () => saveSentence(answer)),
      'S',
    )
    if (!continueSession?.(kind)) {
      add(result, 'p', topic?.next ?? 'Bạn muốn kể thêm điều gì?')
      action(
        result,
        'Viết tiếp',
        () => setDraft('', answer, topic?.follow),
        'primary',
      )
      action(result, 'Dừng tại đây', () => {
        clearFeedback()
        notifyUser('Đã dừng. Câu của bạn vẫn ở trong ô viết.')
        field.focus()
      })
    }
  } else if (kind === 'suggest') {
    add(box, 'h3', headings.suggest)
    showAnswer()
    action(result, 'Dùng câu này', accept, 'primary')
    const row = add(result, 'div', '', 'choices')
    shortcut(
      action(row, 'Lưu gợi ý', () => saveSentence(answer)),
      'S',
    )
  } else {
    const count = openEdits.length
    // Red is for a mistake that was found, yellow for something to look at again.
    box.className = kind === 'repair' ? 'miss' : 'unsure'
    add(
      box,
      'h3',
      headings[kind] ??
        (count > 1 ? 'Có ' + count + ' chỗ cần sửa' : 'Có một chỗ cần sửa'),
    )
    if (kind === 'unsure')
      add(box, 'p', 'Bạn có thể viết ngắn hơn rồi kiểm tra lại.')
    if (kind === 'time' || kind === 'unrelated') {
      add(box, 'p', 'Câu hỏi là:')
      add(box, 'p', currentQuestion(), 'asked')
    }
    if (kind === 'time' && count) add(box, 'p', 'Trong câu còn có chỗ nên xem:')
    if (count) {
      markedLine(box, openEdits)
      const list = add(box, 'div', '', 'edits')
      listEdits(list)
      if (count > 1)
        add(box, 'small', altName + ' 1–' + count + ' · Tới chỗ cần sửa', 'keyHint')
      if (minor.length) add(box, 'p', minorNote(minor), 'minor')
      if (kind === 'repair')
        action(result, 'Tự sửa', () => selectEdit(openEdits[0]), 'primary')
      const row = add(result, 'div', '', 'choices')
      // A source may keep the wrong time in its answer, so do not offer it as one.
      const label = kind === 'time' ? 'Xem cách sửa' : 'Xem đáp án'
      const reveal = action(row, label, () => {
        revealed = true
        reveal.remove()
        listEdits(list)
        if (kind === 'time') return list.querySelector('button').focus()
        // Next to the marked sentence, so both can be compared.
        showAnswer(list)
        const use = action(row, 'Dùng câu này', accept)
        use.focus({ preventScroll: true })
        shortcut(
          action(row, 'Lưu bản sửa', () => saveSentence(answer)),
          'S',
        )
        result.scrollIntoView({ block: 'nearest' })
        // Wider fonts can make the feedback taller than the window.
        use.scrollIntoView({ block: 'nearest' })
      })
      shortcut(reveal, 'A')
    }
    continueSession?.(kind)
  }
  if (!result.querySelector('.primary'))
    action(result, 'Về ô viết', () => field.focus(), 'retry')
  const next =
    correct || kind === 'repair' ? result.querySelector('.primary') : result
  next.focus({ preventScroll: true })
  result.scrollIntoView({ block: 'nearest' })
}
// Move the open edits along with the typing and drop the ones being changed.
function followTyping() {
  const before = checkedText,
    after = field.value
  let start = 0,
    end = before.length
  while (start < end && before[start] === after[start]) start++
  const shift = after.length - before.length
  while (
    end > start &&
    end + shift > start &&
    before[end - 1] === after[end - 1 + shift]
  )
    end--
  checkedText = after
  openEdits = openEdits.filter((x) => x.end < start || x.start > end)
  for (const edit of openEdits)
    if (edit.start > end) {
      edit.start += shift
      edit.end += shift
    }
}
const responseKinds =
  'empty unknown vietnamese suggest repair correct time unrelated unsure'.split(
    ' ',
  )
function validateEdits(edits, text) {
  if (!Array.isArray(edits)) throw Error('Missing edits')
  let last = 0
  for (const { start, end, before, after, title, reason } of edits) {
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < last ||
      end < start ||
      end > text.length ||
      text.slice(start, end) !== before ||
      typeof after !== 'string' ||
      after === before ||
      typeof title !== 'string' ||
      !title ||
      typeof reason !== 'string'
    )
      throw Error('Invalid edit')
    last = end
  }
}
// Local examples answer until nano.js loads a model. A test can supply a delayed provider.
let tutor = matchExample
// tutor.js sets this to offer the model when the samples cannot judge a sentence.
let offerTutor = null
// three.js sets these to lead the learner through its questions.
let continueSession = null
let pauseSession = null
let reviewThree = null
// mistakes.js sets these to keep and show the learner's mistake book.
let noteMistakes = null
let mistakeBook = null
// report.js sets these to let the learner copy a note about a wrong check.
let offerReport = null
let reportNano = null
// course.js sets this to show the TOEIC course.
let courseStage = null
let writingCheck, writingResult, refreshWriting
async function evaluateDraft(mode, provider = tutor) {
  clearLive?.()
  if (writingCheck?.(mode)) return
  const text = field.value
  const id = ++revision
  const outdated = () => id !== revision || text !== field.value
  try {
    const pending = provider(text, mode)
    if (pending?.then) {
      result.replaceChildren()
      byId('starter').hidden = true
      add(result, 'p', 'Đang xem câu của bạn…', 'waiting')
      result.scrollIntoView({ block: 'nearest' })
    }
    const response = await pending
    if (outdated()) return
    const { kind, answer, topic, edits } = response
    if (!responseKinds.includes(kind)) throw Error('Unknown response')
    if (
      ['suggest', 'repair', 'correct'].includes(kind) &&
      (typeof answer !== 'string' || !answer.trim() || answer.length > 500)
    )
      throw Error('Missing answer')
    if (kind === 'repair' || edits) validateEdits(edits, text)
    if (kind === 'repair' && !edits.length) throw Error('Missing edits')
    if (kind === 'correct' && topic?.id && mode === 'check')
      complete('write.' + topic.id)
    present(response)
    writingResult?.(response, mode)
    if (mode === 'check') {
      noteMistakes?.(kind, openEdits)
      offerReport?.(response)
    }
  } catch {
    if (outdated()) return
    const box = panel()
    add(box, 'p', 'Chưa nhận được phản hồi hợp lệ. Câu của bạn vẫn được giữ.')
    action(result, 'Thử lại', () => evaluateDraft(mode, provider), 'retry')
  }
}
byId('suggest').onclick = () => evaluateDraft('suggest')
field.form.onsubmit = (e) => {
  e.preventDefault()
  evaluateDraft('check')
}
field.onkeydown = (e) => {
  if (
    e.isComposing ||
    e.key !== 'Enter' ||
    e.shiftKey ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return
  e.preventDefault()
  if (!e.repeat) evaluateDraft('check')
}
field.oninput = () => {
  revision++
  stopReading()
  notifyUser('')
  if (result.childElementCount) {
    followTyping()
    result.replaceChildren()
    const left = openEdits.length
    add(
      result,
      'p',
      left
        ? 'Còn ' + left + ' chỗ. Sửa tiếp hoặc kiểm tra lại cả câu.'
        : 'Bạn đã sửa câu. Kiểm tra lại để cập nhật nhận xét.',
      'stale',
    )
    if (left) listEdits(add(result, 'div', '', 'edits'))
  }
  persist()
}
document.addEventListener('keydown', (e) => {
  if (
    e.repeat ||
    e.isComposing ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.shiftKey ||
    byId('lesson').hidden ||
    document.querySelector('dialog[open]') ||
    e.target.matches('textarea,input,select')
  )
    return
  const key = e.key.toUpperCase()
  const control = /^[1-9]$/.test(key)
    ? result.querySelectorAll('.edits li button')[Number(key) - 1]
    : key === 'L'
      ? result.querySelector('.listen')
      : ['A', 'S'].includes(key) &&
        result.querySelector('[data-key=' + key + ']')
  if (!control) return
  e.preventDefault()
  control.click()
})
// Shown only when it applies: workspace.css hides it while the feedback has the key.
add(byId('check'), 'kbd', 'Enter')
// The key name is dropped on touch screens, see workspace.css.
function closeLabel(control) {
  control.textContent = 'Đóng'
  add(control, 'span', ' · Esc', 'keyHint')
}
closeLabel(byId('closeBook'))
function savedLinesPanel(stage, deleted) {
  function update(lines, removed) {
    try {
      localStorage.setItem(linesKey, JSON.stringify(lines))
    } catch {
      add(stage, 'p', 'Không cập nhật được danh sách câu.')
      return
    }
    savedLinesPanel(stage, removed)
  }
  stage.replaceChildren()
  let entries
  try {
    entries = savedSentences()
  } catch {
    add(stage, 'p', 'Không đọc được danh sách câu.')
    return
  }
  function undoRow() {
    const row = add(stage, 'div', '', 'deleted')
    add(row, 'span', 'Đã xóa “' + deleted.text + '”').setAttribute(
      'role',
      'status',
    )
    action(row, 'Hoàn tác', () => {
      const lines = savedSentences()
      if (!lines.includes(deleted.text))
        lines.splice(deleted.index, 0, deleted.text)
      update(lines)
      stage
        .querySelectorAll('article')
        [deleted.index]?.querySelector('button')
        .focus()
    }).focus()
  }
  entries.forEach((text, index) => {
    if (deleted?.index === index) undoRow()
    const item = add(stage, 'article')
    add(item, 'p', text)
    const row = add(item, 'div', '', 'choices')
    action(row, 'Mở lại', () => {
      extra.onclose = null
      extra.close()
      startWriting()
      setDraft(text)
    })
    action(row, 'Xóa', () =>
      update(
        savedSentences().filter((x) => x !== text),
        { text, index },
      ),
    )
  })
  if (deleted && deleted.index >= entries.length) undoRow()
  if (!entries.length)
    add(stage, 'p', 'Chưa có câu nào. Chọn Lưu câu khi đang viết.')
}
// A held Enter that opened the dialog must not press its first control.
extra.addEventListener('keydown', (e) => {
  if (e.repeat && e.key === 'Enter') e.preventDefault()
  if (
    e.repeat ||
    e.isComposing ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.shiftKey ||
    !/^[1-9]$/.test(e.key)
  )
    return
  extra.querySelectorAll('.choice')[Number(e.key) - 1]?.click()
})
// A child view shares the activity dialog. All three back controls leave one level.
let activityParent = null
function backFromActivity() {
  if (activityParent) activityParent()
  else extra.close()
}
// Chrome does not always let a page stop the second Escape in the cancel event, and then the
// whole activity would close. The key itself can be stopped.
extra.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.isComposing || !activityParent) return
  event.preventDefault()
  if (!event.repeat) backFromActivity()
})
extra.addEventListener('cancel', event => {
  if (!activityParent) return
  event.preventDefault()
  backFromActivity()
})
function openExtra(id) {
  activityParent = null
  stopReading()
  const state = snapshot(),
    y = scrollY
  extra.onkeydown = null
  extra.replaceChildren()
  const heading = add(extra, 'div', '', 'line')
  const title = {
    listening: 'Luyện nghe',
    conversation: 'Giao tiếp',
    explore: 'Khám phá',
    review: 'Ôn tập',
    readAloud: 'Luyện đọc',
    savedLines: 'Câu đã lưu',
    three: 'Ba câu hôm nay',
    mistakes: 'Sổ lỗi của tôi',
    report: 'Nano chấm sai?',
    course: 'Lộ trình TOEIC',
  }[id]
  const back = action(heading, '← Quay lại', backFromActivity)
  add(back, 'kbd', 'Esc')
  add(heading, 'h2', title).id = 'extraTitle'
  if (id === 'savedLines') savedLinesPanel(add(extra, 'div'))
  else if (id === 'readAloud') readAloud(add(extra, 'div'))
  else if (id === 'three') reviewThree(add(extra, 'div'))
  else if (id === 'mistakes') mistakeBook(add(extra, 'div'))
  else if (id === 'course') courseStage(add(extra, 'div'))
  else if (id === 'report') reportNano(add(extra, 'div'))
  else exercisePanel(id)
  extra.onclose = () => {
    if (extra.open) return
    extra.onkeydown = null
    activityParent = null
    stopReading()
    if (home.hidden) restoreCursor(state)
    scrollTo(0, y)
  }
  extra.showModal()
  // It looks like a page, so the browser's Back button must leave it, not the site.
  // Closing keeps this one step for the next activity: history.back() would arrive late
  // and could close an activity that was opened right after.
  if (!history.state?.activity) history.pushState({ activity: true }, '')
  extra.querySelector('.playClip, .listen, .typeWord, .memoryRound label input, .primary, article button')?.focus()
}
addEventListener('popstate', () => {
  if (history.state?.activity) return
  if (book.open) book.close()
  else if (extra.open) backFromActivity()
  else return
  // Keep one browser Back step for the parent that is still visible.
  if (extra.open || book.open) history.pushState({ activity: true }, '')
})
for (const id of ['conversation', 'explore', 'savedLines'])
  byId(id).onclick = () => openExtra(id)
try {
  const state = JSON.parse(sessionStorage.getItem(sessionKey))
  if (typeof state?.text === 'string') {
    field.value = state.text
    previous = state.previous
    nextId = state.nextId
    // Drafts saved before undo history existed have no list.
    drafts = (Array.isArray(state.drafts) ? state.drafts : []).filter(
      (x) => typeof x?.text === 'string',
    )
    byId('undoLine').hidden = !drafts.length
    renderPrevious()
    restoreCursor(state)
    // Tabs opened before the reading text was kept have none.
    if (state.reading) {
      const { reading } = state
      draft = reading.draft
      lessonVersions.clear()
      for (const [original, edited] of reading.versions)
        lessonVersions.set(original, edited)
      lessonKey = reading.lessonKey
      accent.value = reading.accent
      speed.value = reading.speed
      chooseText(reading.source)
    }
  }
} catch {
  byId('sessionNote').hidden = false
  byId('sessionNote').textContent = 'Không đọc được bản nháp trong phiên.'
}

addEventListener('pagehide', persist)
function verifyProfile() {
  if (profile !== currentProfile()) location.reload()
}
addEventListener('storage', verifyProfile)
addEventListener('pageshow', verifyProfile)
