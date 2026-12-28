// "Ba câu về tôi": three short answers a day, one per time frame. The next day the
// learner is asked to tell what became of the plan they chose to keep.
const threeQuestions = [
  [
    { id: 'yesterday', ...yesterday, vi: 'Hôm qua bạn đã làm gì?' },
    {
      id: 'weekend',
      question: 'What did you do last weekend?',
      time: 'past',
      vi: 'Cuối tuần trước bạn đã làm gì?',
    },
    {
      id: 'dinner',
      question: 'What did you eat for dinner last night?',
      time: 'past',
      vi: 'Tối qua bạn đã ăn gì?',
    },
  ],
  [
    {
      id: 'evening',
      question: 'What do you usually do in the evening?',
      time: 'habit',
      vi: 'Buổi tối bạn thường làm gì?',
    },
    {
      id: 'morning',
      question: 'What do you do every morning?',
      time: 'habit',
      vi: 'Mỗi sáng bạn làm gì?',
    },
    {
      id: 'work',
      question: 'How do you go to work or school?',
      time: 'habit',
      vi: 'Bạn đi làm hoặc đi học bằng gì?',
    },
  ],
  // Always about tomorrow, because this is the answer to come back to.
  [
    {
      id: 'tomorrow',
      question: 'What will you do tomorrow?',
      time: 'future',
      vi: 'Ngày mai bạn sẽ làm gì?',
    },
  ],
]
const threeTimes = {
  past: 'Kể việc đã xảy ra',
  habit: 'Kể việc bạn thường làm',
  future: 'Nói việc sắp làm',
}
const threeKey = 'daylish.v8.three.' + profile
const planKey = 'daylish.v8.plan.' + profile
// Calendar days, so a summer time change cannot shift the count.
function dayNumber(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5
}

// The plan is stored only when the learner asks for it, and only on this device.
function readPlan() {
  try {
    const plan = JSON.parse(localStorage.getItem(planKey))
    if (!Number.isInteger(plan?.day) || typeof plan.text !== 'string') return
    const age = dayNumber() - plan.day
    if (age > 1) localStorage.removeItem(planKey)
    else if (age >= 0) return { ...plan, due: age === 1 }
  } catch {}
}
function deletePlan() {
  try {
    localStorage.removeItem(planKey)
    return true
  } catch {
    return false
  }
}

let three = readThree()
let threeActive = false
function readThree() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(threeKey))
    const known = saved?.ids?.every?.((id, i) =>
      threeQuestions[i]?.some((x) => x.id === id),
    )
    if (
      known &&
      saved.ids.length === 3 &&
      [0, 1, 2].includes(saved.step) &&
      Number.isInteger(saved.day) &&
      saved.lines?.length === 3 &&
      saved.lines.every((x) => typeof x?.text === 'string')
    )
      return saved
  } catch {}
}
function saveThree() {
  try {
    sessionStorage.setItem(threeKey, JSON.stringify(three))
  } catch {
    // The round still works in this tab, it only does not survive a reload.
  }
}
const threeQuestion = (step) =>
  threeQuestions[step].find((x) => x.id === three.ids[step])

const heroTitle = document.querySelector('#lesson .hero h1')
const freeTitle = heroTitle.textContent
const heroTense = byId('step')
const freeTense = heroTense.textContent
const threeTenses = {
  past: freeTense,
  habit: 'Hiện tại đơn',
  future: 'Tương lai',
}
const threeBar = document.createElement('section')
threeBar.id = 'threeBar'
threeBar.hidden = true
threeBar.setAttribute('aria-label', 'Ba câu về tôi')
field.form.parentElement.prepend(threeBar)
const threeSteps = add(threeBar, 'ol')
for (const label of ['Đã qua', 'Thường ngày', 'Ngày mai'])
  add(threeSteps, 'li', label)
const threeStep = add(threeBar, 'small')
const threeAsk = add(threeBar, 'p')
threeAsk.id = 'threeAsk'
threeAsk.lang = 'en'
const threePlan = add(threeBar, 'p', '', 'muted')
const threeButtons = add(threeBar, 'div', '', 'choices')
action(threeButtons, 'Bỏ qua', () => leaveStep('skipped'))
action(threeButtons, 'Dừng tại đây', () => showHome())

