// Bundled with runtime.js and grade.js only when the site includes a model.
const weekQuestions = [
  ['How do you greet your team in the morning?', 'What is your name?', 'How do you feel about meeting the team?'],
  ['Where are you from?', 'Where do you live?', 'What do you like about your city?'],
  ['How do you greet the server?', 'What would you like to drink?', 'What would you like to add?'],
  ['What item do you like?', 'How do you ask about the price?', 'How do you ask to pay by card?'],
  ['How do you get a stranger’s attention?', 'How do you ask where the station is?', 'How do you ask about the distance?'],
  ['How do you greet the receptionist?', 'Do you have a reservation?', 'How do you ask about breakfast?'],
  ['How do you suggest a call?', 'How do you ask if someone is free tomorrow?', 'What time do you suggest?']
]
const assessmentQuestions = [
  ['Tell me about yourself.', 'habit'],
  ['What did you do yesterday?', 'past'],
  ['What will you do tomorrow and why?', 'future']
]
const messages = {
  correct: 'Nano chưa phát hiện lỗi. Hãy kiểm tra lại ý của bạn.',
  unrelated: 'Câu có thể chưa đúng chủ đề. Hãy đọc lại yêu cầu.',
  time: 'Kiểm tra lại mốc thời gian trong câu.',
  unsure: 'Nano chưa chắc. Thử viết một câu ngắn và rõ hơn.',
  vietnamese: 'Hãy thử viết bằng tiếng Anh.',
  empty: 'Viết một câu tiếng Anh trước khi kiểm tra.',
  repair: 'Gợi ý sửa'
}
let model, loading
function openModel(status) {
  if (!loading) loading = load(status).catch(error => {
    loading = undefined
    throw error
  })
  return loading
}
async function load(status) {
  const instance = await openEngine()
  try {
    await instance.loadModelFromUrl(new URL(nanoConfig.model, location.href).href, {
      n_ctx: 1024,
      n_gpu_layers: 0,
      progressCallback: ({ loaded, total }) => {
        if (total) status.textContent = 'Đang mở Nano · ' + Math.round(loaded * 100 / total) + '%'
      }
    })
    model = instance
    return instance
  } catch (error) {
    await instance.exit().catch(() => {})
    throw error
  }
}
let queue = Promise.resolve()
function mount(container, lesson) {
  const assessment = lesson === undefined
  const rows = [...container.querySelectorAll(assessment ? 'li' : 'input[name=answer]')]
  const note = document.createElement('small')
  note.textContent = 'Nano chạy trên máy, có thể sửa sai. Lần đầu tải khoảng ' +
    Math.round(nanoConfig.size / 1e6) + ' MB khi bấm kiểm tra. Gợi ý không tính điểm.'
  container.before(note)
  const dialog = container.closest('dialog')
  rows.forEach((row, i) => {
    if (assessment && row.dataset.skipped) return
    const [question, time] = assessment ? assessmentQuestions[i] : [weekQuestions[lesson][i], 'habit']
    const controls = document.createElement('div')
    controls.className = 'nano-line'
    const check = document.createElement('button')
    check.className = 'light'
    check.textContent = 'Kiểm tra với Nano'
    check.setAttribute('aria-label', 'Kiểm tra câu ' + (i + 1) + ' với Nano')
    const feedback = document.createElement('div')
    feedback.setAttribute('role', 'status')
    controls.append(check, feedback)
    if (assessment) row.append(controls)
    else row.parentElement.after(controls)
    const source = () => (assessment ? row.firstChild.textContent : row.value).trim()
    let pending
    const cancel = () => {
      pending?.abort()
      feedback.replaceChildren()
      check.disabled = false
    }
    if (!assessment) row.addEventListener('input', cancel)
    check.onclick = () => {
      const text = source()
      if (!nanoGrade.hasLetters(text) || !nanoGrade.isEnglish(text)) {
        feedback.textContent = nanoGrade.hasLetters(text) ? messages.vietnamese : messages.empty
        return
      }
      pending = new AbortController()
      const { signal } = pending
      const current = () => !signal.aborted && controls.isConnected && dialog.open && source() === text
      const status = document.createElement('p')
      feedback.replaceChildren(status)
      status.textContent = model ? 'Đang chờ Nano…' : 'Đang mở Nano…'
      check.disabled = true
      // Wllama handles one completion at a time. Discard edits to stale drafts.
      queue = queue.then(async () => {
        if (!current()) return
        const engine = await openModel(status)
        if (!current()) return
        status.textContent = 'Nano đang đọc câu của bạn…'
        const response = await readSentence(engine, text, { question, time }, signal)
        if (!current()) return
        status.textContent = messages[response.kind] ?? messages.unsure
        if (response.kind !== 'repair') return
        const suggestion = document.createElement('b')
        suggestion.lang = 'en'
        suggestion.textContent = response.answer
        feedback.append(suggestion)
        for (const edit of response.edits) {
          const detail = document.createElement('p')
          detail.textContent = edit.title + ' · ' + edit.reason
          feedback.append(detail)
        }
        if (!assessment && response.answer.length <= row.maxLength) {
          const apply = document.createElement('button')
          apply.className = 'light'
          apply.textContent = 'Dùng gợi ý'
          apply.onclick = () => {
            if (!current()) return
            row.value = response.answer
            row.dispatchEvent(new Event('input', { bubbles: true }))
            row.focus()
          }
          feedback.append(apply)
        }
      }).catch(() => {
        if (current()) status.textContent = 'Không mở được Nano hoặc chưa kiểm tra được câu. Bạn vẫn có thể tiếp tục học.'
      }).finally(() => {
        if (current()) check.disabled = false
      })
    }
  })
}
globalThis.courseNano = { mount }
