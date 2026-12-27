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
function matchExample(value, mode) {
  const input = normalize(value)
  if (!input) return { kind: 'empty' }
  for (const topic of topics) {
    const corrected = topic.wrong.replace(topic.before, topic.after)
    if (input === normalize(topic.vi))
      return {
        kind: mode === 'suggest' ? 'suggest' : 'vietnamese',
        topic,
        answer: topic.en,
      }
    if ([topic.en, corrected].some((x) => normalize(x) === input))
      return { kind: 'correct', topic, answer: value.trim() }
    if (input === normalize(topic.wrong))
      return { kind: 'repair', topic, answer: corrected }
  }
  return { kind: 'unknown' }
}
function notifyUser(message) {
  const note = byId('sessionNote')
  note.hidden = !message
  note.textContent = message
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
      JSON.stringify({ ...snapshot(), drafts }),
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
function clearFeedback() {
  revision++
  stopReading()
  result.replaceChildren()
  byId('starter').hidden = false
}
const sameDraft = (a, b) => a.text === b.text && a.previous === b.previous
// Undo rotates through replaced drafts, so text typed after a replacement is kept too.
function setDraft(text, prior = previous, follow = nextId) {
  const replaced = snapshot()
  if (!sameDraft(replaced, { text, previous: prior }))
    drafts = [
      ...drafts.filter((x) => !sameDraft(x, replaced)),
      replaced,
    ].slice(-20)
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
for (const topic of topics) {
  action(byId('topics'), topic.topic, () => {
    const box = panel()
    add(box, 'h3', topic.topic)
    add(box, 'p', topic.vi)
    add(box, 'p', topic.wrong).lang = 'en'
    examples(result, topic)
    result.focus()
  })
}
function present(response) {
  const { kind, topic, answer } = response
  const box = panel()
  const messages = {
    empty: 'Hãy viết một câu hoặc chọn ví dụ bên dưới.',
    unknown:
      'Câu này nằm ngoài 3 tình huống mẫu. Bản thử chưa thể đánh giá câu của bạn.',
    vietnamese: 'Đây là câu tiếng Việt. Bạn muốn xem cách nói bằng tiếng Anh?',
  }
  if (messages[kind]) {
    add(box, 'p', messages[kind])
    if (kind === 'vietnamese')
      action(box, 'Gợi ý cách nói', () => evaluateDraft('suggest'))
    else examples(box, topics.find((t) => t.id === nextId) || topics[0])
  } else {
    add(
      box,
      'h3',
      {
        correct: '✓ Bạn dùng đúng thì quá khứ',
        suggest: 'Một cách diễn đạt',
        repair: 'Thử đổi động từ',
      }[kind],
    )
    if (kind === 'repair') {
      add(box, 'b', topic.before + ' → ' + topic.after)
      add(box, 'p', topic.why)
    }
    const line = add(box, 'p', answer, 'answer')
    line.lang = 'en'
    clickable(line)
    listen(box, answer, 'Nghe câu')
    const row = add(result, 'div', '', 'choices')
    if (kind === 'repair') {
      action(
        row,
        'Tự sửa',
        () => {
          const start = field.value.search(
            new RegExp('\\b' + topic.before + '\\b', 'i'),
          )
          if (start >= 0) selectError(start, topic.before.length)
        },
        'primary',
      )
    }
    if (kind !== 'correct')
      action(
        row,
        'Dùng câu này',
        () => {
          setDraft(answer)
          evaluateDraft('accepted')
        },
        kind === 'suggest' ? 'primary' : 'chip',
      )
    action(
      row,
      kind === 'repair'
        ? 'Lưu bản sửa'
        : kind === 'suggest'
          ? 'Lưu gợi ý'
          : 'Lưu câu đúng',
      () => saveSentence(answer),
    )
    if (kind === 'correct') {
      add(result, 'p', topic.next)
      action(
        result,
        'Viết tiếp',
        () => setDraft('', answer, topic.follow),
        'primary',
      )
      action(result, 'Dừng tại đây', () => {
        clearFeedback()
        notifyUser('Đã dừng. Câu của bạn vẫn ở trong ô viết.')
        field.focus()
      })
    }
  }
  if (!result.querySelector('.primary'))
    action(result, 'Về ô viết', () => field.focus(), 'retry')
  result.focus()
}
// The offline page always uses local examples. A test can supply a delayed provider.
async function evaluateDraft(mode, provider = matchExample) {
  const text = field.value
  const id = ++revision
  const outdated = () => id !== revision || text !== field.value
  try {
    const pending = provider(text, mode)
    if (pending?.then) {
      result.replaceChildren()
      byId('starter').hidden = true
      add(result, 'p', 'Đang xem câu của bạn…')
    }
    const response = await pending
    if (outdated()) return
    const { kind, answer, topic } = response
    if (
      ![
        'empty',
        'unknown',
        'vietnamese',
        'suggest',
        'repair',
        'correct',
      ].includes(kind)
    )
      throw Error('Unknown response')
    if (
      ['suggest', 'repair', 'correct'].includes(kind) &&
      (typeof answer !== 'string' || !answer.trim() || answer.length > 500)
    )
      throw Error('Missing answer')
    if (
      kind === 'repair' &&
      (!/^[a-z]+$/i.test(topic.before) ||
        typeof topic.after !== 'string' ||
        typeof topic.why !== 'string')
    )
      throw Error('Invalid edit')
    if (kind === 'correct' && typeof topic.next !== 'string')
      throw Error('Missing follow-up')
    if (kind === 'correct' && topic.id && mode === 'check')
      complete('write.' + topic.id)
    present(response)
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
    result.replaceChildren()
    add(
      result,
      'p',
      'Bạn đã sửa câu. Kiểm tra lại để cập nhật nhận xét.',
      'stale',
    )
  }
  persist()
}
add(byId('check'), 'kbd', modifier + ' Enter')
function openExtra(id) {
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
    savedLines: 'Câu đã lưu',
  }[id]
  add(heading, 'h2', title).id = 'extraTitle'
  action(heading, 'Đóng · Esc', () => extra.close())
  if (id !== 'savedLines') exercisePanel(id)
  if (id === 'savedLines') {
    try {
      const entries = savedSentences()
      if (!entries.length)
        add(extra, 'p', 'Chưa có câu nào. Chọn Lưu câu khi đang viết.')
      for (const text of entries) {
        const item = add(extra, 'article')
        add(item, 'p', text)
        action(item, 'Mở lại', () => {
          extra.onclose = null
          extra.close()
          startWriting()
          setDraft(text)
        })
        action(item, 'Xóa', () => {
          try {
            localStorage.setItem(
              linesKey,
              JSON.stringify(savedSentences().filter((x) => x !== text)),
            )
            item.remove()
            if (!extra.querySelector('article'))
              add(extra, 'p', 'Chưa có câu nào.')
            extra.querySelector('button').focus()
          } catch {
            add(extra, 'p', 'Không xóa được câu.')
          }
        })
      }
    } catch {
      add(extra, 'p', 'Không đọc được danh sách câu.')
    }
  }
  extra.onclose = () => {
    if (extra.open) return
    extra.onkeydown = null
    stopReading()
    if (home.hidden) restoreCursor(state)
    scrollTo(0, y)
  }
  extra.showModal()
}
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
  }
} catch {
  notifyUser('Không đọc được bản nháp trong phiên.')
}

addEventListener('pagehide', persist)
function verifyProfile() {
  if (profile !== currentProfile()) location.reload()
}
addEventListener('storage', verifyProfile)
addEventListener('pageshow', verifyProfile)