// Free writing asks about yesterday too, so it names the round and leads there.
const threeInvite = document.createElement('section')
threeInvite.id = 'threeInvite'
threeInvite.setAttribute('aria-label', 'Ba câu về tôi')
threeBar.before(threeInvite)
add(threeInvite, 'span', 'Bạn đang viết tự do.')
const threeEnter = action(threeInvite, '', () => threeStart.click())

function showQuestion() {
  const item = threeActive ? threeQuestion(three.step) : null
  // Nano compares questions by identity, and only the samples know this one.
  nanoQuestion = !item || item.id === 'yesterday' ? yesterday : item
  byId('question').textContent = nanoQuestion.question
  heroTitle.textContent = item ? item.vi : freeTitle
  heroTense.textContent = item ? threeTenses[item.time] : freeTense
  byId('lesson').classList.toggle('inThree', threeActive)
  threeBar.hidden = !item
  threeInvite.hidden = threeActive
  field.setAttribute('aria-describedby', item ? 'threeAsk scope' : 'scope')
  refreshWriting?.()
  if (!item) return
  ;[...threeSteps.children].forEach((x, i) => {
    if (i === three.step) x.setAttribute('aria-current', 'step')
    else x.removeAttribute('aria-current')
  })
  threeStep.textContent =
    'Câu ' + (three.step + 1) + ' / 3 · ' + threeTimes[item.time]
  threeAsk.textContent = item.question
  const plan = item.id === 'yesterday' && readPlan()
  threePlan.hidden = !plan?.due
  threePlan.textContent = plan?.due
    ? 'Hôm qua bạn đã ghi: “' +
      plan.text +
      '” Đây là câu của bạn, không phải câu mẫu. Bạn đã làm chưa?'
    : ''
}
function openStep(step) {
  three.step = step
  saveThree()
  showQuestion()
  showDraft(three.lines[step].text, '', undefined)
}
// A step given by the review belongs to that round, even after midnight.
function startThree(step) {
  const today = dayNumber()
  if (step === undefined && three?.day !== today) {
    const pick = (list) => list[today % list.length].id
    three = {
      day: today,
      step: 0,
      done: false,
      ids: [
        readPlan()?.due ? 'yesterday' : pick(threeQuestions[0]),
        pick(threeQuestions[1]),
        'tomorrow',
      ],
      lines: [0, 1, 2].map(() => ({ text: '', kind: '' })),
    }
  }
  if (!threeActive) {
    // The learner's own draft waits here and comes back when the round pauses.
    const { text, previous, nextId } = snapshot()
    three.free = { text, previous, nextId }
    threeActive = true
  }
  openStep(step ?? three.step)
  startWriting()
}
function pauseThree() {
  if (!threeActive) return
  const line = three.lines[three.step]
  // An edited sentence has not been judged, so its old result no longer counts.
  if (line.text !== field.value.trim())
    three.lines[three.step] = { text: field.value, kind: '' }
  threeActive = false
  const { text, previous, nextId } = three.free ?? { text: '', previous: '' }
  delete three.free
  saveThree()
  showQuestion()
  showDraft(text, previous, nextId)
}
pauseSession = pauseThree
function leaveStep(kind) {
  three.lines[three.step] = { text: field.value.trim(), kind }
  if (kind !== 'skipped' && three.ids[three.step] === 'yesterday' && readPlan()?.due)
    deletePlan()
  if (three.step < 2 && !three.done) return openStep(three.step + 1)
  three.done = true
  pauseThree()
  showHome()
  // Closing the review returns here.
  threeStart.focus()
  if (three.lines.some(answered)) openExtra('three')
  else {
    three = undefined
    saveThree()
    notifyUser('Bạn đã bỏ qua cả ba câu. Khi nào muốn, bạn có thể bắt đầu lại.')
    showThreeCard()
  }
}
const answered = (line) => line.text && line.kind && line.kind !== 'skipped'
// present() calls this to add the way onward below the feedback.
continueSession = (kind) => {
  if (!threeActive) return false
  const last = three.step === 2 || three.done
  if (kind === 'correct')
    action(
      result,
      last ? 'Xem lại ba câu' : 'Câu tiếp theo',
      () => leaveStep(kind),
      'primary',
    )
  else {
    const row = add(result, 'div', '', 'choices')
    action(row, 'Giữ câu này, đi tiếp', () => leaveStep(kind))
  }
  return true
}

