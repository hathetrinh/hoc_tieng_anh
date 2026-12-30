const home = byId('home')
const homeTab = byId('homeTab')
const progressKey = 'daylish.v8.completed.' + profile
function completed() {
  try {
    return new Set(JSON.parse(localStorage.getItem(progressKey) || '[]'))
  } catch {
    return new Set()
  }
}
function complete(id) {
  const done = completed()
  done.add(id)
  try {
    localStorage.setItem(progressKey, JSON.stringify([...done]))
  } catch {
    notifyUser('Không lưu được tiến độ trên thiết bị.')
  }
}
// three.js sets this to refresh its card.
let homeShown = null
function updateHome() {
  homeShown?.()
  const pending = field.value.trim() || previous
  byId('resume').textContent = pending
    ? 'Viết tiếp bản nháp →'
    : 'Thử bài chào hỏi →'
  byId('resume').onclick = pending
    ? startWriting
    : () => openExtra('conversation')
  const listeningHint = byId('routes').children[4].querySelector('small')
  listeningHint.textContent = listeningIndex
    ? 'Tiếp tục câu ' + (listeningIndex + 1) + ' / 5'
    : routes[4][1]
  const recent = byId('recentWords')
  const focused = document.activeElement
  const held = recent.contains(focused) && focused.textContent
  recent.replaceChildren()
  const known = favorites.filter((word) => Object.hasOwn(words, word))
  for (const word of known.slice(0, 3))
    action(recent, word, () => lookup(word, savedSenses.get(word) ?? 0))
  if (!known.length) action(recent, 'Tra và lưu từ đầu tiên →', () => lookup())
  else
    action(recent, 'Tất cả từ đã lưu →', () => {
      lookup()
      saved.click()
    })
  if (held) {
    const same = [...recent.children].find((x) => x.textContent === held)
    ;(same ?? recent.firstChild).focus()
  }
  const totals = byId('totals')
  totals.replaceChildren()
  let lineCount
  try {
    lineCount = savedSentences().length
  } catch {
    lineCount = '—'
  }
  for (const [value, label] of [
    [completed().size, 'bài đã xong'],
    [known.length, 'từ đã lưu'],
    [lineCount, 'câu đã lưu'],
  ]) {
    const stat = add(totals, 'div')
    add(stat, 'b', value)
    add(stat, 'span', label)
  }
}
function showHome(focus = true) {
  stopReading()
  pauseSession?.()
  byId('writeNote').hidden = true
  persist()
  home.hidden = false
  byId('lesson').hidden = true
  byId('reader').hidden = true
  homeTab.setAttribute('aria-pressed', 'true')
  for (const tab of [grammar, voice]) tab.setAttribute('aria-pressed', 'false')
  updateHome()
  if (focus) homeTab.focus()
  scrollTo(0, 0)
}
function startWriting() {
  home.hidden = true
  homeTab.setAttribute('aria-pressed', 'false')
  switchView(false)
  field.focus()
}
function startListening() {
  home.hidden = true
  homeTab.setAttribute('aria-pressed', 'false')
  if (!draft && source === 'draft') chooseText('lesson')
  switchView(true)
  passage.focus()
}
homeTab.onclick = () => showHome()
grammar.onclick = startWriting
voice.onclick = startListening
byId('myLines').onclick = () => openExtra('savedLines')
for (const dialog of [book, extra])
  dialog.addEventListener('close', () => {
    if (!home.hidden) updateHome()
  })
