// Help while writing: sentence frames for a learner who is stuck, and a check that
// starts by itself after a full stop. It names the places only; the learner asks for more.
const sentenceFrames = {
  'What did you do yesterday?': [
    ['I went to ___ with ___.', 'Mình đã đi … với …'],
    ['I stayed at home and ___.', 'Mình ở nhà và …'],
    ['After work, I ___.', 'Sau giờ làm, mình …'],
  ],
  'What did you do last weekend?': [
    ['I visited ___ last weekend.', 'Cuối tuần trước mình đã thăm …'],
    ['On Saturday, I ___.', 'Thứ Bảy, mình …'],
    ['I spent time with ___.', 'Mình đã dành thời gian với …'],
  ],
  'What did you eat for dinner last night?': [
    ['I ate ___ and ___.', 'Mình đã ăn … và …'],
    ['I had ___ at a restaurant.', 'Mình đã ăn … ở nhà hàng.'],
    ['I cooked ___ for ___.', 'Mình đã nấu … cho …'],
  ],
  'What do you usually do in the evening?': [
    ['I usually ___ in the evening.', 'Buổi tối mình thường …'],
    ['After dinner, I ___.', 'Sau bữa tối, mình …'],
    ['I ___ before I go to bed.', 'Mình … trước khi đi ngủ.'],
  ],
  'What do you do every morning?': [
    ['I get up at ___ and ___.', 'Mình dậy lúc … và …'],
    ['I have ___ for breakfast.', 'Mình ăn sáng với …'],
    ['Before work, I ___.', 'Trước giờ làm, mình …'],
  ],
  'How do you go to work or school?': [
    ['I go to work by ___.', 'Mình đi làm bằng …'],
    ['I walk to ___.', 'Mình đi bộ đến …'],
    ['It takes me ___ minutes to get to work.', 'Mình mất … phút để đến chỗ làm.'],
  ],
  'What will you do tomorrow?': [
    ['I will ___ tomorrow.', 'Ngày mai mình sẽ …'],
    ['I am going to ___ with ___.', 'Mình định … với …'],
    ['Tomorrow morning, I will ___.', 'Sáng mai mình sẽ …'],
  ],
}
const frameButton = action(byId('tools'), 'Bí ý? Xem khung câu', () => {
  openFrames(frameList.hidden)
  field.focus()
})
frameButton.id = 'frameButton'
frameButton.classList.add('chip')
frameButton.setAttribute('aria-controls', 'frames')
const frameList = document.createElement('ul')
frameList.id = 'frames'
byId('tools').before(frameList)
let framedQuestion
function openFrames(open) {
  frameList.hidden = !open
  frameButton.setAttribute('aria-expanded', String(open))
}
// Guided exercises hide Nano, and a follow-up question has no frames of its own.
refreshFrames = () => {
  const frames = nanoBox.hidden || previous ? null : sentenceFrames[nanoQuestion.question]
  frameButton.hidden = !frames
  if (frames === framedQuestion) return
  framedQuestion = frames
  openFrames(false)
  frameList.replaceChildren()
  for (const [en, vi] of frames ?? []) {
    const item = add(frameList, 'li')
    add(item, 'b', en).lang = 'en'
    add(item, 'small', vi)
  }
}

const liveNote = document.createElement('div')
liveNote.id = 'liveNote'
liveNote.hidden = true
field.form.after(liveNote)
const liveText = add(liveNote, 'p')
liveText.setAttribute('role', 'status')
let liveTimer
let liveId = 0
clearLive = () => {
  clearTimeout(liveTimer)
  liveId++
  liveNote.hidden = true
  liveText.textContent = ''
  liveNote.querySelector('button')?.remove()
}
function liveMessage({ kind, edits = [] }) {
  if (kind === 'unrelated') return 'Câu này có thể chưa trả lời câu hỏi.'
  if (!['correct', 'repair', 'time'].includes(kind)) return
  const places = edits.filter((x) => !isMinor(x))
  const names = places.map((x) => x.title + ' · ' + editPlace(x)).join('; ')
  if (kind === 'time')
    return 'Nên xem lại mốc thời gian của câu hỏi.' + (names && ' Và: ' + names + '.')
  if (!names) return '✓ Nano chưa phát hiện lỗi.'
  return 'Có ' + places.length + ' chỗ nên xem lại: ' + names + '.'
}
async function checkLive() {
  if (tutor !== askNano || nanoBox.hidden) return
  const id = liveId
  const text = field.value
  try {
    const response = await askNano(text, 'check')
    if (id !== liveId || text !== field.value) return
    const message = liveMessage(response)
    if (!message) return
    liveNote.hidden = false
    liveNote.dataset.kind = message.startsWith('✓') ? 'correct' : 'look'
    liveText.textContent = message
    // The reply is already here, so the full feedback does not ask Nano again.
    action(liveNote, 'Xem nhận xét', () => evaluateDraft('check', () => response), 'chip')
  } catch {
    // The learner did not ask for this check, so a failure stays quiet.
  }
}
field.addEventListener('input', (e) => {
  clearLive()
  // Nano learned from whole sentences, so it waits for the end of one.
  if (!e.isComposing && /[^.\s][.!?]\s*$/.test(field.value))
    liveTimer = setTimeout(checkLive, 700)
})
refreshFrames()
