// Each row supplies the base, past, participle and -ing forms.
function writingExercises() {
  const groups = {
    'Ăn uống': [
      'eat ate eaten eating|ăn|an apple',
      'drink drank drunk drinking|uống|milk',
      'cook cooked cooked cooking|nấu|rice',
    ],
    'Ở nhà': [
      'clean cleaned cleaned cleaning|lau dọn|my room',
      'wash washed washed washing|rửa|the dishes',
      'fix fixed fixed fixing|sửa|my bike',
    ],
    'Học tập': [
      'study studied studied studying|học|English',
      'read read read reading|đọc|a book',
      'write wrote written writing|viết|a story',
    ],
    'Giải trí': [
      'play played played playing|chơi|tennis',
      'watch watched watched watching|xem|a movie',
      'draw drew drawn drawing|vẽ|a picture',
    ],
    'Mua sắm': [
      'buy bought bought buying|mua|some fruit',
      'order ordered ordered ordering|đặt mua|a shirt',
      'choose chose chosen choosing|chọn|a gift',
    ],
    'Công việc': [
      'send sent sent sending|gửi|an email',
      'prepare prepared prepared preparing|chuẩn bị|a report',
      'check checked checked checking|kiểm tra|my schedule',
    ],
  }
  const cards = []
  for (const [group, rows] of Object.entries(groups))
    for (const row of rows) {
      const [forms, vi, object] = row.split('|')
      const [v, past, part, ing] = forms.split(' ')
      let level = 0
      function card(name, prompt, en, verb, time, rule) {
        cards.push({
          level: level++,
          group,
          name,
          prompt,
          en: 'What ' + en + '?',
          cue: v + ' · ' + object,
          verb,
          object,
          time,
          rule,
          answer: 'I ' + verb + ' ' + object + ' ' + time + '.',
        })
      }
      card(
        'Hiện tại đơn',
        'Bạn thường ' + vi + ' gì?',
        'do you usually ' + v,
        v,
        'every week',
        'Sau I hoặc I usually, dùng động từ nguyên mẫu.',
      )
      card(
        'Hiện tại tiếp diễn',
        'Bạn đang ' + vi + ' gì?',
        'are you ' + ing,
        'am ' + ing,
        'right now',
        'Việc đang diễn ra dùng I am + động từ thêm -ing.',
      )
      card(
        'Quá khứ đơn',
        'Hôm qua bạn đã ' + vi + ' gì?',
        'did you ' + v + ' yesterday',
        past,
        'yesterday',
        'Kể việc đã kết thúc bằng động từ ở dạng quá khứ.',
      )
      card(
        'Tương lai đơn',
        'Ngày mai bạn sẽ ' + vi + ' gì?',
        'will you ' + v + ' tomorrow',
        'will ' + v,
        'tomorrow',
        'Sau will, dùng động từ nguyên mẫu.',
      )
      card(
        'Quá khứ tiếp diễn',
        'Giờ này hôm qua bạn đang ' + vi + ' gì?',
        'were you ' + ing + ' at this time yesterday',
        'was ' + ing,
        'at this time yesterday',
        'Việc đang diễn ra tại một thời điểm trong quá khứ dùng I was + động từ thêm -ing.',
      )
      card(
        'Hiện tại hoàn thành',
        'Tuần này bạn đã ' + vi + ' gì rồi?',
        'have you ' + part + ' this week',
        'have ' + part,
        'this week',
        'Với I, dùng have + quá khứ phân từ để kể việc đã làm trong tuần này.',
      )
    }
  return cards.sort((a, b) => a.level - b.level)
}

function writingMatch(card, text) {
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/[.!?]+$/, '')
      .replace(/\s+/g, ' ')
      .trim()
  const input = clean(text.trim()).replace(
    /^i['’](m|ve|ll) /,
    (_, key) => 'i ' + { m: 'am', ve: 'have', ll: 'will' }[key] + ' ',
  )
  const core = 'I ' + card.verb + ' ' + card.object
  return [
    ...(card.level === 0 ? [core.replace('I ', 'I usually ')] : []),
    core,
    card.answer,
    card.time + ' ' + core,
    card.time + ', ' + core,
  ].some((s) => clean(s) === input)
}