const routes = [
  [
    'Viết câu',
    'Kể về ngày hôm qua',
    '#d9f1e5',
    '#126552',
    'M4 20l1-5L17 3l4 4L9 19z M14 6l4 4M13 20h8',
    startWriting,
  ],
  [
    'Giao tiếp',
    'Chào đồng nghiệp mới',
    '#ffedc7',
    '#995715',
    'M20 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 14-5ZM9 10h6m-6 4h4',
    () => openExtra('conversation'),
  ],
  [
    'Khám phá',
    'Tìm chìa khóa trước giờ diễn',
    '#e7e3fb',
    '#6152a2',
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM16 8l-3 5-5 3 3-5z',
    () => openExtra('explore'),
  ],
  [
    'Từ điển',
    'Tra từ Anh – Việt',
    '#dcedfa',
    '#2b6489',
    'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14',
    () => lookup(),
  ],
  [
    'Luyện nghe',
    '5 câu nghe hiểu',
    '#fce2dc',
    '#a55342',
    'M3 15v-3a9 9 0 0 1 18 0v4M3 13h4v7H5q-2 0-2-2zM21 13h-4v7h2q2 0 2-2z',
    () => openExtra('listening'),
  ],
  [
    'Nhớ từ',
    'Từ trong bài và từ đã lưu',
    '#e8efd1',
    '#5e7025',
    'M4 10a8 8 0 1 1 1 7M4 4v6h6m2-3v5l3 2',
    () => (wordRecall ? wordRecall() : openExtra('review')),
  ],
]
function addRoute([label, hint, bg, ink, path, run]) {
  const index = byId('routes').children.length
  const button = action(byId('routes'), '', run, 'route')
  button.setAttribute('aria-keyshortcuts', index + 1 + ' Alt+' + (index + 1))
  button.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true" style="background:' +
    bg +
    ';color:' +
    ink +
    '"><path d="' +
    path +
    '"/></svg>'
  add(button, 'b', label)
  add(button, 'small', hint)
  add(button, 'kbd', altName + ' ' + (index + 1))
}
routes.forEach(addRoute)
document.addEventListener('keydown', (event) => {
  if (
    event.isComposing ||
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey ||
    document.querySelector('dialog[open]')
  )
    return
  if (event.key === 'Escape' && home.hidden) {
    event.preventDefault()
    // From the feedback, go back to the sentence before leaving the page.
    if (result.contains(document.activeElement)) field.focus()
    else showHome()
  } else if (!home.hidden && /^[1-9]$/.test(event.key)) {
    const card = byId('routes').children[Number(event.key) - 1]
    if (!card) return
    event.preventDefault()
    // A dialog returns focus to the element that had it, so focus the card first.
    card.focus()
    card.click()
  }
})
function askChoice(stage, prompt, options, correct, hints, onSuccess) {
  add(stage, 'p', prompt)
  const choices = add(stage, 'div', '', 'choices')
  const feedback = add(stage, 'p', '', 'verdict')
  feedback.setAttribute('role', 'status')
  options.forEach((label, i) => {
    const choice = action(
      choices,
      label,
      () => {
        if (label !== correct) {
          choice.classList.add('wrong')
          choice.disabled = true
          feedback.className = 'verdict miss'
          feedback.textContent = '✗ Chưa đúng. ' + hints[i]
          highlight(feedback)
          // A disabled button loses the focus, and the keys work only inside the dialog.
          choices.querySelector('button:enabled').focus()
          return
        }
        stopReading()
        choice.classList.add('right')
        for (const x of choices.children) x.disabled = true
        feedback.className = 'verdict good'
        feedback.textContent = '✓ ' + correct
        const next = onSuccess(stage)
        next.focus()
      },
      'chip choice',
    )
    // The key itself is handled in workspace.js.
    choice.setAttribute('aria-keyshortcuts', i + 1 + ' Alt+' + (i + 1))
    add(choice, 'kbd', altName + ' ' + (i + 1))
  })
}
function exercisePanel(id) {
  const stage = add(extra, 'div')
  const ask = (...question) => askChoice(stage, ...question)
  function finish(label) {
    complete(id)
    return action(stage, label, () => extra.close(), 'primary')
  }
  // The short story: the whole activity in the demo pages, a warm-up beside the cases.
  function warmUp() {
    const story = activities.story
    add(stage, 'h3', story.title)
    add(stage, 'p', story.intro)
    story.clues.forEach((clue, i) => {
      const row = add(stage, 'div', '', 'recordedClue')
      add(row, 'p', clue).lang = 'en'
      listen(row, clue, 'Nghe ' + ['Mia', 'Noah', 'Ruby'][i])
    })
    ask(story.question, story.options, story.answer, story.hints, () => {
      add(stage, 'p', story.model)
      listen(stage, story.model, 'Nghe lời giải')
      return finish('Hoàn thành')
    })
  }
  if (id === 'listening') {
    const lesson = () => listeningLesson(stage, ask, finish)
    if (listeningHub) listeningHub(stage, lesson)
    else lesson()
  } else if (id === 'conversation' && talkHub) {
    talkHub(stage)
  } else if (id === 'conversation') {
    const cards = activities.greetings.cards
    function turn(i) {
      stage.replaceChildren()
      const card = cards[i]
      add(stage, 'h3', 'Sam · ' + (i + 1) + ' / ' + cards.length)
      add(stage, 'p', card.cue).lang = 'en'
      listen(stage, card.cue, 'Nghe')
      ask(
        'Bạn sẽ trả lời thế nào?',
        i ? ['See you tomorrow.', card.en] : [card.en, 'Good night!'],
        card.en,
        i
          ? [
              '“See you tomorrow” dùng khi tạm biệt. Sam vừa giới thiệu tên mình.',
              '',
            ]
          : ['', '“Good night” dùng khi tạm biệt buổi tối. Sam đang chào buổi sáng.'],
        () => {
          add(stage, 'p', card.vi)
          listen(stage, card.en, 'Nghe câu trả lời')
          return i === cards.length - 1
            ? finish('Hoàn thành')
            : action(
                stage,
                'Tiếp tục',
                () => {
                  stopReading()
                  turn(i + 1)
                  stage.querySelector('button').focus()
                },
                'primary',
              )
        },
      )
    }
    turn(0)
  } else if (id === 'explore' && caseHub) {
    caseHub(stage, warmUp)
  } else if (id === 'explore') {
    warmUp()
  } else {
    const queue = favorites.filter((w) => words[w]?.senses.length)
    if (!queue.length) {
      add(
        stage,
        'p',
        'Chọn một từ trong từ điển rồi bấm Lưu để tạo bộ ôn tập của bạn.',
      )
      action(
        stage,
        'Mở từ điển',
        () => {
          extra.addEventListener('close', () => lookup(), { once: true })
          extra.close()
        },
        'primary',
      )
      return
    }
    function review(i) {
      stage.replaceChildren()
      const word = queue[i],
        sense = words[word].senses[savedSenses.get(word) ?? 0]
      add(stage, 'h3', 'Từ ' + (i + 1) + ' / ' + queue.length)
      add(stage, 'h2', word)
      listen(stage, word, 'Nghe')
      const reveal = action(
        stage,
        'Xem nghĩa',
        () => {
          reveal.remove()
          add(stage, 'p', sense.meaning, 'good')
          if (sense.example) add(stage, 'p', sense.example)
          if (i + 1 === queue.length) finish('Hoàn thành lượt ôn').focus()
          else
            action(
              stage,
              'Từ tiếp theo',
              () => {
                stopReading()
                review(i + 1)
              },
              'primary',
            ).focus()
        },
        'primary',
      )
      if (i) reveal.focus()
    }
    review(0)
  }
}

