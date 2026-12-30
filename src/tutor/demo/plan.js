// The 30 days of "Lộ trình TOEIC": what the learner told us, and when the plan ends.
// The build fills in planDays from assets/tutor/plan.json. The answers stay on the device.
const plan = (() => {
  const key = 'daylish.v8.plan.' + profile
  const pad = (n) => String(n).padStart(2, '0')
  const text = (date) => date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
  // Local dates, so a day changes at the learner's midnight.
  function day(ahead = 0) {
    const date = new Date()
    date.setDate(date.getDate() + ahead)
    return text(date)
  }
  const shown = (date) => date.split('-').reverse().join('/')
  const between = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5)

  function about() {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved
    } catch {}
    return {}
  }
  const short = () => about().minutes === 15
  // Two sittings for each day of the plan when the learner has 15 minutes.
  const ends = (left) => day(Math.max(0, left * (short() ? 2 : 1) - 1))

  // One line on the scores, one on the dates. Nothing here predicts a score.
  function summary(left) {
    const { listening, reading, target, exam } = about()
    const lines = []
    if (listening && reading) {
      const sum = listening + reading
      lines.push('Điểm gần nhất ' + sum + ' (Nghe ' + listening + ', Đọc ' + reading + ')' +
        (target ? target > sum ? ', còn ' + (target - sum) + ' điểm tới mục tiêu ' + target + '.' : ', đã đạt mục tiêu ' + target + '.' : '.'))
      if (sum < 550) lines.push('Bài học soạn cho mức từ 600 trở lên nên có thể khó với bạn. Bạn cứ học chậm, dùng Nghe chậm và bản dịch.')
    } else if (target) lines.push('Mục tiêu: ' + target + ' điểm.')
    if (left) lines.push('Học đều mỗi ngày thì xong 30 ngày vào ' + shown(ends(left)) + '.')
    if (exam && exam >= day()) {
      const late = left && ends(left) > exam
      lines.push('Còn ' + between(day(), exam) + ' ngày tới ngày thi ' + shown(exam) + '.' +
        (late ? ' Lộ trình xong sau ngày thi, nên học trước phần yếu nhất.' : ''))
    }
    return lines
  }

  function form(parent, done, label) {
    const saved = about()
    const box = add(parent, 'form', '', 'planForm')
    function field(name, control, value, settings = {}) {
      const row = add(box, 'label')
      add(row, 'span', name)
      const input = add(row, control)
      Object.assign(input, settings)
      return [input, () => value !== undefined && (input.value = value)]
    }
    function choose(name, value, rows) {
      const [select, set] = field(name, 'select', value)
      for (const [v, text] of rows) add(select, 'option', text).value = v
      set()
      return select
    }
    const score = { type: 'number', min: 5, max: 495, step: 5, inputMode: 'numeric', placeholder: 'Chưa thi thì bỏ trống' }
    const [listening, setListening] = field('Điểm Nghe gần nhất', 'input', saved.listening, score)
    const [reading, setReading] = field('Điểm Đọc gần nhất', 'input', saved.reading, score)
    setListening()
    setReading()
    const target = choose('Mục tiêu', saved.target ?? '', [['', 'Chưa chọn'], ...[650, 700, 750, 800, 850].map((x) => [x, x + ' điểm'])])
    const [exam, setExam] = field('Ngày thi', 'input', saved.exam, { type: 'date', min: day() })
    setExam()
    const minutes = choose('Mỗi ngày học', saved.minutes ?? 35, [[15, '15 phút, chia một bài làm hai ngày'], [35, '30–40 phút, xong một bài']])
    box.onsubmit = (event) => {
      event.preventDefault()
      const next = { minutes: Number(minutes.value) }
      if (listening.value) next.listening = Number(listening.value)
      if (reading.value) next.reading = Number(reading.value)
      if (target.value) next.target = Number(target.value)
      if (exam.value) next.exam = exam.value
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        notifyUser('Không lưu được trên thiết bị.')
      }
      done()
    }
    const save = add(box, 'button', label, 'primary')
    save.type = 'submit'
    return box
  }
  return { about, day, form, shown, short, summary }
})()