reviewThree = (stage) => {
  stage.replaceChildren()
  three.lines.forEach((line, i) => {
    const item = add(stage, 'article')
    const question = add(item, 'small', threeQuestion(i).question)
    question.lang = 'en'
    const text = add(item, 'p', answered(line) ? line.text : 'Chưa trả lời')
    if (answered(line)) text.lang = 'en'
    else text.className = 'muted'
    if (line.kind === 'correct') add(item, 'small', 'Gia sư chưa phát hiện lỗi')
    else if (answered(line)) add(item, 'small', 'Gia sư có góp ý, bạn chọn giữ câu này')
    const row = add(item, 'div', '', 'choices')
    action(row, answered(line) ? 'Viết lại' : 'Trả lời', () => {
      extra.onclose = null
      extra.close()
      startThree(i)
    })
  })
  const line = three.lines[2]
  if (!answered(line) || !['correct', 'repair'].includes(line.kind)) return
  // First, so the choice is in view and has the focus when the review opens.
  const box = document.createElement('section')
  box.className = 'good'
  stage.prepend(box)
  const plan = readPlan()
  const kept = plan?.day === three.day && plan.text === line.text
  add(box, 'h3', kept ? '✓ Đã nhớ kế hoạch' : 'Nhớ kế hoạch này đến mai?')
  add(
    box,
    'p',
    kept
      ? 'Ngày mai Daylish sẽ mời bạn kể lại.'
      : 'Ngày mai Daylish sẽ hỏi lại bạn. Câu chỉ lưu trên máy này và tự xóa sau ngày mai.',
  )
  const status = add(box, 'p')
  status.setAttribute('role', 'status')
  const failed = () => (status.textContent = 'Không cập nhật được trên máy này.')
  const refresh = () => {
    reviewThree(stage)
    stage.querySelector('.good button').focus()
  }
  if (kept)
    action(box, 'Xóa kế hoạch', () => (deletePlan() ? refresh() : failed()))
  else
    action(
      box,
      'Nhớ đến mai',
      () => {
        try {
          localStorage.setItem(
            planKey,
            JSON.stringify({ day: three.day, text: line.text }),
          )
        } catch {
          return failed()
        }
        refresh()
      },
      'primary',
    )
}

// The card stays in place and only its text changes, so focus can return to it.
const threeCard = document.createElement('section')
threeCard.id = 'threeCard'
byId('routes').before(threeCard)
const threeTitle = add(threeCard, 'h2')
const threeNote = add(threeCard, 'p')
const threeActions = add(threeCard, 'div', '', 'choices')
const threeStart = action(
  threeActions,
  '',
  () => {
    if (three?.day === dayNumber() && three.done) return openExtra('three')
    if (!nanoStart.hidden) startNano()
    startThree()
  },
  'primary',
)
const threeForget = action(threeActions, 'Xóa kế hoạch', () => {
  if (!deletePlan()) return notifyUser('Không xóa được kế hoạch.')
  showThreeCard()
  threeStart.focus()
})
function showThreeCard() {
  const plan = readPlan()
  const round = three?.day === dayNumber() ? three : null
  const begun = round && (round.step || round.lines.some((x) => x.text))
  const recall = plan?.due && !round?.done
  threeTitle.textContent = recall
    ? 'Hôm qua bạn đã ghi một kế hoạch'
    : 'Ba câu về tôi'
  threeNote.textContent = recall
    ? '“' + plan.text + '” Bạn đã làm chưa? Kể lại bằng tiếng Anh nhé.'
    : round?.done
      ? 'Bạn đã xong lượt hôm nay.'
      : 'Viết ba câu ngắn về việc đã qua, việc thường làm và ngày mai. Nano xem từng câu.'
  const load = nanoStart.hidden ? '' : ' · ' + nanoStart.textContent
  threeStart.textContent = round?.done
    ? 'Xem lại ba câu'
    : (begun
        ? 'Tiếp tục câu ' + (round.step + 1) + ' / 3'
        : recall
          ? 'Kể lại'
          : 'Bắt đầu') + load
  threeForget.hidden = !recall
  threeEnter.textContent = round?.done
    ? 'Xem lại ba câu hôm nay'
    : begun
      ? 'Viết tiếp ba câu về tôi · ' + (round.step + 1) + ' / 3'
      : 'Viết ba câu về tôi →'
}
nanoChanged = showThreeCard
extra.addEventListener('close', showThreeCard)
homeShown = showThreeCard
document.addEventListener('visibilitychange', showThreeCard)
// A reload in the middle of a round opens the home page, so pause the round there.
if (three?.free) {
  threeActive = true
  pauseThree()
}
showThreeCard()