// listening.js sets this. The demo pages have only the short lesson.
let listeningHub = null
let wordRecall = null // course.js sets this: lesson and saved words on one schedule.
let talkHub = null
let caseHub = null
// Only the current tab's position is kept. Closing a question never counts as answering.
let listeningIndex = 0
function listeningLesson(stage, ask, finish) {
  const [welcome, intro] = activities.greetings.cards
  const [mia, noah, ruby] = activities.story.clues
  const rounds = [
    [
      welcome.cue,
      'Sam đang chào bạn vào lúc nào?',
      ['Buổi sáng', 'Buổi tối'],
      0,
      'Nghe kỹ từ đầu tiên trong câu.',
    ],
    [
      intro.cue,
      'Sam là ai?',
      ['Một khách hàng', 'Đồng nghiệp mới của bạn'],
      1,
      'Chú ý cụm “your new …”.',
    ],
    [
      mia,
      'Mia đã đưa chìa khóa cho ai?',
      ['Người đeo túi đỏ', 'Người mặc áo xanh'],
      0,
      'Chú ý màu sắc của chiếc túi.',
    ],
    [
      noah,
      'Noah vừa chuyển chìa khóa cho ai?',
      ['Ca sĩ', 'Tay trống', 'Người dẫn chương trình'],
      1,
      'Nghe danh từ ngay sau “to the”.',
    ],
    [
      ruby,
      'Ruby sẽ chờ ở đâu?',
      ['Trong phòng đạo cụ', 'Ở cửa chính', 'Bên cửa sân khấu'],
      2,
      'Nghe cụm từ ngay sau “by the”.',
    ],
  ]
  function renderRound() {
    stopReading()
    stage.replaceChildren()
    const [line, prompt, options, correct, hint] = rounds[listeningIndex]
    const last = listeningIndex === rounds.length - 1
    const panel = add(stage, 'div', '', 'listeningPanel')
    add(
      panel,
      'h3',
      (listeningIndex < 2 ? 'Chào hỏi' : 'Chìa khóa trước giờ diễn') +
        ' · ' +
        (listeningIndex + 1) +
        ' / ' +
        rounds.length,
    )
    const track = add(panel, 'progress')
    track.max = rounds.length
    track.value = listeningIndex
    track.setAttribute('aria-label', 'Số câu đã trả lời')
    const controls = add(panel, 'div', '', 'choices')
    const play = action(controls, '▶ Nghe câu', null, 'playClip')
    const slow = action(controls, 'Nghe chậm', null, 'chip')
    bindReader(play, () => line, 1)
    bindReader(slow, () => line, 0.75)
    const toggle = action(panel, 'Xem lời thoại', () => {
      transcript.hidden = !transcript.hidden
      toggle.textContent = transcript.hidden ? 'Xem lời thoại' : 'Ẩn lời thoại'
      toggle.setAttribute('aria-expanded', String(!transcript.hidden))
    })
    toggle.setAttribute('aria-expanded', 'false')
    const transcript = add(panel, 'p', line)
    transcript.lang = 'en'
    transcript.hidden = true
    const replay = () => {
      if (current?.control === play) stopReading()
      play.click()
    }
    add(panel, 'small', altName + ' R · Nghe lại     ' + altName + ' T · Lời thoại', 'keyHint')
    extra.onkeydown = (e) => {
      if (
        !extra.open ||
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey
      )
        return
      const key = e.key.toLowerCase()
      if (key === 'r') replay()
      if (key === 't') toggle.click()
    }
    ask(
      prompt,
      options,
      options[correct],
      options.map(() => hint),
      () => {
        track.value = listeningIndex + 1
        if (transcript.hidden) toggle.click()
        if (last) {
          listeningIndex = 0
          add(stage, 'p', 'Bạn đã hoàn thành cả 5 câu nghe.')
          return finish('Về trang chủ')
        }
        listeningIndex++
        return action(stage, 'Câu tiếp theo', renderRound, 'primary')
      },
    )
    if (extra.open) play.focus()
  }
  renderRound()
}

byId('homeHint').textContent = 'Bấm ' + altName + ' 1–6 để chọn hoạt động · Esc để quay lại'
showHome(false)
// Saved words from the full dictionary appear once their part has loaded.
savedReady.then(() => {
  if (!home.hidden) updateHome()
})