function installWriting() {
  const cards = [null, ...writingExercises()]
  const key = 'daylish.writing.1.' + profile
  let state = { current: 0, done: [], due: [], turn: 0 }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (
      saved &&
      Number.isInteger(saved.current) &&
      saved.current in cards &&
      Array.isArray(saved.done) &&
      Array.isArray(saved.due)
    )
      state = saved
  } catch {}
  const bar = document.createElement('div')
  bar.className = 'choices writeBar'
  byId('lesson').querySelector('.hero').after(bar)
  const select = add(bar, 'select')
  select.setAttribute('aria-label', 'Đổi chủ đề')
  const groups = ['Mở đầu', ...new Set(cards.slice(1).map((c) => c.group))]
  for (const group of groups)
    add(select, 'option', 'Đổi chủ đề · ' + group).value = group
  const tense = add(bar, 'select')
  tense.setAttribute('aria-label', 'Chọn thì')
  add(tense, 'option', 'Chọn thì').value = ''
  for (const name of new Set(cards.slice(1).map((c) => c.name)))
    add(tense, 'option', name)
  tense.onchange = () => {
    if (!tense.value) return move(0)
    const current = cards[state.current]
    move(
      cards.findIndex(
        (c) => c?.name === tense.value && (!current || current.cue === c.cue),
      ),
    )
  }
  for (const control of [select, tense]) control.style.flex = '1 1 200px'
  action(bar, 'Câu tiếp theo', advance, 'primary')
  bar.querySelector('button').style.flex = '1 1 150px'
  // The words to use belong next to the sentence, not among the controls.
  const cue = document.createElement('strong')
  cue.className = 'writeCue'
  field.closest('form').before(cue)
  const progress = add(bar, 'small')
  progress.setAttribute('role', 'status')
  const title = byId('lesson').querySelector('h1')
  const scope = byId('scope')
  const original = [title.textContent, question.textContent, scope.textContent]
  const hint = byId('suggestHint')
  const initialHint = hint.innerHTML
  const storageKey = key + '.drafts'
  let texts = {}
  try {
    texts = JSON.parse(sessionStorage.getItem(storageKey)) || {}
  } catch {}
  function save() {
    progress.textContent =
      'Đã đạt ' +
      state.done.length +
      '/' +
      cards.length +
      ' · Cần ôn ' +
      state.due.length
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      progress.textContent += ' · Chưa lưu được'
    }
  }
  const nano = byId('nano')
  const inRound = () => byId('lesson').classList.contains('inThree')
  function render() {
    const round = inRound()
    bar.hidden = cue.hidden = round
    const guided = !round && !!state.current
    const ai = nano?.dataset.state === 'on' && !guided
    if (nano) {
      nano.hidden = guided
      byId('threeInvite').hidden = guided || round
      byId('suggest').hidden = hint.hidden = ai
      refreshFrames?.()
    }
    byId('topics').hidden = guided || ai
    hint.innerHTML = initialHint
    if (round) {
      scope.textContent = ai ? aiScope : original[2]
      field.placeholder = ai ? 'Viết một câu tiếng Anh…' : samplePlaceholder
      return
    }
    const c = cards[state.current]
    cue.textContent = c ? 'I · ' + c.cue + ' · ' + c.time : ''
    cue.hidden = !c
    tense.value = c?.name || ''
    tense.options[0].textContent = c ? 'Mở đầu' : 'Chọn thì'
    select.value = c?.group || groups[0]
    title.textContent = c?.prompt || original[0]
    byId('step').textContent =
      (state.due.some((d) => d.id === state.current) ? 'Ôn lại · ' : '') +
      (c?.name || 'Quá khứ đơn')
    scope.textContent = c
      ? 'Viết câu bắt đầu bằng I theo gợi ý. Có thể bỏ cụm thời gian ở cuối.'
      : original[2]
    if (ai) scope.textContent = aiScope
    if (c) hint.textContent = c.rule
    else hint.innerHTML = initialHint
    field.placeholder = c
      ? 'I … ' + c.object + ' ' + c.time
      : ai
        ? 'Viết một câu tiếng Anh…'
        : 'Viết bằng tiếng Việt hoặc tiếng Anh…'
    question.textContent = c?.en || original[1]
    question.parentElement.querySelector('.listen')?.remove()
    listen(question.parentElement, question.textContent, 'Nghe câu hỏi')
    clickable(question)
    lessonKey = c?.en || original[1]
    if (!lessonVersions.has(lessonKey)) lessonVersions.set(lessonKey, lessonKey)
    save()
  }
  function move(id) {
    texts[state.current] = field.value
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(texts))
    } catch {}
    state.current = id
    drafts = []
    showDraft(texts[id] || '')
    render()
    title.scrollIntoView({ block: 'nearest' })
  }
  function advance() {
    state.turn++
    state.due = state.due.map((d) =>
      d.id === state.current ? { ...d, at: state.turn + 2 } : d,
    )
    const review = state.due.find(
      (d) => d.id !== state.current && d.at <= state.turn,
    )
    const order = cards.map((_, i) => (state.current + i + 1) % cards.length)
    move(
      review?.id ??
        order.find(
          (i) =>
            i !== state.current &&
            !state.done.includes(i) &&
            !state.due.some((d) => d.id === i),
        ) ??
        order[0],
    )
  }
  select.onchange = () => {
    const matches = cards
      .map((c, i) => ((c?.group || groups[0]) === select.value ? i : -1))
      .filter((i) => i >= 0)
    const sameTense = matches.filter((i) => cards[i]?.name === tense.value)
    const pool = sameTense.length ? sameTense : matches
    move(pool.find((i) => !state.done.includes(i)) ?? pool[0])
  }
  function record(ok) {
    const id = state.current
    state.done = state.done.filter((i) => i !== id)
    state.due = state.due.filter((d) => d.id !== id)
    if (ok) state.done.push(id)
    else state.due.push({ id, at: state.turn + 3 })
    save()
  }
  writingResult = (response, mode) => {
    if (inRound() || mode !== 'check') return
    if (response.kind === 'correct') record(true)
    if (response.kind === 'repair') record(!openEdits.length)
  }
  writingCheck = (mode) => {
    const c = cards[state.current]
    if (inRound() || !c) return false
    const box = panel()
    const text = field.value.trim()
    if (!text && mode === 'check') {
      add(box, 'p', 'Hãy viết một câu trước khi kiểm tra.')
      field.focus()
      return true
    }
    const ok = writingMatch(c, text)
    if (mode === 'check') {
      record(ok)
      if (!ok) box.className = 'miss'
    }
    add(
      box,
      'h3',
      mode === 'suggest'
        ? 'Câu mẫu'
        : ok
          ? '✓ Đúng mẫu câu'
          : '✗ Chưa khớp mẫu · Thử lại',
    )
    if (!ok && mode === 'check') {
      if (!/^i\b/i.test(text)) add(box, 'p', 'Bắt đầu bằng chủ ngữ I.')
      else if (!text.toLowerCase().includes(c.object.toLowerCase()))
        highlight(add(box, 'p', 'Dùng cụm từ gợi ý “' + c.object + '”.'))
      highlight(add(box, 'p', c.rule + ' Cụm cần dùng là “' + c.verb + '”.'))
    } else {
      add(box, 'p', ok && mode === 'check' ? text : c.answer).lang = 'en'
      listen(box, ok && mode === 'check' ? text : c.answer, 'Nghe câu')
    }
    if (ok && mode === 'check') action(box, 'Câu tiếp theo', advance, 'primary')
    else action(box, 'Viết lại', () => field.focus())
    result.focus()
    return true
  }
  refreshWriting = render
  render()
}
installWriting()
