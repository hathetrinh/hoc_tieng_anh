// "Sổ lỗi của tôi": counts the kinds of mistakes Nano finds, only on this device.
// Sentences are never kept here. A kind met three times comes back the next day.
const mistakeKey = 'daylish.v8.mistakes.' + profile
const mistakeGoal = 3
function readMistakes() {
  try {
    const saved = Object.entries(JSON.parse(localStorage.getItem(mistakeKey)) ?? {})
    return new Map(
      saved.filter(([, x]) =>
        [x?.count, x?.fresh, x?.day].every((n) => Number.isInteger(n) && n >= 0),
      ),
    )
  } catch {
    return new Map()
  }
}
function saveMistakes(kinds) {
  try {
    if (kinds.size)
      localStorage.setItem(mistakeKey, JSON.stringify(Object.fromEntries(kinds)))
    else localStorage.removeItem(mistakeKey)
    return true
  } catch {
    return false
  }
}

// Checking one sentence again while fixing it must not count its mistakes twice.
let countedWords = []
let counted = new Set()
noteMistakes = (kind, edits) => {
  // The samples show mistakes that are not the learner's own.
  if (tutor !== askNano || !['repair', 'time', 'correct'].includes(kind)) return
  const now = field.value.toLowerCase().match(/[\p{L}\p{N}'’]+/gu) ?? []
  const shared = now.filter((x) => countedWords.includes(x)).length
  if (shared * 2 < Math.max(now.length, countedWords.length)) counted = new Set()
  countedWords = now
  const kinds = readMistakes()
  const titles = new Set()
  for (const { title, before, after } of edits) {
    const key = [title, before, after].join('|').toLowerCase()
    if (!counted.has(key)) titles.add(title)
    counted.add(key)
  }
  if (kind === 'correct') {
    countedWords = []
    counted = new Set()
  }
  if (!titles.size) return
  for (const title of titles) {
    const { count, fresh, day } = kinds.get(title) ?? { count: 0, fresh: 0, day: 0 }
    kinds.set(title, {
      count: count + 1,
      fresh: fresh + 1,
      // The day the goal was reached, so later mistakes do not delay the practice.
      day: fresh >= mistakeGoal ? day : dayNumber(),
    })
  }
  saveMistakes(kinds)
}

const hasDrill = (title) => Object.hasOwn(drills, title)
const isDue = ([title, x]) =>
  hasDrill(title) && x.fresh >= mistakeGoal && x.day < dayNumber()
const byCount = (kinds) => [...kinds].sort(([, a], [, b]) => b.count - a.count)

const mistakeCard = document.createElement('section')
mistakeCard.id = 'mistakeCard'
byId('routes').before(mistakeCard)
const mistakeTitle = add(mistakeCard, 'h2')
const mistakeNote = add(mistakeCard, 'p')
const mistakeActions = add(mistakeCard, 'div', '', 'choices')
let suggestedDrill
const mistakePractice = action(
  mistakeActions,
  '',
  () => {
    const title = suggestedDrill
    openExtra('mistakes')
    drill(extra.lastElementChild, title)
  },
  'primary',
)
action(mistakeActions, 'Xem sổ lỗi', () => openExtra('mistakes'))
function showMistakeCard() {
  const kinds = byCount(readMistakes())
  mistakeCard.hidden = !kinds.length
  if (!kinds.length) return
  const due = kinds.find(isDue)
  const [title, { count }] = due ?? kinds[0]
  suggestedDrill = hasDrill(title) ? title : kinds.find(([x]) => hasDrill(x))?.[0]
  mistakeTitle.textContent = due ? 'Hôm nay luyện lại một lỗi nhé' : 'Sổ lỗi của tôi'
  mistakeNote.textContent =
    (due ? 'Bạn đã gặp: ' : 'Hay gặp nhất: ') + title + ' · ' + count + ' lần'
  mistakePractice.hidden = !suggestedDrill
  mistakePractice.textContent = 'Luyện 4 câu · ' + suggestedDrill
}

mistakeBook = (stage, erased) => {
  stage.replaceChildren()
  const kinds = byCount(readMistakes())
  if (erased) {
    const row = add(stage, 'div', '', 'deleted')
    add(row, 'span', 'Đã xóa sổ lỗi.').setAttribute('role', 'status')
    action(row, 'Hoàn tác', () => {
      saveMistakes(erased)
      mistakeBook(stage)
      stage.querySelector('button').focus()
    })
  }
  if (!kinds.length) {
    add(stage, 'p', 'Chưa có lỗi nào. Nano sẽ ghi loại lỗi khi xem câu của bạn.')
    return
  }
  add(
    stage,
    'p',
    'Chỉ ghi loại lỗi và số lần, lưu trên máy này. Câu của bạn không được ghi lại.',
    'muted',
  )
  for (const [title, { count }] of kinds) {
    const item = add(stage, 'article', '', 'mistake')
    add(item, 'b', title)
    add(item, 'span', count + ' lần')
    if (hasDrill(title))
      action(item, 'Luyện', () => drill(stage, title)).setAttribute(
        'aria-label',
        'Luyện ' + title,
      )
  }
  action(stage, 'Xóa sổ lỗi', () => {
    const before = readMistakes()
    if (!saveMistakes(new Map())) return
    mistakeBook(stage, before)
    stage.querySelector('button').focus()
  })
}

function drill(stage, title) {
  const { rule, items } = drills[title]
  function turn(i) {
    stopReading()
    stage.replaceChildren()
    const [sentence, right, wrong, hint = rule] = items[i]
    add(stage, 'h3', title + ' · ' + (i + 1) + ' / ' + items.length)
    add(stage, 'p', sentence.replace('___', '_____'), 'drillLine').lang = 'en'
    const swap = i % 2 === 0
    askChoice(
      stage,
      'Chọn phần còn thiếu.',
      swap ? [wrong, right] : [right, wrong],
      right,
      swap ? [hint, ''] : ['', hint],
      () => {
        const whole = sentence.replace('___', right)
        add(stage, 'p', whole).lang = 'en'
        listen(stage, whole, 'Nghe câu')
        const last = i + 1 === items.length
        return action(
          stage,
          last ? 'Xong' : 'Câu tiếp theo',
          () => (last ? finish() : turn(i + 1)),
          'primary',
        )
      },
    )
    stage.querySelector('.choice').focus()
  }
  function finish() {
    stopReading()
    const kinds = readMistakes()
    if (kinds.has(title)) kinds.get(title).fresh = 0
    saveMistakes(kinds)
    stage.replaceChildren()
    add(stage, 'h3', '✓ Bạn đã luyện xong: ' + title)
    add(stage, 'p', rule)
    add(stage, 'p', 'Giờ thử dùng điều này trong một câu của bạn nhé.')
    action(
      stage,
      'Viết câu của tôi',
      () => {
        extra.onclose = null
        extra.close()
        startWriting()
      },
      'primary',
    ).focus()
    action(stage, 'Dừng tại đây', () => extra.close())
  }
  turn(0)
}

const threeShown = homeShown
homeShown = () => {
  threeShown()
  showMistakeCard()
}
extra.addEventListener('close', () => {
  showMistakeCard()
  // The button that opened the book is gone once the book is empty.
  const lost = [document.body, ...mistakeCard.querySelectorAll('button')]
  if (mistakeCard.hidden && !home.hidden && lost.includes(document.activeElement))
    homeTab.focus()
})
document.addEventListener('visibilitychange', showMistakeCard)
showMistakeCard()
