// "Lộ trình TOEIC": an entry test, then one lesson a day, each built around one text.
// A day starts with old mistakes and ends with goals. A goal that was missed is done again alone.
// The build fills in courseUnits from assets/tutor/toeic. The device keeps the place, the chosen
// options and the IDs of wrong answers, never the sentences written or the recordings.
const course = (() => {
  const key = 'daylish.v8.course.' + profile
  const areas = { words: 'Từ vựng', grammar: 'Ngữ pháp', listening: 'Nghe', reading: 'Đọc hiểu' }
  const labels = { ...areas, typed: 'Gõ lại từ' }
  const levels = ['Cần xây nền', 'Đang lên', 'Khá', 'Vững']
  const waits = [1, 3, 7] // Days before a mistake comes back, each time it was right.
  const wordWaits = [1, 3, 7, 14, 30, 60] // Every learned word comes back, also when it was right.
  const dayWords = 30 // Enough for one day. More is offered, never required.
  const roundWords = 10
  const fewLeft = 10 // With this many words still due, a new lesson does not pile up.
  const own = Object.hasOwn
  const lessons = courseUnits.filter((unit) => unit.id !== 'test')
  const nameOf = (unit) => (unit.id === 'test' ? unit.title : 'Ngày ' + Number(unit.id) + ': ' + unit.title)
  const unitOf = (id) => courseUnits.find((unit) => unit.id === id)
  const audio = (clip) => 'audio/toeic/' + clip + '.mp3'
  const wide = matchMedia('(min-width: 1000px)') // As in course.css.
  const drafts = new Map() // Written sentences last until the page closes.
  let chosen = 'test'
  let part = null // Only these stages, for one goal or a short day.
  let leave = null

  // Every question by its ID, so that a wrong answer can come back in a later lesson.
  const questions = new Map()
  for (const unit of courseUnits.flatMap((unit) => (unit.more ? [unit, { ...unit.more, hard: true }] : [unit]))) {
    const { words = [], vocabulary = [], hard } = unit
    const put = (area, q, more) => questions.set(q.id, { kind: 'question', area, q, hard, ...more })
    words.forEach((word, i) => {
      // Two other meanings from the same lesson. The right one moves around.
      const options = [words[(i + 3) % words.length].vi, words[(i + 7) % words.length].vi]
      const answer = i % 3
      options.splice(answer, 0, word.vi)
      put('words', { id: word.id, q: word.en, options, answer }, { word })
    })
    for (const q of vocabulary) put('words', q)
    for (const topic of unit.grammar) for (const q of topic.questions) put('grammar', q)
    for (const [area, groups] of [['listening', unit.listening], ['reading', [unit.reading]]])
      for (const group of groups)
        // What was said stays hidden until the last question about it.
        for (const q of group.questions) put(area, q, { group, last: q === group.questions.at(-1) })
  }

  let memory = null
  function read() {
    if (memory) return memory
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      if (saved?.units && Array.isArray(saved.wrong)) {
        saved.wrong = saved.wrong.filter((id) => questions.has(id))
        saved.due = saved.due && typeof saved.due === 'object' ? saved.due : {}
        return (memory = saved)
      }
    } catch {}
    return (memory = { units: {}, wrong: [], due: {} })
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(read()))
    } catch {
      notifyUser('Không lưu được tiến độ trên thiết bị.')
    }
  }
  // A mistake comes back after 1, 3 and 7 days, and leaves the list after the third right answer.
  function miss(id, now) {
    const store = read()
    if (!store.wrong.includes(id)) store.wrong.push(id)
    store.due[id] = [0, plan.day(now ? 0 : waits[0])]
  }
  function hit(id) {
    const store = read()
    const step = (store.due[id]?.[0] ?? 0) + 1
    if (step < waits.length) return (store.due[id] = [step, plan.day(waits[step])])
    store.wrong = store.wrong.filter((x) => x !== id)
    delete store.due[id]
  }
  const dueNow = () => read().wrong.filter((id) => (read().due[id]?.[1] ?? '') <= plan.day())

  // Words of the cases in "Khám phá" have no question in a lesson.
  const caseWords = new Map(caseFiles.flatMap((file) => file.words).map((word) => [word.id, word]))
  // Where a word was met, in the order of the lessons.
  const sources = [
    ...lessons.map((unit) => [nameOf(unit).replace(': ', ' · '), unit.words ?? []]),
    ...caseFiles.map((file) => ['Khám phá · ' + file.title, file.words]),
  ]
  const sourceOf = new Map(sources.flatMap(([name, list]) => list.map((word) => [word.id, name])))
  const placeOf = (id) => sourceOf.get(id) ?? 'Từ điển · Từ bạn lưu'
  // Words saved in the dictionary share the schedule, as "my.<word>".
  function wordOf(id) {
    if (!id.startsWith('my.')) return questions.get(id)?.word ?? caseWords.get(id)
    const en = id.slice(3)
    const sense = favorites.includes(en) && own(words, en) && words[en].senses[savedSenses.get(en) ?? 0]
    return sense ? { en, senseIndex: savedSenses.get(en) ?? 0, vi: sense.meaning, example: sense.example, exampleVi: sense.translation } : undefined
  }
  // Learned words: { id: [times remembered in a row, next date, times forgotten] }.
  function learn(id) {
    const words = (read().words ??= {})
    if (!own(words, id)) words[id] = [0, plan.day(wordWaits[0]), 0]
  }
  function recall(id, known) {
    const words = (read().words ??= {})
    const [step, , lost] = words[id] ?? [0, '', 0]
    const now = known ? Math.min(step + 1, wordWaits.length - 1) : 0
    words[id] = [now, plan.day(wordWaits[now]), lost + (known ? 0 : 1)]
  }
  function learned() {
    const { units, words = {} } = read()
    const ids = new Set(Object.keys(words))
    // Words from before this schedule are due at once.
    for (const { picks } of Object.values(units)) for (const id of Object.keys(picks)) ids.add(id.replace(/^type\./, ''))
    const met = new Set([...ids].map((id) => (questions.get(id)?.word ?? caseWords.get(id))?.en))
    // A saved word that a lesson already taught is asked once.
    for (const word of favorites) if (!met.has(word)) ids.add('my.' + word)
    return [...ids].filter((id) => wordOf(id) && !(id.startsWith('my.') && met.has(id.slice(3)))).map((id) => {
      const [step, date, lost] = words[id] ?? [0, '', 0]
      return { id, step, date, lost }
    })
  }
  // A word on the list of mistakes is typed there, so it is not asked twice.
  const dueWords = () => learned().filter((x) => x.date <= plan.day() && !read().wrong.includes(x.id)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).map((x) => x.id)
  // Remembered after 1, 3 and 7 days, and at least once written without seeing it.
  const firm = ({ id, step }) => step >= 3 && (produced(id) || [2, 3].some((i) => skillHistory(id).scores[i]?.hits))
  const produced = (id) => Object.values(read().units).some(({ picks }) => own(picks, 'type.' + id) && picks['type.' + id] === questions.get(id)?.q.answer)
  const kept = () => learned().filter(firm).length
  // Words reviewed today, so that a long list is spread over several days.
  const reviewedToday = () => (read().today?.on === plan.day() ? read().today.count : 0)
  const leftToday = () => Math.min(dueWords().length, Math.max(0, dayWords - reviewedToday()))
  const dueTomorrow = () => learned().filter((x) => x.date <= plan.day(1) && !read().wrong.includes(x.id)).length
  const minutesFor = (count) => Math.max(1, Math.round(count / 5)) // About 12 seconds for each word.

  // Right answers of each area: { words: [right, total], ... }. The harder test questions are apart.
  function score(id, hard = false) {
    const { picks } = read().units[id]
    const found = {}
    for (const [question, pick] of Object.entries(picks)) {
      const typed = question.startsWith('type.')
      const item = questions.get(typed ? question.slice(5) : question)
      if (!item || Boolean(item.hard) !== hard) continue // A review answer, or a question that was removed.
      const row = (found[typed ? 'typed' : item.area] ??= [0, 0])
      row[0] += pick === item.q.answer
      row[1]++
    }
    return found
  }
  const rate = (row) => row[0] / row[1]
  // 0 to 3, from the entry test. The top one needs the harder questions.
  function levelOf(area) {
    if (!read().units.test?.done) return
    const row = score('test')[area]
    if (!row) return
    if (rate(row) < 0.7) return rate(row) < 0.5 ? 0 : 1
    const hard = score('test', true)[area]
    return hard && hard[0] === hard[1] ? 3 : 2
  }

  // What a day asks for: { name, stages, right, need, total, met }.
  function goalsOf(unit) {
    const place = read().units[unit.id]
    const picks = place?.picks ?? {}
    const rows = place ? score(unit.id) : {}
    const goals = []
    const put = (name, stages, right, need, total) =>
      goals.push({ name, stages, right, need, total, met: Boolean(place?.met?.includes(name)) || (total > 0 && right >= need) })
    if (unit.check) {
      const total = screensOf(unit, []).length
      put('Trả lời hết ' + total + ' câu', null, Object.values(rows).reduce((sum, row) => sum + row[1], 0), total, total)
      return goals
    }
    const review = place?.review ?? []
    if (review.length) put('Ôn câu sai', ['Ôn câu sai'], review.filter((id) => own(picks, 'again.' + id)).length, review.length, review.length)
    const enough = (name, area, total, share) => put(name, [name], rows[area]?.[0] ?? 0, Math.ceil(total * share), total)
    const count = (groups) => groups.reduce((sum, x) => sum + x.questions.length, 0)
    enough(areas.reading, 'reading', unit.reading.questions.length, 0.75)
    enough(areas.grammar, 'grammar', count(unit.grammar), 0.75)
    enough(areas.listening, 'listening', count(unit.listening), 0.75)
    enough(labels.typed, 'typed', unit.words.length, 0.8)
    const used = ['speak', ...unit.write.map((_, i) => 'write.' + i)]
    // Lessons finished before these were counted had them too.
    put('Nói và viết', ['Đọc to', 'Viết'], place?.done ? used.length : used.filter((x) => own(picks, x)).length, used.length, used.length)
    return goals
  }
  const unmet = (unit) => goalsOf(unit).filter((goal) => !goal.met)

  // Wrong listening answers that show the same habit.
  const common = new Set('about does from have here into just last left more much next some than that them then there they this time very want were what when where which will with your'.split(' '))
  const stems = (text) => (text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((x) => !common.has(x)).map((x) => x.slice(0, 4))
  function habit() {
    const found = { all: 0, echo: 0, ask: 0 }
    for (const { picks } of Object.values(read().units))
      for (const [id, pick] of Object.entries(picks)) {
        const item = questions.get(id)
        if (item?.area !== 'listening' || pick === item.q.answer) continue
        found.all++
        const { lines } = item.group
        const reply = /^Nghe /.test(item.q.q)
        const option = reply ? lines[pick + 1]?.[1] : item.q.options[pick]
        if (!option) continue
        const heard = new Set(stems(reply ? lines[0][1] : lines.map((x) => x[1]).join(' ')))
        if (stems(option).some((x) => heard.has(x))) found.echo++
        else if (reply && /^(who|when|where|why|what|how)/i.test(lines[0][1])) found.ask++
      }
    if (found.echo >= 3 && found.echo * 2 >= found.all)
      return found.echo + ' / ' + found.all + ' lần nghe sai, đáp án bạn chọn có từ vừa nghe thấy. Đáp án đúng thường nói lại ý bằng từ khác.'
    if (found.ask >= 2) return found.ask + ' lần nghe sai ở câu hỏi Who, When, Where, Why. Giữ từ để hỏi trong đầu rồi mới nghe đáp án.'
  }

  // The results as text for an AI tutor. The learner copies or saves it; the page sends nothing.
  function report() {
    const { units, wrong } = read()
    const known = plan.summary()
    const out = ['# Kết quả học TOEIC trên Daylish', '', 'Ngày xuất: ' + new Date().toLocaleDateString('vi-VN')]
    if (known.length) out.push('', ...known)
    const answers = (picks, again) =>
      Object.entries(picks).flatMap(([key, pick]) => {
        const [, before, id] = key.match(/^(again\.|type\.)?(.*)$/)
        const item = (before === 'again.') === again && questions.get(id)
        return item ? [{ ...item, pick, typed: before === 'type.' }] : []
      })
    for (const unit of courseUnits) {
      const place = units[unit.id]
      if (!place) continue
      out.push('', '## ' + nameOf(unit) + (place.done ? ' (đã xong)' : ' (đang học)'))
      const rows = score(unit.id)
      const hard = score(unit.id, true)
      for (const [area, label] of Object.entries(labels))
        if (rows[area]) out.push('- ' + label + ': đúng ' + rows[area].join('/') + (hard[area] ? ', câu khó ' + hard[area].join('/') : ''))
      const left = unit.id === 'test' ? [] : unmet(unit)
      if (left.length) out.push('- Mốc chưa đạt: ' + left.map((x) => x.name).join(', '))
      const review = answers(place.picks, true)
      if (review.length)
        out.push('- Ôn câu sai cũ: đúng ' + review.filter((x) => x.pick === x.q.answer).length + '/' + review.length)
      const missed = [...answers(place.picks, false), ...review].filter((x) => x.pick !== x.q.answer)
      if (missed.length) out.push('', '### Câu sai')
      for (const { area, q, word, group, pick, typed } of missed) {
        const heard = group?.lines
        out.push('', '- [' + areas[area] + ' · ' + q.id + '] ' + (word ? word.en + ' (' + word.example + ')' : q.q))
        if (heard) out.push('  Lời thoại: ' + heard.map((x) => x[1]).join(' / '))
        if (typed || pick < 0) out.push('  Gõ sai từ này · Nghĩa: ' + word.vi)
        else out.push('  Đã chọn: ' + (q.options[pick] ?? 'Chưa biết') + ' · Đáp án: ' + q.options[q.answer])
      }
    }
    const seen = habit()
    if (seen) out.push('', '## Lỗi lặp lại', seen)
    if (typeof listening !== 'undefined') out.push(...listening.report())
    if (typeof talk !== 'undefined') out.push(...talk.report())
    if (typeof cases !== 'undefined') out.push(...cases.report())
    const words = learned()
    if (words.length) {
      out.push('', '## Nhớ từ', '- Nhớ chắc: ' + kept() + '/' + words.length)
      const hard = words.filter((x) => x.lost > 1).map((x) => wordOf(x.id).en)
      if (hard.length) out.push('- Hay quên: ' + hard.join(', '))
    }
    out.push(...soundBook.report())
    out.push('', '## Còn cần ôn', wrong.length ? wrong.join(', ') : 'Không còn câu nào.')
    const written = [...drafts].filter(([, text]) => text.trim())
    if (written.length) {
      out.push('', '## Câu tự viết trong lần mở trang này')
      for (const [question, text] of written) out.push('- ' + question, '  ' + text.trim())
    }
    out.push('', 'Nhờ AI: tìm lỗi lặp lại, giải thích ngắn bằng tiếng Việt và đề xuất nội dung cho buổi học sau.')
    return out.join('\n')
  }
  // The entry test decides. Without it, the lower of the two scores the learner gave.
  function weakest() {
    if (!read().units.test?.done) {
      const { listening, reading } = plan.about()
      return listening && reading && listening !== reading ? (listening < reading ? 'listening' : 'reading') : undefined
    }
    const rows = Object.entries(score('test')).filter(([, [right, total]]) => right < total)
    return rows.sort(([, a], [, b]) => rate(a) - rate(b))[0]?.[0]
  }
  function toReview(count, skip) {
    const first = weakest()
    return dueNow()
      .filter((id) => !skip?.has(id))
      .map((id) => [questions.get(id).area === first ? 0 : 1, id])
      .sort((a, b) => a[0] - b[0])
      .slice(0, count)
      .map((x) => x[1])
  }

  // Words, then a text that uses them, its grammar, listening, and last what the learner produces.
  function screensOf(unit, review) {
    const of = (list, stage) => list.map((q) => ({ ...questions.get(q.id), stage, key: q.id }))
    const list = review.map((id) => {
      const item = questions.get(id)
      return { ...item, kind: item.word ? 'type' : 'question', stage: 'Ôn câu sai', key: 'again.' + id, again: true, last: true }
    })
    if (!unit) return list
    const more = unit.more ?? { grammar: [], listening: [] }
    const all = (rows) => rows.flatMap((x) => x.questions)
    list.push(...of([...(unit.words ?? unit.vocabulary), ...(more.vocabulary ?? [])], areas.words))
    const heard = of(all([...unit.listening, ...more.listening]), areas.listening)
    const text = of([...unit.reading.questions, ...(more.reading?.questions ?? [])], areas.reading)
    const grammar = [...unit.grammar, ...more.grammar].flatMap((topic) => [
      ...(topic.points ? [{ kind: 'note', topic, stage: areas.grammar }] : []),
      ...of(topic.questions, areas.grammar),
    ])
    if (isTest(unit)) return [...list, ...grammar, ...heard, ...text]
    list.push(...text, ...grammar, ...heard)
    for (const word of unit.words) list.push({ ...questions.get(word.id), kind: 'type', stage: labels.typed, key: 'type.' + word.id })
    list.push({ kind: 'speak', stage: 'Đọc to', key: 'speak' })
    unit.write.forEach((task, i) => list.push({ kind: 'write', task, stage: 'Viết', key: 'write.' + i }))
    return list
  }
  const isTest = (unit) => unit.id === 'test' || Boolean(unit.check)
  function begin(id) {
    const unit = unitOf(id)
    const mine = new Set(screensOf(unit, []).map((x) => x.q?.id))
    const before = read().units[id]
    read().units[id] = { at: 0, picks: {}, review: isTest(unit) ? [] : toReview(8, mine) }
    // Studying a day again keeps the goals that were reached.
    if (before?.met) read().units[id].met = before.met
    save()
  }

  const shortDay = ['Ôn câu sai', areas.reading]
  function choose(id, stages) {
    chosen = id
    part = stages ?? null
    const unit = unitOf(id)
    if (!unit) return
    if (!read().units[id]) begin(id)
    const { picks, review } = read().units[id]
    if (!part) return
    // A part that was finished starts again.
    const rows = screensOf(unit, review).filter((x) => part.includes(x.stage) && x.key)
    if (rows.every((x) => own(picks, x.key))) for (const x of rows) delete picks[x.key]
  }
  function open(id, stages) {
    choose(id, stages)
    openExtra('course')
  }

  function exportPanel(stage) {
    byId('extraTitle').textContent = 'Xuất kết quả cho AI'
    stage.className = 'course'
    const box = add(stage, 'div', '', 'coursePanel')
    add(box, 'p', 'Chép hoặc tải bản tóm tắt này rồi gửi cho AI. Trang không tự gửi đi đâu. Nếu có câu bạn tự viết, xem lại trước khi gửi.')
    const text = add(box, 'textarea')
    text.rows = 14
    text.readOnly = true
    text.value = report()
    text.setAttribute('aria-label', 'Bản tóm tắt kết quả')
    const row = add(box, 'div', '', 'choices')
    const status = add(box, 'p')
    status.setAttribute('role', 'status')
    action(row, 'Chép', async () => {
      try {
        await navigator.clipboard.writeText(text.value)
        status.textContent = '✓ Đã chép. Dán vào cuộc trò chuyện với AI.'
      } catch {
        text.focus()
        text.select()
        status.textContent = 'Chưa chép được. Nội dung đã được chọn, bạn bấm ' + modifier + ' C nhé.'
      }
    }, 'primary')
    action(row, 'Tải file .md', () => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(new Blob([text.value], { type: 'text/markdown' }))
      link.download = 'daylish-toeic-' + new Date().toISOString().slice(0, 10) + '.md'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
      status.textContent = '✓ Đã tạo file ' + link.download + '.'
    })
  }

  // Beside the title, so that it never moves while the content changes.
  function turnPages(back, forward, [before, after]) {
    extra.querySelector('.pageTurns')?.remove()
    if (!before) return
    const row = add(byId('extraTitle').parentNode, 'div', '', 'pageTurns')
    for (const [sign, label, letter, act] of [['←', before, 'arrowleft', back], ['→', after, 'arrowright', forward]]) {
      const control = action(row, '', act)
      control.disabled = !act
      control.dataset.key = letter
      control.setAttribute('aria-label', label)
      control.setAttribute('aria-keyshortcuts', letter === 'arrowleft' ? 'ArrowLeft' : 'ArrowRight')
      const name = add(control, 'span', label)
      if (letter === 'arrowleft') name.before(sign + ' ')
      else name.after(' ' + sign)
    }
  }
  const noTurns = () => turnPages(null, null, [])
  // Letters and arrows press the control that shows them. An empty box has no caret to move.
  function pressKeys(event) {
    if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const key = event.key.toLowerCase()
    if (event.target.matches('textarea, input') && !(/^arrow/.test(key) && !event.target.value)) return
    if (/^[1-9]$/.test(key)) return
    const control = extra.querySelector('[data-key="' + CSS.escape(key) + '"]')
    if (!control || control.disabled) return
    event.preventDefault()
    control.click()
  }

  courseStage = (stage, focus) => {
    noTurns()
    if (chosen === 'export') {
      exportPanel(stage)
      if (focus) stage.querySelector('.primary').focus()
      return
    }
    if (chosen === 'bank') return bank(stage)
    if (chosen === 'words') return review(stage)
    if (chosen === 'about' || chosen === 'map') {
      ;({ about, map })[chosen](stage)
      if (focus) stage.querySelector('input, .primary').focus()
      return
    }
    const unit = unitOf(chosen)
    const place = unit ? read().units[chosen] : { at: 0, picks: {}, review: toReview(10) }
    const screens = screensOf(unit, place.review).filter((x) => !part || part.includes(x.stage))
    const testing = unit ? isTest(unit) : false
    byId('extraTitle').textContent = !unit ? 'Ôn câu sai' : nameOf(unit)
    extra.addEventListener('close', () => { leave?.(); leave = null }, { once: true })

    const isDone = (x) => (x.kind === 'note' ? x.topic.questions.every((q) => own(place.picks, q.id)) : own(place.picks, x.key))
    // The entry test: after four misses in a row the area is clear, and the harder
    // questions are only for an area that went well.
    function skipped(x) {
      if (chosen !== 'test' || isDone(x)) return false
      const row = screens.filter((y) => y.area === x.area && isDone(y))
      if (row.length >= 4 && row.slice(-4).every((y) => place.picks[y.key] !== y.q.answer)) return true
      const base = row.filter((y) => !y.hard)
      return Boolean(x.hard && base.length && base.filter((y) => place.picks[y.key] === y.q.answer).length / base.length < 0.7)
    }
    const waiting = (x) => !isDone(x) && !skipped(x)
    const following = (from) => {
      const later = screens.findIndex((x, i) => i >= from && waiting(x))
      const any = later < 0 ? screens.findIndex(waiting) : later
      return any < 0 ? screens.length : any
    }
    // The stored place counts for the same list of screens only.
    let at = part ? following(0) : place.done ? screens.length : !unit || place.n === screens.length ? place.at : following(0)

    function go(next) {
      at = next
      if (unit) {
        if (!part) Object.assign(place, { at, n: screens.length })
        if (at >= screens.length) reach()
        save()
      }
      show()
      focusScreen()
    }
    // Goals stay reached, also when a part is done again.
    function reach() {
      if (chosen !== 'test') place.met = goalsOf(unit).filter((x) => x.met).map((x) => x.name)
      if (place.done || (part && !screensOf(unit, place.review).every(isDone))) return
      place.done = true
      place.on = plan.day()
      complete('toeic.' + chosen)
    }
    // Focus must stay inside the dialog, or its keys stop working.
    function focusScreen() {
      const target = ['.playClip, textarea, .typeWord', '.primary', 'h3'].map((x) => stage.querySelector(x)).find(Boolean)
      target.focus()
      extra.scrollTop = 0
    }
    const next = () => go(following(at + 1))
    // Looking back changes neither the answers nor the place to come back to.
    function look(screen) {
      at = screen
      show()
      focusScreen()
    }
    function practiseThis(parent, id) {
      action(parent, 'Luyện từ này', () => {
        leave?.()
        leave = null
        practise(stage, id, [id], () => {
          byId('extraTitle').textContent = !unit ? 'Ôn câu sai' : nameOf(unit)
          show()
          focusScreen()
        })
      })
    }
    function keyed(parent, label, letter, style = 'chip') {
      const control = action(parent, label, null, style)
      control.dataset.key = letter
      control.setAttribute('aria-keyshortcuts', letter.toUpperCase() + ' Alt+' + letter.toUpperCase())
      add(control, 'kbd', altName + ' ' + letter.toUpperCase())
      return control
    }

    function show() {
      stopReading()
      leave?.()
      leave = null
      stage.replaceChildren()
      stage.className = 'course'
      extra.onkeydown = pressKeys
      noTurns()
      const screen = screens[at]
      if (!screen) return finish()
      // A test shows no answers, so there is nothing to look at again.
      if (!testing) turnPages(at ? () => look(at - 1) : null, isDone(screen) && at + 1 < screens.length ? () => look(at + 1) : null, ['Câu trước', 'Câu sau'])
      const same = screens.filter((x) => x.stage === screen.stage && x.kind === screen.kind)
      const count = same.length > 1 ? (same.indexOf(screen) + 1) + ' / ' + same.length : ''
      rail(screen.stage, count)
      const title = add(stage, 'h3', screen.stage + (count && ' · ' + count))
      title.tabIndex = -1
      const track = add(stage, 'progress')
      track.max = screens.length
      track.value = at
      track.setAttribute('aria-label', 'Đã xong ' + at + ' trên ' + screens.length + ' phần')
      ;({ question, type, note, speak, write })[screen.kind](screen)
    }

    // On a wide screen this replaces the heading: what is done, where we are and what is left.
    function rail(current, count) {
      const names = [...new Set(screens.map((x) => x.stage))]
      const list = add(stage, 'ol', '', 'courseRail')
      list.setAttribute('aria-hidden', 'true')
      names.forEach((name, i) => {
        const item = add(list, 'li', name, i < names.indexOf(current) ? 'done' : '')
        if (name !== current) return
        item.className = 'now'
        if (count) add(item, 'span', count)
      })
    }
    // Two columns when they fit: what to read or hear, then what to do.
    function columns() {
      const split = add(stage, 'div', '', 'courseSplit')
      return [add(split, 'div'), add(split, 'div')]
    }

    function note({ topic }) {
      const [left, right] = columns()
      const box = add(left, 'div', '', 'coursePanel')
      add(box, 'h2', topic.title)
      const list = add(box, 'ul')
      for (const point of topic.points) highlight(add(list, 'li', point), topic.keys)
      const examples = add(right, 'div', '', 'coursePanel courseExamples')
      add(examples, 'span', 'Ví dụ', 'courseKind')
      for (const [en, vi] of topic.examples) {
        const line = highlight(add(examples, 'p', en, 'courseLine'), topic.keys)
        line.lang = 'en'
        clickable(line)
        add(examples, 'p', vi, 'muted')
      }
      action(right, 'Làm ' + topic.questions.length + ' câu', next, 'primary')
    }

    function passage(parent, group) {
      const box = add(parent, 'article', '', 'coursePanel')
      const lines = []
      // Some questions need facts from two texts, such as a bill and the email about it.
      for (const part of [group, group.second].filter(Boolean)) {
        if (part !== group) add(box, 'hr')
        for (const text of part.head) lines.push(add(box, 'b', text))
        for (const text of part.text) lines.push(add(box, 'p', text))
      }
      for (const line of lines) line.lang = 'en'
      return { box, lines }
    }
    function translation(parent, lines) {
      const more = add(parent, 'details')
      add(more, 'summary', 'Xem bản dịch')
      for (const line of lines) add(more, 'p', line)
    }
    function transcript(parent, group) {
      const keys = group.questions.flatMap((q) => q.keys ?? [])
      for (const [, en, vi] of group.lines) {
        const line = highlight(add(parent, 'p', en, 'courseLine'), keys)
        line.lang = 'en'
        clickable(line)
        add(parent, 'p', vi, 'muted')
      }
    }
    function player(parent, group) {
      const row = add(parent, 'div', '', 'choices')
      const text = () => group.lines.map((x) => x[1]).join(' ')
      bindReader(keyed(row, '▶ Nghe', 'r', 'playClip'), text, 1, audio(group.clip))
      if (testing) return
      bindReader(keyed(row, 'Nghe chậm', 's'), text, 0.8, audio(group.clip))
    }

    function question({ area, q, word, group, last, again, key: pickKey }) {
      const [left, side] = columns()
      const text = area === 'reading' ? passage(left, group) : null
      const box = add(text ? side : left, 'div', '', 'coursePanel')
      if (group) add(box, 'span', group.kind, 'courseKind')
      if (area === 'listening') player(box, group)
      const line = add(box, 'p', q.q, word ? 'courseWord' : 'courseAsk')
      // Only the instruction of the "Hỏi và đáp" items is Vietnamese.
      if (!/^Nghe /.test(q.q)) line.lang = 'en'
      if (word) {
        // The word may have an ending in the sentence: attach, attached.
        const used = word.example.match(new RegExp(word.en + '[a-z]*', 'i'))
        highlight(add(box, 'p', word.example, 'courseLine'), used).lang = 'en'
        const row = add(box, 'div', '', 'choices')
        bindReader(keyed(row, '▶ Nghe từ', 'r', 'playClip'), () => word.en, 1, audio(word.clip))
        bindReader(keyed(row, 'Nghe câu', 'e'), () => word.example, 1, audio(word.exampleClip))
      }
      const choices = add(side, 'div', '', 'choices courseChoices')
      const options = testing ? [...q.options, 'Chưa biết'] : q.options
      const buttons = options.map((label, i) => {
        const choice = action(choices, label, () => pick(i), 'chip choice')
        if (!word && label !== 'Chưa biết') choice.lang = 'en'
        choice.setAttribute('aria-keyshortcuts', i + 1 + ' Alt+' + (i + 1))
        add(choice, 'kbd', altName + ' ' + (i + 1))
        return choice
      })
      // Closed before going on: show the answer again.
      if (Object.hasOwn(place.picks, pickKey)) reveal(place.picks[pickKey])

      function pick(i) {
        place.picks[pickKey] = i
        if (word) learn(q.id)
        // The first day opens with the mistakes of the entry test, so those are due at once.
        if (i !== q.answer) miss(q.id, chosen === 'test')
        else if (again) hit(q.id)
        save()
        if (testing) return next()
        stopReading()
        reveal(i).focus()
      }
      function reveal(i) {
        const right = i === q.answer
        buttons.forEach((button, at) => {
          button.disabled = true
          if (at === q.answer) button.classList.add('right')
          else if (at === i) button.classList.add('wrong')
        })
        // Beside the options, so that neither they nor the next button move out of view.
        const reply = add(wide.matches && !text ? left : side, 'div', '', (right ? 'good' : 'miss') + ' courseReply')
        reply.setAttribute('role', 'status')
        add(reply, 'b', right ? '✓ Đúng rồi' : '✗ Chưa đúng. Đáp án: ' + q.options[q.answer])
        if (q.why) highlight(add(reply, 'p', q.why), q.keys)
        if (area === 'grammar' || (area === 'words' && !word)) line.textContent = q.q.replace('___', q.options[q.answer])
        if (area === 'grammar' || (area === 'words' && !word)) highlight(line, q.keys)
        if (word || q.vi) add(reply, 'p', word ? word.exampleVi : q.vi)
        if (word) {
          clickable(box.querySelector('.courseLine'))
          practiseThis(box.querySelector('.choices'), word.id)
        }
        else if (line.lang) clickable(line)
        if (area === 'listening' && last) transcript(reply, group)
        if (area === 'reading') {
          for (const x of text.lines) clickable(highlight(x, q.keys))
          if (last) translation(text.box, [...group.vi, ...(group.second?.vi ?? [])])
        }
        return action(side, 'Tiếp tục', next, 'primary')
      }
    }

    // The word is typed from its meaning. Hearing it would give it away, so that comes after.
    function type({ q, word, again, key: pickKey }) {
      const [left, side] = columns()
      const box = add(left, 'div', '', 'coursePanel')
      add(box, 'span', 'Từ tiếng Anh nào có nghĩa này?', 'courseKind')
      add(box, 'p', word.vi, 'courseWord')
      const used = word.example.match(new RegExp('\\b' + word.en + '[a-z]*', 'i'))[0]
      const line = add(box, 'p', word.example.replace(used, '_____'), 'courseLine')
      line.lang = 'en'
      add(box, 'p', word.exampleVi, 'muted')
      const form = add(side, 'form', '', 'coursePanel')
      const label = add(form, 'label', 'Bắt đầu bằng “' + word.en[0] + '”, ' + word.en.replace(/ /g, '').length + ' chữ cái' + (word.en.includes(' ') ? ', ' + word.en.split(' ').length + ' từ' : ''))
      const input = add(form, 'input', '', 'typeWord')
      input.id = 'typeWord'
      label.htmlFor = input.id
      Object.assign(input, { autocomplete: 'off', autocapitalize: 'off', spellcheck: false, lang: 'en' })
      const check = add(form, 'button', 'Kiểm tra', 'primary')
      check.type = 'submit'
      add(check, 'kbd', 'Enter')
      const plain = (text) => text.toLowerCase().trim().replace(/\s+/g, ' ')
      form.onsubmit = (event) => {
        event.preventDefault()
        if (own(place.picks, pickKey) || !input.value.trim()) return input.focus()
        const right = [word.en, used].some((x) => plain(x) === plain(input.value))
        place.picks[pickKey] = right ? q.answer : -1
        learn(q.id)
        if (!right) miss(q.id)
        else if (again) hit(q.id)
        save()
        reveal(right).focus()
      }
      if (own(place.picks, pickKey)) reveal(place.picks[pickKey] === q.answer)

      function reveal(right) {
        input.readOnly = true
        input.classList.add(right ? 'right' : 'wrong')
        check.hidden = true
        const reply = add(side, 'div', '', (right ? 'good' : 'miss') + ' courseReply')
        reply.setAttribute('role', 'status')
        add(reply, 'b', right ? '✓ Đúng rồi' : '✗ Chưa đúng. Từ đúng: ' + word.en)
        line.textContent = word.example
        highlight(line, [used])
        clickable(line)
        const row = add(reply, 'div', '', 'choices')
        bindReader(keyed(row, '▶ Nghe từ', 'r'), () => word.en, 1, audio(word.clip))
        bindReader(keyed(row, 'Nghe câu', 'e'), () => word.example, 1, audio(word.exampleClip))
        practiseThis(row, word.id)
        return action(side, 'Tiếp tục', next, 'primary')
      }
    }

    // These have no right or wrong, only done.
    function did(name) {
      place.picks[name] = 1
      next()
    }
    function speak() {
      const box = add(stage, 'div')
      leave = readAloud(box, { lines: unit.speak, done: () => did('speak') })
    }

    function write({ task, key: pickKey }) {
      leave = writing(...columns(), task, () => did(pickKey))
    }

    function finish() {
      const [left, right] = columns()
      const box = add(left, 'div', '', 'coursePanel')
      const rest = unit && !place.done
      const title = add(box, 'h3', !unit ? 'Xong lượt ôn' : rest ? 'Xong phần này' : 'Xong ' + (chosen === 'test' ? 'bài kiểm tra' : 'ngày ' + Number(unit.id)))
      title.tabIndex = -1
      const missed = unit
        ? Object.keys(place.picks).filter((id) => questions.has(id) && place.picks[id] !== questions.get(id).q.answer)
        : []
      const row = () => add(left, 'div', '', 'choices')
      if (!unit) {
        const correct = screens.filter((x) => place.picks[x.key] === x.q.answer).length
        add(box, 'p', screens.length ? 'Đúng ' + correct + ' / ' + screens.length + ' câu.' : 'Hôm nay không có câu nào đến hạn.')
        add(box, 'p', 'Câu đúng sẽ quay lại thưa dần, câu sai quay lại vào ngày mai.', 'muted')
        action(left, 'Về trang chủ', () => extra.close(), 'primary')
      } else if (testing) testResult(box, left, row)
      else dayResult(box, left, row, rest)
      if (!missed.length) return
      add(right, 'h3', 'Xem lại ' + missed.length + ' câu sai')
      for (const id of missed) {
        const { q, word, group } = questions.get(id)
        const item = add(right, 'details', '', 'courseMissed')
        add(item, 'summary', group?.lines && /^Nghe /.test(q.q) ? group.lines[0][1] : q.q)
        add(item, 'b', 'Đáp án: ' + q.options[q.answer])
        if (q.why) highlight(add(item, 'p', q.why), q.keys)
        if (word || q.vi) add(item, 'p', word ? word.example + ' ' + word.exampleVi : q.vi)
        if (group?.lines) {
          const row = add(item, 'div', '', 'choices')
          bindReader(action(row, '▶ Nghe lại', null), () => group.lines.map((x) => x[1]).join(' '), 1, audio(group.clip))
          transcript(item, group)
        }
      }
    }
    function scores(box, rows, note = () => '') {
      const list = add(box, 'div', '', 'courseScore')
      for (const [area, label] of Object.entries(areas)) {
        if (!rows[area]) continue
        const [good, total] = rows[area]
        const item = add(list, 'div')
        add(item, 'span', label)
        const bar = add(item, 'progress')
        bar.max = total
        bar.value = good
        bar.setAttribute('aria-label', label)
        add(item, 'b', good + ' / ' + total)
        const more = note(area)
        if (more) add(item, 'small', more)
      }
    }
    function testResult(box, left, row) {
      const rows = score(chosen)
      const first = chosen === 'test'
      const hard = score(chosen, true)
      const start = !first && read().units.test?.done ? score('test') : {}
      scores(box, rows, (area) => {
        if (first) return 'Mức: ' + levels[levelOf(area)] + (hard[area] ? ' · câu khó ' + hard[area].join(' / ') : '')
        return start[area] ? 'Đầu vào: ' + Math.round(rate(start[area]) * 100) + '% · Giờ: ' + Math.round(rate(rows[area]) * 100) + '%' : ''
      })
      const weak = first && weakest()
      if (weak) add(box, 'p', 'Nên ôn trước: ' + areas[weak] + '. Ngày học kế tiếp mở đầu bằng những câu bạn làm sai, ưu tiên phần này.')
      const seen = habit()
      if (seen) add(box, 'p', seen)
      add(box, 'p', first ? 'Đây là bài ngắn để chọn chỗ cần ôn, không phải điểm TOEIC.' : 'Hai bài kiểm tra có câu hỏi khác nhau, nên phần trăm chỉ để tham khảo.', 'muted')
      if (first) for (const line of plan.summary(daysLeft())) add(box, 'p', line)
      const lesson = nextLesson()
      // Below 60 percent, the day that went worst in that area comes first.
      const redo = first ? [] : Object.keys(rows).filter((area) => rate(rows[area]) < 0.6 && area !== 'words').flatMap((area) => {
        const days = lessons.filter((x) => !x.check && read().units[x.id]?.done && score(x.id)[area])
        const day = days.sort((a, b) => rate(score(a.id)[area]) - rate(score(b.id)[area]))[0]
        return day ? [[area, day]] : []
      })
      if (redo.length) add(box, 'p', 'Phần dưới 60% nên ôn lại trước khi học tiếp.')
      else if (!first) add(box, 'p', 'Không có phần nào dưới 60%. Bạn học tiếp được.')
      if (lesson) action(left, 'Vào ' + nameOf(lesson).replace('Ngày', 'ngày'), () => switchTo(lesson.id), 'primary')
      else action(left, 'Về trang chủ', () => extra.close(), 'primary')
      const more = row()
      for (const [area, day] of redo) action(more, 'Ôn ' + areas[area] + ' · ngày ' + Number(day.id), () => switchTo(day.id, [areas[area]]))
      links(more, 'Làm lại bài kiểm tra')
    }
    function dayResult(box, left, row, rest) {
      goalList(box, unit)
      const missing = unmet(unit)
      const later = nextLesson()
      if (rest) {
        add(box, 'p', 'Phần còn lại đợi bạn, học tiếp hôm nay hay ngày mai đều được.')
        action(left, 'Học tiếp phần còn lại', () => switchTo(chosen), 'primary')
        return action(row(), 'Dừng ở đây', () => extra.close())
      }
      add(box, 'p', missing.length ? 'Còn ' + missing.length + ' mốc. Bạn chỉ cần làm lại phần đó.' : '✓ Bạn đã đạt mọi mốc của ngày này.')
      const more = row()
      missing.forEach((goal, i) => {
        const redo = action(left, 'Làm lại ' + goal.name, () => switchTo(chosen, goal.stages), i ? 'chip' : 'primary')
        if (i) more.append(redo)
        else left.insertBefore(redo, more)
      })
      if (!missing.length) left.insertBefore(action(left, 'Về trang chủ', () => extra.close(), 'primary'), more)
      if (later) action(more, 'Sang ngày ' + Number(later.id), () => switchTo(later.id))
      links(more, 'Học lại cả ngày')
    }
    function links(row, again) {
      action(row, 'Bản đồ 30 ngày', () => switchTo('map'))
      action(row, again, () => {
        begin(chosen)
        switchTo(chosen)
      })
      action(row, 'Xuất cho AI', () => switchTo('export'))
    }
    function switchTo(id, stages) {
      stopReading()
      leave?.()
      leave = null
      change(stage, id, stages)
    }
    // Last, because the first screen can use anything above.
    show()
    if (focus) focusScreen()
  }

  function change(stage, id, stages) {
    choose(id, stages)
    stage.replaceChildren()
    courseStage(stage, true)
  }
  const nextLesson = () => lessons.find((unit) => !read().units[unit.id]?.done)
  const daysLeft = () => planDays.length - lessons.filter((unit) => read().units[unit.id]?.done).length

  function goalList(parent, unit, brief = false) {
    const list = add(parent, 'ul', '', 'goalList')
    for (const { name, right, need, total, met } of goalsOf(unit)) {
      const item = add(list, 'li', '', met ? 'met' : '')
      add(item, 'span', (met ? '✓ ' : '○ ') + name)
      // Speaking, writing and review only need doing.
      const count = right + ' / ' + total + (met || need === total ? '' : ' · cần ' + need)
      if (!brief) add(item, 'small', count)
      else if (!met && right) add(item, 'small', right + ' / ' + need)
    }
    return list
  }

  // First step of the way in: what the learner knows about their own level and time.
  function about(stage) {
    byId('extraTitle').textContent = 'Lộ trình 30 ngày'
    stage.className = 'course courseAbout'
    const split = add(stage, 'div', '', 'courseSplit')
    const box = add(split, 'div', '', 'coursePanel')
    add(box, 'h3', 'Vài điều về bạn')
    const tested = read().units.test?.done
    const go = () => change(stage, tested ? 'map' : 'test')
    plan.form(box, go, tested ? 'Lưu' : 'Vào bài kiểm tra')
    if (!tested) action(add(box, 'div', '', 'choices'), 'Bỏ qua bước này', go)
    const how = add(split, 'div', '', 'coursePanel')
    add(how, 'h3', 'Lộ trình hoạt động thế nào?')
    const list = add(how, 'ol')
    for (const text of [
      'Bài kiểm tra ngắn tìm phần yếu nhất và lỗi bạn hay lặp lại.',
      'Mỗi ngày xoay quanh một bài đọc: học từ, đọc, ngữ pháp, nghe, rồi tự gõ từ, nói và viết.',
      'Mỗi phần có một mốc. Phần nào chưa đạt thì chỉ làm lại phần đó.',
      'Câu sai quay lại sau 1, 3 và 7 ngày. Từ đã học quay lại thưa dần tới 60 ngày.',
      'Cuối mỗi tuần có bài kiểm tra ngắn để so với lúc bắt đầu.',
    ]) add(list, 'li', text)
    add(how, 'p', 'Kết quả bài kiểm tra được ưu tiên hơn điểm bạn nhập. Mọi thứ chỉ lưu trên máy này.', 'muted')
  }

  // One sentence with Nano's opinion, also used by cases.js. Returns what to call on leaving.
  function writing(left, right, task, forth) {
    const ask = add(left, 'div', '', 'coursePanel')
    const line = add(ask, 'p', task.question, 'courseAsk')
    line.lang = 'en'
    add(ask, 'p', task.vi, 'muted')
    add(ask, 'p', task.hint)
    const box = add(right, 'div', '', 'coursePanel')
    const input = add(box, 'textarea')
    input.rows = 2
    input.maxLength = 300
    input.lang = 'en'
    input.spellcheck = false
    input.setAttribute('aria-label', 'Câu trả lời bằng tiếng Anh')
    input.placeholder = 'Viết một câu tiếng Anh…'
    input.value = drafts.get(task.question) ?? ''
    const row = add(box, 'div', '', 'choices')
    const reply = add(right, 'div', '', 'courseReply')
    reply.setAttribute('role', 'status')
    const sample = add(ask, 'details')
    add(sample, 'summary', 'Xem câu mẫu')
    add(sample, 'p', task.sample).lang = 'en'
    const forward = action(right, 'Tiếp tục', forth, 'primary')
    add(forward, 'kbd', modifier + ' Enter')
    const hasNano = typeof readSentence === 'function'
    let asked = null
    const drop = () => {
      asked?.abort()
      asked = null
      reply.replaceChildren()
    }
    input.oninput = () => {
      drafts.set(task.question, input.value)
      drop()
    }
    input.onkeydown = (event) => {
      if (event.isComposing || event.key !== 'Enter' || event.shiftKey || event.altKey) return
      event.preventDefault()
      if (event.repeat) return
      if (event.ctrlKey || event.metaKey) forth()
      else if (hasNano) check()
      else sample.open = true
    }
    if (!hasNano) return drop
    const ready = () => nanoStart.hidden || nanoBox.dataset.state === 'on'
    const nanoCheck = action(row, ready() ? 'Nano xem câu này' : nanoStart.textContent + ' và xem câu này', () => check())
    add(nanoCheck, 'kbd', 'Enter')
    add(box, 'small', 'Nano là bản thử, có thể sửa sai hoặc bỏ sót. Nhận xét không tính điểm và câu của bạn không rời khỏi máy.', 'muted')

    async function check() {
      const said = input.value.trim()
      drop()
      if (!nanoGrade.hasLetters(said)) return add(reply, 'p', 'Bạn viết một câu trước nhé.')
      if (!nanoGrade.isEnglish(said)) return add(reply, 'p', 'Bạn thử viết bằng tiếng Anh nhé.')
      const mine = (asked = new AbortController())
      const status = add(reply, 'p', 'Nano đang đọc câu của bạn…')
      let response
      const timer = setInterval(() => {
        status.textContent = engine ? 'Nano đang đọc câu của bạn…' : nanoText.textContent
      }, 300)
      try {
        if (!engine) {
          if (!nanoStart.hidden) startNano()
          await opening
        }
        if (asked !== mine) return
        if (!engine) throw Error('Nano is not open')
        response = await readSentence(engine, said, task, mine.signal)
      } catch (error) {
        if (asked !== mine) return
        console.warn(error)
        status.textContent = 'Nano chưa xem được câu này. Bạn so với câu mẫu rồi học tiếp nhé.'
        return
      } finally {
        clearInterval(timer)
      }
      if (asked !== mine) return
      nanoCheck.firstChild.textContent = 'Nano xem câu này'
      reply.replaceChildren()
      const { kind, answer, edits = [] } = response
      const box = add(reply, 'div', '', { correct: 'good', repair: 'miss' }[kind] ?? 'unsure')
      add(box, 'b', {
        correct: '✓ Nano chưa thấy lỗi. Bạn so thêm với câu mẫu nhé.',
        time: 'Kiểm tra lại thì của động từ. Câu hỏi: ' + { past: 'việc đã xảy ra', habit: 'việc thường làm', future: 'việc sắp làm' }[task.time] + '.',
        unrelated: 'Câu có thể chưa trả lời đúng câu hỏi. Bạn đọc lại câu hỏi nhé.',
        repair: 'Nano gợi ý sửa:',
      }[kind] ?? 'Nano chưa chắc về câu này. Bạn so với câu mẫu nhé.')
      if (answer && kind !== 'correct' && answer !== said) add(box, 'p', answer, 'courseLine').lang = 'en'
      for (const edit of edits) highlight(add(box, 'p', edit.title + ' · ' + edit.reason), [edit.title])
      const wrong = action(reply, 'Nano chấm sai?', () => {
        reportText = ['Câu hỏi: ' + task.question, 'Câu của tôi: ' + said, 'Nano: ' + kind + (answer ? ' · ' + answer : ''), 'Theo tôi phải là: '].join('\n')
        wrong.remove()
        const form = add(reply, 'div')
        reportNano(form)
        form.querySelector('textarea').focus()
      })
    }
    return drop
  }

  const drills = ['Chọn nghĩa', 'Nghe và chọn nghĩa', 'Tự gõ từ', 'Điền từ', 'Đặt câu', 'Phát âm']
  const speaking = drills.indexOf('Phát âm')
  // Keep the schedule independent of the evidence for each skill and dictionary sense.
  function skillKey(id) {
    return id.startsWith('my.') ? id + ':' + (savedSenses.get(id.slice(3)) ?? 0) : id
  }
  function skillHistory(id) {
    return read().wordSkills?.[skillKey(id)] ?? { scores: [], turn: 0 }
  }
  function recordSkill(id, index, right, measured) {
    const data = skillHistory(id)
    const skills = read().wordSkills ??= {}
    skills[skillKey(id)] = data
    if (!measured) {
      data.skipped = index
      return
    }
    delete data.skipped
    const score = data.scores[index] ??= { hits: 0, tries: 0, recent: [] }
    score.tries++
    if (right) score.hits++
    score.recent = [...score.recent.slice(-4), right]
    score.last = ++data.turn
    data.streak = data.previous === index ? data.streak + 1 : 1
    data.previous = index
  }
  function recommendations(id, step) {
    const data = skillHistory(id)
    const choices = drills.map((_, index) => {
      const score = data.scores[index]
      const recent = score?.recent ?? []
      const misses = recent.filter(hit => !hit).length
      return { index, last: score?.last ?? 0, misses, rate: misses / (recent.length || 1) }
    })
    const weak = choices.filter(x => x.misses).sort((a, b) => b.rate - a.rate || a.last - b.last)
    const available = x => x.index !== data.skipped && (data.streak < 2 || x.index !== data.previous)
    const oldest = choices.filter(available).sort((a, b) => a.last - b.last)
    // A recent miss gets another chance. Interleave untouched and older skills.
    const retry = weak.find(x => available(x) && !data.scores[x.index].recent.at(-1))
    const revisit = weak.find(x => available(x) && data.turn - x.last >= 2)
    let next = Math.min(step, 4)
    if (data.turn || data.skipped != null) {
      const priority = retry ?? (data.turn % 2 === 0 ? revisit : null)
      next = (priority ?? oldest[0]).index
    }
    return { next, weak: weak[0]?.index, scores: data.scores }
  }
  // A word typed at the end of its lesson starts with typing. The others are recognised first.
  const skillPath = (id) => (questions.has(id) ? [2, 1, 3, 4] : [0, 2, 1, 3, 4])
  function dueSkill(id, step) {
    const { next, weak } = recommendations(id, step)
    return skillPath(id)[step] ?? weak ?? next
  }
  const pronunciation = en => own(words, en) && words[en].ipa ? '/' + words[en].ipa + '/' : ''
  // Keep navigation local to this open bank, separate from the saved study record.
  function bank(stage, view = { query: '', filter: 0, limit: 25, scroll: 0 }) {
    stopReading()
    noTurns()
    extra.onkeydown = null
    activityParent = view.parent ?? null
    stage.replaceChildren()
    stage.className = 'course memoryBank'
    byId('extraTitle').textContent = 'Kho từ của tôi'
    const order = [...sources.map(([name]) => name), placeOf('')]
    const rows = learned().sort((a, b) => order.indexOf(placeOf(a.id)) - order.indexOf(placeOf(b.id)))
    const due = new Set(dueWords())
    const needsWork = x => (x.lost && !x.step) || recommendations(x.id, x.step).weak != null
    const weak = rows.filter(needsWork)
    const panel = add(stage, 'div', '', 'coursePanel')
    add(panel, 'strong', rows.length + ' từ  ·  ' + due.size + ' đến hạn  ·  ' + kept() + ' nhớ chắc')
    if (!rows.length) add(panel, 'p', 'Hôm nay không có từ nào cần ôn. Từ bạn học trong bài và từ bạn lưu trong từ điển sẽ xuất hiện ở đây.')
    const controls = add(panel, 'div', '', 'choices')
    function leaveTo(id, open, skill) {
      Object.assign(view, { scroll: extra.scrollTop, id, skill, expanded: open, focus: document.activeElement.textContent, parent: activityParent })
    }
    function run(items, practice, id, open) {
      leaveTo(id, open)
      remember(stage, items.slice(0, roundWords).map(x => x.id), practice, view)
    }
    const today = Math.min(due.size, roundWords)
    if (due.size) action(controls, 'Ôn ngay · ' + today + ' từ', () => {
      const byId = new Map(rows.map(x => [x.id, x]))
      run([...due].map(id => byId.get(id)), false)
    }, 'primary')
    if (rows.length) action(controls, 'Luyện nhanh', () => run(rows.slice().sort((a, b) => a.step - b.step), true))
    if (weak.length) action(controls, 'Luyện từ sai', () => run(weak, true))
    action(controls, 'Tra và lưu từ', () => {
      view.scroll = extra.scrollTop
      view.parent = activityParent
      view.focus = 'Tra và lưu từ'
      view.id = null
      book.addEventListener('close', () => {
        if (stage.isConnected && extra.open) bank(stage, view)
      }, { once: true })
      lookup()
    })
    if (!rows.length) return controls.firstChild.focus()
    const search = add(stage, 'input')
    search.type = 'search'
    search.placeholder = 'Tìm từ hoặc nghĩa  ·  /'
    search.setAttribute('aria-label', 'Tìm từ hoặc nghĩa')
    search.setAttribute('aria-keyshortcuts', '/')
    search.value = view.query
    extra.onkeydown = e => {
      if (e.key === '/' && e.target !== search && !e.isComposing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        search.focus()
      }
    }
    const filters = [
      ['Tất cả', () => true], ['Đến hạn', x => due.has(x.id)],
      ['Cần luyện', needsWork], ['Nhớ chắc', firm],
    ]
    const bar = add(stage, 'div', '', 'bankTabs')
    const tabs = filters.map(([name], i) => action(bar, name, () => {
      view.filter = i
      renderWords()
    }))
    const places = order.filter(name => rows.some(x => placeOf(x.id) === name))
    const pick = add(stage, 'select')
    pick.setAttribute('aria-label', 'Chọn bài')
    for (const name of ['Mọi bài', ...places]) add(pick, 'option', name).value = name
    pick.value = places.includes(view.place) ? view.place : 'Mọi bài'
    pick.onchange = () => renderWords()
    const count = add(stage, 'small', '', 'muted')
    count.setAttribute('role', 'status')
    const list = add(stage, 'div', '', 'bankList')
    const entries = rows.map(row => ({ ...row, ...wordOf(row.id) }))
    function renderWords(limit = 25) {
      view.limit = limit
      view.query = search.value
      view.place = pick.value
      list.replaceChildren()
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(view.filter === i)))
      const query = view.query.trim().toLowerCase()
      const matches = entries.filter(x => (pick.selectedIndex === 0 || placeOf(x.id) === pick.value) && filters[view.filter][1](x) && (x.en + ' ' + x.vi).toLowerCase().includes(query))
      count.textContent = matches.length + ' / ' + rows.length + ' từ'
      if (!matches.length) {
        add(list, 'p', 'Không tìm thấy từ phù hợp.')
        action(list, 'Xóa bộ lọc', () => {
          search.value = ''
          view.filter = 0
          pick.selectedIndex = 0
          renderWords()
          search.focus()
        })
      }
      const practiceAt = (x, skill, open) => {
        leaveTo(x.id, open, skill)
        practise(stage, x.id, matches.map(y => y.id), id => {
          // Return to the word on screen, which may be another one than where this began.
          if (id !== view.id) Object.assign(view, { id, skill: undefined, limit: Math.max(view.limit, matches.findIndex(y => y.id === id) + 1) })
          bank(stage, view)
        }, skill)
      }
      let place
      for (const x of matches.slice(0, limit)) {
        if (placeOf(x.id) !== place) {
          place = placeOf(x.id)
          const title = add(list, 'h3', place)
          add(title, 'span', matches.filter(y => placeOf(y.id) === place).length + ' từ')
        }
        const item = add(list, 'article')
        item.dataset.word = x.id
        const detail = add(item, 'details')
        const title = add(detail, 'summary')
        add(title, 'strong', x.en).lang = 'en'
        add(title, 'span', ' ' + pronunciation(x.en), 'muted')
        add(title, 'div', x.vi)
        const when = due.has(x.id) ? 'Đến hạn' : read().wrong.includes(x.id) ? 'Ôn trong câu sai' : x.date.split('-').reverse().join('/')
        const status = add(title, 'small', '', 'muted')
        const { scores, weak } = recommendations(x.id, x.step)
        const next = dueSkill(x.id, x.step)
        const steps = add(status, 'span', '', 'wordSteps')
        steps.setAttribute('role', 'img')
        steps.setAttribute('aria-label', 'Đã nhớ ' + x.step + ' trên 5 bậc')
        for (let i = 0; i < 5; i++) add(steps, 'i', '', i < x.step ? 'done' : '')
        add(status, 'span', when + ' · ' + (weak == null ? 'Tiếp theo' : 'Cần luyện') + ' · ' + drills[weak ?? next])
        const path = add(detail, 'div', '', 'skillProfile')
        if (weak != null) action(path, 'Luyện điểm yếu · ' + drills[weak], () => practiceAt(x, weak, true), 'primary')
        add(path, 'b', 'Kết quả từng kỹ năng')
        add(path, 'small', 'Số lần đúng / số lần thử. Chọn một kỹ năng để luyện riêng, không đổi lịch.')
        drills.forEach((skill, i) => {
          const score = scores[i]
          const button = action(path, '', () => practiceAt(x, i, true), 'skillPractice')
          button.dataset.skill = i
          const name = add(button, 'span', skill + (i === 4 || i === speaking ? ' (tự chấm)' : ''))
          if (i === weak) add(name, 'small', 'Ưu tiên luyện')
          const result = score ? score.hits + '/' + score.tries : 'Chưa thử'
          add(button, 'span', result)
          const track = add(button, 'span', '', 'skillTrack')
          track.setAttribute('aria-hidden', 'true')
          if (score) add(track, 'span').style.width = (score.hits / score.tries * 100) + '%'
        })
        add(path, 'small', 'Lượt ôn tới · ' + drills[next])
        add(path, 'small', 'Lịch ôn: ' + skillPath(x.id).map((i, at) => 'ngày ' + wordWaits.slice(0, at + 1).reduce((a, b) => a + b) + ' ' + drills[i].toLowerCase()).join(' → ') + ' → kỹ năng yếu nhất.')
        add(detail, 'small', 'Đã quên ' + x.lost + ' lần')
        if (x.example) add(detail, 'p', x.example).lang = 'en'
        if (x.exampleVi) add(detail, 'p', x.exampleVi)
        const actions = add(item, 'div', '', 'bankActions')
        bindReader(action(actions, '▶ Nghe', null), () => x.en, 1, x.clip && audio(x.clip))
        if (due.has(x.id)) action(actions, 'Ôn từ này', () => run([x], false, x.id, detail.open))
        action(actions, 'Luyện từ này', () => practiceAt(x, undefined, detail.open), 'chip practiseWord')
      }
      if (matches.length > limit) action(list, 'Xem thêm', () => {
        renderWords(limit + 25)
        list.querySelectorAll('article')[limit].querySelector('summary').focus()
      })
    }
    search.oninput = () => renderWords()
    renderWords(view.limit)
    const item = [...list.children].find(x => x.dataset.word && x.dataset.word === view.id)
    if (item) item.querySelector('details').open = view.expanded
    const target = [...item?.querySelectorAll('.bankActions button') ?? []].find(x => x.textContent === view.focus) ??
      item?.querySelector('[data-skill="' + view.skill + '"]') ??
      item?.querySelector('.bankActions button:last-child') ?? (view.id ? tabs[view.filter] :
      [...controls.children].find(x => x.textContent === view.focus) ?? controls.firstChild)
    target.focus({ preventScroll: true })
    extra.scrollTop = view.scroll
    target.scrollIntoView({ block: 'nearest' })
  }

  function compareSpelling(parent, typed, expected) {
    let start = 0
    let end = 0
    while (start < typed.length && typed[start] === expected[start]) start++
    while (end < Math.min(typed.length, expected.length) - start && typed.at(-end - 1) === expected.at(-end - 1)) end++
    for (const [label, value] of [['Bạn viết', typed], ['Đáp án', expected]]) {
      const line = add(parent, 'p', label + ' · ' + value.slice(0, start))
      add(line, 'mark', value.slice(start, value.length - end) || '＿')
      line.append(value.slice(value.length - end))
    }
    const diff = typed.slice(start, typed.length - end)
    if (typed.length === expected.length && diff.length === 2 && diff[1] + diff[0] === expected.slice(start, start + 2))
      add(parent, 'p', 'Hai chữ này bị đảo vị trí. Thử viết lại theo thứ tự ' + diff[1] + ' rồi ' + diff[0] + '.')
  }

  function recallEntry(parent, word, listen) {
    const card = add(parent, 'div', '', 'recallEntry')
    const data = own(words, word.en) ? words[word.en] : null
    const heading = dictionaryHeading(card, word.en, data ?? {}, 'courseWord')
    const tools = add(heading, 'div', '', 'tools')
    listen(tools, '▶ Nghe từ', 'r', word.en, word.clip)
    // Keep a lesson's wording when the dictionary has a different sense or example.
    const index = word.senseIndex ?? data?.senses.findIndex(s => s.meaning === word.vi)
    const base = data?.senses[index]
    function reveal() {
      let active = base ? index : 0
      if (data || canOpen(word.en)) {
        action(tools, 'Từ điển', () => lookup(word.en, active))
      }
      const selected = {
        ...base, part: base?.part ?? word.part ?? '', meaning: word.vi,
        example: word.example || base?.example,
        translation: word.example ? word.exampleVi : base?.translation,
      }
      const senses = [...(data?.senses ?? [])]
      if (base) senses[index] = selected
      else senses.unshift(selected)
      const tabs = add(card, 'div', '', 'switcher')
      const body = add(card, 'div')
      function select(i) {
        stopReading()
        for (const [n, tab] of [...tabs.children].entries()) tab.setAttribute('aria-pressed', String(i === n))
        body.replaceChildren()
        const sense = senses[i]
        active = base ? i : Math.max(i - 1, 0)
        const panel = dictionaryMeaning(body, sense, (row, text) =>
          listen(row, '▶ Ví dụ', 'e', text, sense === selected && word.exampleClip))
        for (const [field, label] of [['synonyms', 'Đồng nghĩa'], ['antonyms', 'Trái nghĩa']]) {
          if (!sense[field]?.length) continue
          const group = add(panel, 'div', '', 'relations')
          add(group, 'b', label)
          add(group, 'span', sense[field].join(' · ')).lang = 'en'
        }
        if (data?.wiki) creditWiki(panel, data.wiki)
        if (data?.draft) add(panel, 'small', 'Mục từ do AI soạn.', 'muted')
      }
      if (senses.length > 1 || selected.part) senses.forEach((sense, i) => {
        const part = sense.part.split(' · ')[0] || 'Trong bài'
        const samePart = senses.some(other => other !== sense && other.part.split(' · ')[0] === part)
        const label = samePart ? part + ' · ' + sense.meaning.split(/[,;(]/)[0].trim() : part
        action(tabs, label, () => select(i))
      })
      select(active)
    }
    return { reveal, title: heading.querySelector('.courseWord') }
  }

  function drill(box, side, word, level, listen, record, advance, { memo = {}, lastTry = false, nextLabel = 'Tiếp tục', extraAction } = {}) {
    const normal = text => text.toLowerCase().trim().replace(/\s+/g, ' ').replace(/’/g, "'")
    const target = normal(word.en)
    const pattern = new RegExp('(?:^|\\b)' + target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-z])', 'ig')
    const blank = word.example?.replace(pattern, '____')
    add(box, 'span', 'Kỹ năng · ' + drills[level], 'courseKind')
    const front = add(box, 'div')
    const card = level === 0 ? recallEntry(front, word, listen) : null
    const prompt = card?.title ?? add(front, 'p', level === 1 ? 'Nghe từ rồi chọn nghĩa.' : word.vi, 'courseWord')
    const row = add(front, 'div', '', 'choices')
    function reveal(right, self = false, answer = '') {
      const measured = level !== 1 || Boolean(memo.listened && !memo.shown)
      if (!self) record(right, measured)
      stopReading()
      side.replaceChildren()
      if (card) card.reveal()
      else {
        front.replaceChildren()
        recallEntry(front, word, listen).reveal()
      }
      const message = add(side, 'div', '', 'recallFeedback')
      message.setAttribute('role', 'status')
      add(message, 'strong', self ? 'Câu của bạn đúng nghĩa và ngữ pháp chưa?' : right ? 'Đúng rồi!' :
        lastTry ? 'Xem lại đáp án nhé.' : 'Mình sẽ hỏi lại từ này cuối lượt.')
      if (!measured) add(message, 'p', 'Chưa tính vào kỹ năng nghe vì bạn đã xem chữ hoặc chưa bấm nghe.')
      if (!right && answer) {
        if (level === 2 || level === 3) compareSpelling(message, answer, target)
        else if (level < 2) add(message, 'p', 'Bạn chọn · ' + answer)
        else add(message, 'p', 'Cần ít nhất 3 từ và có “' + word.en + '” đúng dạng.')
      }
      const confirm = known => {
        record(known)
        advance()
      }
      if (self) action(side, 'Cần luyện thêm', () => confirm(false))
      const forward = action(side, self ? 'Đúng rồi' : nextLabel, self ? () => confirm(true) : advance, 'primary')
      if (!self) extraAction?.(side)
      forward.focus()
    }
    if (level < 2) {
      if (level === 1) {
        listen(row, '▶ Nghe từ', 'r', word.en, word.clip)
        row.firstChild.addEventListener('click', () => { memo.listened = true })
        const showWord = () => {
          memo.shown = true
          prompt.textContent = word.en
        }
        action(row, 'Xem chữ', showWord)
        if (memo.shown) showWord()
      }
      const meanings = [...new Set(lessons.flatMap(unit => unit.words || []).map(x => x.vi).filter(x => x && x !== word.vi))]
      if (!memo.options) {
        const start = Math.floor(Math.random() * (meanings.length - 1))
        memo.options = meanings.slice(start, start + 2)
        memo.options.splice(Math.floor(Math.random() * 3), 0, word.vi)
      }
      const { options } = memo
      const choices = add(side, 'div', '', 'choices courseChoices')
      options.forEach((option, i) => {
        const choice = action(choices, option, () => reveal(option === word.vi, false, option), 'chip choice')
        choice.setAttribute('aria-label', option)
        choice.setAttribute('aria-keyshortcuts', String(i + 1))
        add(choice, 'kbd', String(i + 1))
        choice.dataset.key = String(i + 1)
      })
      action(side, 'Chưa nhớ', () => reveal(false))
      if (level === 1) row.firstChild.focus()
      else {
        prompt.tabIndex = -1
        prompt.focus()
      }
      return
    }
    const sentence = level === 4
    const hint = sentence ? 'Viết câu có ít nhất 3 từ, dùng đúng dạng từ đã lưu. Bạn sẽ tự đối chiếu.' :
      level === 3 && blank !== word.example ? blank :
      level === 3 ? word.en[0] + '… · Hoàn thành từ tiếng Anh' : 'Gõ từ tiếng Anh'
    const label = add(side, 'label', hint)
    const input = add(label, 'input')
    input.autocomplete = 'off'
    input.spellcheck = false
    input.autocapitalize = 'off'
    input.value = memo.draft ?? ''
    input.oninput = () => { memo.draft = input.value }
    function check() {
      const value = normal(input.value)
      if (!value) return input.focus()
      if (sentence) add(box, 'p', input.value, 'courseLine')
      const valid = sentence ? (value.match(/[a-z]+(?:'[a-z]+)?/g) || []).length >= 3 && pattern.test(value) : value === target
      reveal(valid, sentence && valid, value)
    }
    input.onkeydown = e => {
      if (e.key === 'Enter' && !e.isComposing && !e.repeat) {
        e.preventDefault()
        check()
      }
    }
    action(side, 'Kiểm tra', check, 'primary')
    action(side, 'Chưa nhớ', () => reveal(false))
    input.focus()
  }

  function listen(row, label, letter, text, clip) {
    const control = action(row, label, null, 'chip')
    control.dataset.key = letter
    control.setAttribute('aria-keyshortcuts', letter.toUpperCase())
    add(control, 'kbd', letter.toUpperCase())
    bindReader(control, () => text, 1, clip && audio(clip))
  }
  // The day's review, from the home page.
  function review(stage) {
    const ids = dueWords().slice(0, Math.min(roundWords, leftToday() || roundWords))
    remember(stage, ids, false)
  }
  // One short round. Without a view it began on the home page and ends with what to do next.
  function remember(stage, queue, practice, view) {
    let endVoice = null
    const parent = () => {
      endVoice?.()
      if (view) bank(stage, view)
      else extra.close()
    }
    // Opening the full dictionary can remove a favourite while this round is still active.
    const wordsHere = new Map(queue.map(id => [id, wordOf(id)]))
    queue = [...queue]
    const total = queue.length
    const lost = new Set()
    const corrected = new Set()
    const voiceRetries = new Set()
    const answers = [] // For each place in the queue: { known, measured }.
    const memos = []
    let at = 0
    extra.addEventListener('close', () => { stopReading(); endVoice?.() }, { once: true })
    function dots() {
      const row = add(stage, 'nav', '', 'roundDots')
      row.setAttribute('aria-label', 'Các từ trong lượt')
      queue.forEach((id, i) => {
        const answer = answers[i]
        const dot = action(row, answer ? (answer.known ? '✓' : '✗') : i < total ? String(i + 1) : '↻', () => go(i))
        dot.setAttribute('aria-label', 'Từ ' + (i + 1) + (answer ? (answer.known ? ', đúng' : ', chưa nhớ') : i < total ? '' : ', hỏi lại'))
        if (answer) dot.classList.add(answer.known ? 'right' : 'wrong')
        if (i === at) dot.setAttribute('aria-current', 'step')
        dot.disabled = i > answers.length
      })
    }
    function go(place) {
      at = place
      show()
    }
    function show() {
      stopReading()
      endVoice?.()
      endVoice = null
      activityParent = view ? parent : null
      byId('extraTitle').textContent = practice ? 'Luyện từ' : 'Ôn từ'
      extra.onkeydown = pressKeys
      stage.replaceChildren()
      stage.className = 'course memoryRound'
      extra.scrollTop = 0
      if (at >= queue.length) return finish()
      const id = queue[at]
      const word = wordsHere.get(id)
      const again = at >= total
      const done = answers[at]
      const turns = () => turnPages(at ? () => go(at - 1) : null, answers[at] ? () => go(at + 1) : null, ['Từ trước', 'Từ sau'])
      turns()
      add(stage, 'h3', again ? 'Hỏi lại từ vừa quên' : 'Nhớ từ · ' + (at + 1) + ' / ' + total)
      dots()
      add(stage, 'p', placeOf(id) + (practice ? ' · Luyện thêm, không đổi lịch ôn' : ''), 'muted wordPlace')
      const columns = () => {
        const split = add(stage, 'div', '', 'courseSplit')
        return [add(add(split, 'div'), 'div', '', 'coursePanel'), add(split, 'div')]
      }
      const practiseThis = (parent) => action(parent, 'Luyện từ này', () => practise(stage, id, [id], show))
      if (done) {
        const [box, side] = columns()
        recallEntry(box, word, listen).reveal()
        const message = add(side, 'div', '', 'recallFeedback')
        message.setAttribute('role', 'status')
        add(message, 'strong', done.known ? 'Bạn đã trả lời đúng' : 'Bạn chưa nhớ từ này')
        add(message, 'p', 'Đang xem lại, kết quả giữ nguyên.')
        action(side, at + 1 < answers.length ? 'Từ tiếp theo' : 'Tiếp tục', () => go(at + 1), 'primary').focus()
        practiseThis(side)
        return
      }
      const step = read().words?.[id]?.[0] ?? 0
      const memo = memos[at] ??= {
        skill: again ? (voiceRetries.has(id) ? speaking : 2) : practice ? recommendations(id, step).next : dueSkill(id, step),
      }
      const advance = () => go(at + 1)
      if (memo.skill === speaking) {
        endVoice = readAloud(add(stage, 'div', '', 'wordVoice'), {
          lines: [{ ...word, ipa: pronunciation(word.en) }],
          wordMode: true,
          done: known => {
            record(known)
            advance()
          },
        })
        return
      }
      const [box, side] = columns()
      drill(box, side, word, memo.skill, listen, record, advance, {
        memo,
        lastTry: again && queue.filter(x => x === id).length === 3,
        extraAction: practiseThis,
      })
      add(stage, 'small', '← → · Xem lại từ đã làm   ·   R · Nghe từ khi có nút nghe   ·   Esc · ' + (view ? 'Về kho từ' : 'Về trang chủ'), 'muted roundKeys')

      function record(known, measured = true) {
        if (answers[at]) return
        answers[at] = { known, measured }
        if (again && known) corrected.add(id)
        if (!again) recordSkill(id, memo.skill, known, measured)
        // Remembering it a minute later does not undo that it was forgotten.
        // Practice before the date does not push the date away.
        if (!again && !practice) {
          recall(id, known)
          read().today = { on: plan.day(), count: reviewedToday() + 1 }
        }
        if (!known) {
          lost.add(id)
          if (memo.skill === speaking) voiceRetries.add(id)
          // At most twice more; tomorrow is another chance.
          if (queue.filter((x) => x === id).length < 3) queue.push(id)
        }
        if (!again) save()
        stage.querySelector('.roundDots').remove()
        dots()
        stage.querySelector('h3').after(stage.querySelector('.roundDots'))
        turns()
      }
    }
    function finish() {
      turnPages(total ? () => go(queue.length - 1) : null, null, ['Từ trước', 'Từ sau'])
      const nameOfWord = id => wordsHere.get(id).en
      const split = add(stage, 'div', '', 'courseSplit')
      const box = add(add(split, 'div'), 'div', '', 'coursePanel')
      const side = add(split, 'div', '', 'coursePanel nextStep')
      if (total) {
        add(box, 'h2', 'Bạn đã ' + (practice ? 'luyện ' : 'ôn ') + total + ' từ')
        add(box, 'p', 'Nhớ ngay lần đầu · ' + (total - lost.size) + '/' + total)
      } else add(box, 'h2', 'Hôm nay không có từ nào cần ôn')
      if (corrected.size) add(box, 'p', 'Đã tự sửa đúng · ' + [...corrected].map(nameOfWord).join(', '))
      const remaining = [...lost].filter(id => !corrected.has(id))
      if (remaining.length) add(box, 'p', 'Cần luyện thêm · ' + remaining.map(nameOfWord).join(', '))
      if (practice) add(box, 'p', 'Luyện thêm không đổi lịch ôn.')
      else if (lost.size) add(box, 'p', 'Ngày mai ôn lại ' + lost.size + ' từ đã quên, kể cả từ vừa sửa đúng.')
      if (!practice && total > lost.size) add(box, 'p', 'Từ nhớ đúng quay lại thưa dần: sau 3, 7, 14, 30 rồi 60 ngày.')
      if (!practice) add(box, 'p', 'Hôm nay đã ôn ' + reviewedToday() + ' từ · Nhớ chắc ' + kept() + ' / ' + learned().length)
      nextStep(side)
    }
    function nextStep(side) {
      const due = dueWords().length
      const left = leftToday()
      const more = Math.min(left || due, roundWords)
      const row = () => add(side, 'div', '', 'choices')
      const onward = () => remember(stage, dueWords().slice(0, more), false, view)
      const close = () => extra.close()
      const lesson = () => {
        extra.addEventListener('close', () => act(), { once: true })
        extra.close()
      }
      if (view) {
        add(side, 'h2', due ? 'Còn ' + due + ' từ đến hạn' : 'Không còn từ nào đến hạn')
        const controls = row()
        action(controls, 'Về kho từ', () => bank(stage, view), 'primary').focus()
        if (due) action(controls, 'Ôn tiếp ' + more + ' từ', onward)
        action(controls, 'Dừng tại đây', close)
        return
      }
      refresh()
      if (left) {
        add(side, 'h2', 'Còn ' + left + ' từ hôm nay')
        add(side, 'p', 'Khoảng ' + minutesFor(left) + ' phút. Dừng lúc nào cũng được, kết quả đã lưu.')
        const controls = row()
        action(controls, 'Ôn tiếp ' + more + ' từ', onward, 'primary').focus()
        action(controls, 'Dừng tại đây', close)
      } else if (due > fewLeft) {
        add(side, 'h2', 'Nên để bài mới sang ngày mai')
        add(side, 'p', 'Hôm nay ôn ' + reviewedToday() + ' từ là đủ. ' + due + ' từ còn lại được ôn trước vào ngày mai. Thêm từ mới lúc này sẽ làm từ cũ dồn lại.')
        const controls = row()
        action(controls, 'Nghỉ, mai ôn tiếp', close, 'primary').focus()
        action(controls, 'Ôn thêm ' + more + ' từ', onward)
        action(controls, 'Vẫn học bài', lesson)
      } else {
        add(side, 'h2', 'Sẵn sàng học bài')
        add(side, 'p', cardTitle.textContent)
        const tomorrow = dueTomorrow()
        if (tomorrow) add(side, 'p', 'Ngày mai có ' + tomorrow + ' từ cần ôn, cộng thêm từ mới nếu bạn học tiếp hôm nay.')
        const controls = row()
        action(controls, startLabel.textContent, lesson, 'primary').focus()
        action(controls, 'Về trang chủ', close)
      }
    }
    show()
  }

  // One word through all six skills. The first try of each skill counts; the schedule stays.
  function practise(stage, first, ids, back, skill) {
    const wordsHere = new Map(ids.map(id => [id, wordOf(id)]).filter(([, word]) => word))
    ids = [...wordsHere.keys()]
    const outside = activityParent
    const tried = new Map()
    const memos = new Map()
    let endVoice = null
    let id = first
    const suggested = () => recommendations(id, learned().find(x => x.id === id)?.step ?? 0)
    const start = () => suggested().weak ?? suggested().next
    let current = skill ?? start()
    const end = () => {
      stopReading()
      endVoice?.()
      endVoice = null
    }
    const leaveNow = () => {
      end()
      activityParent = outside
      noTurns()
      back(id)
    }
    extra.addEventListener('close', end, { once: true })
    const keyOf = (i) => id + ':' + i
    function turn(step) {
      const place = ids.indexOf(id) + step
      if (!own(ids, place)) return null
      return () => {
        id = ids[place]
        current = start()
        show()
      }
    }
    function show() {
      end()
      activityParent = leaveNow
      byId('extraTitle').textContent = 'Luyện từ'
      extra.onkeydown = pressKeys
      stage.replaceChildren()
      stage.className = 'course memoryRound wordPractice'
      extra.scrollTop = 0
      if (ids.length > 1) turnPages(turn(-1), turn(1), ['Từ trước', 'Từ sau'])
      else noTurns()
      const word = wordsHere.get(id)
      add(stage, 'p', placeOf(id) + (ids.length > 1 ? ' · từ ' + (ids.indexOf(id) + 1) + ' / ' + ids.length : '') + ' · Không đổi lịch ôn', 'muted wordPlace')
      tabs()
      const box = add(stage, 'div')
      // Skills not tried in this visit come first, then the word after this one.
      const following = drills.map((_, i) => (current + 1 + i) % drills.length).find(i => i !== current && !tried.has(keyOf(i)))
      const onward = following !== undefined ? () => {
        current = following
        show()
      } : turn(1) ?? leaveNow
      const record = (known, measured = true) => {
        if (!tried.has(keyOf(current))) {
          recordSkill(id, current, known, measured)
          save()
        }
        tried.set(keyOf(current), known)
        memos.delete(keyOf(current))
        stage.querySelector('.skillTabs').remove()
        tabs()
        stage.querySelector('.wordPlace').after(stage.querySelector('.skillTabs'))
      }
      if (current === speaking) {
        endVoice = readAloud(add(box, 'div', '', 'wordVoice'), {
          lines: [{ ...word, ipa: pronunciation(word.en) }],
          wordMode: true,
          done: known => {
            record(known)
            onward()
          },
        })
        return
      }
      const split = add(box, 'div', '', 'courseSplit')
      if (!memos.has(keyOf(current))) memos.set(keyOf(current), {})
      drill(add(add(split, 'div'), 'div', '', 'coursePanel'), add(split, 'div'), word, current, listen, record, onward, {
        memo: memos.get(keyOf(current)),
        lastTry: true,
        nextLabel: following !== undefined ? 'Tiếp · ' + drills[following] : turn(1) ? 'Đủ 6 kỹ năng · Từ sau' : 'Đủ 6 kỹ năng · Xong',
        extraAction: parent => action(parent, 'Làm lại', show),
      })
    }
    function tabs() {
      const { scores } = skillHistory(id)
      const row = add(stage, 'nav', '', 'skillTabs')
      row.setAttribute('aria-label', 'Kỹ năng')
      drills.forEach((name, i) => {
        const tab = action(row, name, () => {
          current = i
          show()
        })
        const last = scores[i]?.recent.at(-1)
        const known = tried.get(keyOf(i)) ?? last
        add(tab, 'small', known === undefined ? 'Chưa thử' : known ? '✓ Đúng' : 'Cần luyện')
        if (known !== undefined) tab.classList.add(known ? 'right' : 'wrong')
        tab.setAttribute('aria-pressed', String(i === current))
      })
    }
    show()
  }

  function map(stage) {
    byId('extraTitle').textContent = 'Bản đồ 30 ngày'
    stage.className = 'course courseMap'
    const { units } = read()
    const split = add(stage, 'div', '', 'courseSplit')
    const left = add(split, 'div')
    const box = add(left, 'div', '', 'coursePanel')
    add(box, 'h3', 'Tiến bộ của bạn')
    const done = lessons.filter((unit) => units[unit.id]?.done)
    const typed = new Set(done.concat(nextLesson() ?? []).flatMap((unit) => (unit.words ?? []).filter((word) => {
      return units[unit.id]?.picks['type.' + word.id] === questions.get(word.id).q.answer
    })))
    const facts = add(box, 'div', '', 'mapFacts')
    for (const [value, label] of [[done.length + ' / ' + planDays.length, 'ngày đã xong'], [typed.size, 'từ tự gõ đúng'], [kept() + ' / ' + learned().length, 'từ nhớ chắc'], [read().wrong.length, 'câu đang ôn']]) {
      const item = add(facts, 'div')
      add(item, 'b', String(value))
      add(item, 'span', label)
    }
    // Each area over time, from the entry test on.
    const steps = courseUnits.filter((unit) => units[unit.id]?.done)
    if (steps.length) {
      const table = add(box, 'div', '', 'mapAreas')
      for (const [area, label] of Object.entries(areas)) {
        const row = add(table, 'div')
        add(row, 'span', label)
        const bars = add(row, 'span', '', 'mapBars')
        const rates = steps.flatMap((unit) => {
          const found = score(unit.id)[area]
          return found ? [[unit, Math.round(rate(found) * 100)]] : []
        })
        for (const [unit, value] of rates) {
          const bar = add(bars, 'i')
          bar.style.height = Math.max(8, value) + '%'
          bar.title = nameOf(unit) + ': ' + value + '%'
        }
        bars.setAttribute('role', 'img')
        bars.setAttribute('aria-label', rates.map(([unit, value]) => nameOf(unit) + ' ' + value + '%').join(', '))
        add(row, 'b', rates.length ? rates.at(-1)[1] + '%' : '')
        const level = levelOf(area)
        add(row, 'small', level === undefined ? '' : 'Đầu vào: ' + levels[level])
      }
      add(box, 'p', 'Mỗi cột là một lần làm: đầu vào, rồi từng ngày.', 'muted')
    }
    const seen = habit()
    if (seen) {
      const note = add(left, 'div', '', 'coursePanel mapHabit')
      add(note, 'b', 'Lỗi lặp lại')
      add(note, 'p', seen)
      if (typeof listening !== 'undefined')
        action(note, 'Luyện nghe thêm', () => {
          extra.addEventListener('close', () => openExtra('listening'), { once: true })
          extra.close()
        })
    }
    const lines = plan.summary(daysLeft())
    const mine = add(left, 'div', '', 'coursePanel')
    for (const line of lines) add(mine, 'p', line)
    const row = add(mine, 'div', '', 'choices')
    action(row, 'Sửa điểm, mục tiêu, thời gian', () => change(stage, 'about'))
    action(row, units.test?.done ? 'Kết quả kiểm tra' : 'Làm bài kiểm tra', () => change(stage, 'test'))
    if (Object.keys(units).length) action(row, 'Xuất cho AI', () => change(stage, 'export'))

    const right = add(split, 'div', '', 'coursePanel')
    const now = nextLesson()
    planDays.forEach(({ title, grammar }, i) => {
      if (i % 7 === 0) {
        add(right, 'h3', i < 28 ? 'Tuần ' + (i / 7 + 1) : 'Hai ngày cuối')
        add(right, 'div', '', 'mapWeek')
      }
      const unit = lessons[i]
      const place = unit && units[unit.id]
      const left = place?.done ? unmet(unit).length : 0
      const status = place?.done ? (left ? 'Còn ' + left + ' mốc' : '✓ Đạt') : unit && unit === now ? (place ? 'Đang học' : 'Tiếp theo') : unit ? 'Sau ngày ' + i : 'Đang soạn'
      const day = action(right.lastChild, '', () => change(stage, unit.id), unit && unit === now ? 'mapDay primary' : 'mapDay')
      if (place?.done) day.classList.add(left ? 'part' : 'met')
      day.disabled = !unit || (!place?.done && unit !== now)
      add(day, 'b', String(i + 1))
      add(day, 'span', title)
      add(day, 'small', status)
      day.title = grammar ? 'Ngữ pháp: ' + grammar : title
    })
    if (!now) add(stage.querySelector('.mapFacts').parentNode, 'p', 'Bạn đã học hết phần đã soạn. Phần tiếp theo đang được soạn.')
  }

  const card = document.createElement('section')
  card.id = 'courseCard'
  document.querySelector('#home .welcome').after(card)
  // What to review comes before what to learn.
  const reviewCard = document.createElement('section')
  reviewCard.id = 'reviewCard'
  card.before(reviewCard)
  const reviewTitle = add(reviewCard, 'h2')
  const reviewList = add(reviewCard, 'ul')
  const reviewNote = add(reviewCard, 'p')
  const reviewStart = action(add(reviewCard, 'div', '', 'choices'), '', () => open('words'), 'primary')
  reviewStart.setAttribute('aria-keyshortcuts', 'O Alt+O')
  const reviewLabel = add(reviewStart, 'span')
  add(reviewStart, 'kbd', altName + ' O')
  const cardKind = add(card, 'span', '', 'courseKind')
  const cardTitle = add(card, 'h2')
  const cardNote = add(card, 'p')
  const cardGoals = add(card, 'div')
  const cardRow = add(card, 'div', '', 'choices')
  let act = () => {}
  const start = action(cardRow, '', () => act(), 'primary')
  start.setAttribute('aria-keyshortcuts', 'H Alt+H')
  const startLabel = add(start, 'span')
  add(start, 'kbd', altName + ' H')
  let actSecond = () => {}
  const second = action(cardRow, '', () => actSecond())
  const again = action(cardRow, '', () => open('again'))
  action(cardRow, 'Bản đồ 30 ngày', () => open('map'))
  function refresh() {
    const { units } = read()
    const lesson = nextLesson()
    const testFirst = !units.test?.done && !Object.keys(units).some((id) => id !== 'test')
    // A day with goals left comes before the next one, unless that has begun.
    const last = lessons.findLast((unit) => units[unit.id]?.done)
    const missing = last && !units[lesson?.id] ? unmet(last) : []
    const redo = missing.length > 0
    const unit = testFirst ? unitOf('test') : redo ? last : (lesson ?? lessons.at(-1))
    const begun = units[unit.id]
    const started = begun && Object.keys(begun.picks).length > 0
    cardKind.textContent = 'Lộ trình TOEIC 30 ngày · ' + (testFirst ? 'bước 1: kiểm tra' : 'ngày ' + Number(unit.id) + ' / ' + planDays.length)
    cardTitle.textContent = nameOf(unit)
    cardGoals.replaceChildren()
    second.hidden = false
    if (testFirst) {
      cardNote.textContent = unit.goal + ' Khoảng ' + unit.minutes + ' phút, dừng lúc nào cũng được.'
      startLabel.textContent = started ? 'Làm tiếp' : 'Bắt đầu'
      act = () => open(started ? 'test' : 'about')
      second.textContent = 'Bỏ qua, vào ngày 1'
      actSecond = () => open(lessons[0].id)
    } else {
      goalList(cardGoals, unit, true)
      if (redo) {
        cardNote.textContent = 'Còn ' + missing.length + ' mốc chưa đạt. Làm lại đúng phần đó rồi sang ngày mới.'
        startLabel.textContent = 'Làm lại ' + missing[0].name
        act = () => open(unit.id, missing[0].stages)
        second.hidden = !lesson
        if (lesson) second.textContent = 'Sang ngày ' + Number(lesson.id)
        actSecond = () => open(lesson.id)
      } else if (!lesson) {
        cardNote.textContent = 'Bạn đã học hết phần đã soạn. Phần tiếp theo đang được soạn.'
        startLabel.textContent = 'Xem kết quả'
        act = () => open(unit.id)
        second.hidden = true
      } else {
        const today = last && units[last.id].on === plan.day() ? 'Hôm nay bạn đã xong ngày ' + Number(last.id) + '. ' : ''
        cardNote.textContent = today + unit.goal + ' Khoảng ' + unit.minutes + ' phút, dừng lúc nào cũng được.'
        startLabel.textContent = started ? 'Học tiếp' : 'Bắt đầu học'
        // With 15 minutes a day, a lesson starts with its shorter half.
        const half = plan.short() && !started && !unit.check
        act = () => open(unit.id, half ? shortDay : undefined)
        second.textContent = 'Bận? Học 10 phút'
        second.hidden = half || Boolean(unit.check) || shortDone(unit)
        actSecond = () => open(unit.id, shortDay)
      }
    }
    const due = dueNow().length
    again.textContent = 'Ôn câu sai (' + due + ')'
    again.hidden = !due
    showReview()
  }
  const greeting = document.querySelector('#home .welcome h1')
  const greetingText = greeting.textContent
  function showReview() {
    const ids = dueWords()
    const left = leftToday()
    const done = reviewedToday()
    const waiting = !left && ids.length > fewLeft
    reviewCard.hidden = !left && !waiting
    card.classList.toggle('later', !reviewCard.hidden)
    greeting.textContent = left ? 'Ôn ' + left + ' từ, rồi học bài mới' : greetingText
    reviewTitle.textContent = left ? 'Ôn ' + left + ' từ đã học' : 'Hôm nay ôn ' + done + ' từ là đủ'
    reviewList.replaceChildren()
    const groups = new Map()
    for (const id of ids.slice(0, left)) groups.set(placeOf(id), (groups.get(placeOf(id)) ?? 0) + 1)
    const rows = [...groups]
    // Three lessons at most, so that the card stays short.
    const shown = rows.length > 3 ? [...rows.slice(0, 2), ['Bài khác', rows.slice(2).reduce((sum, x) => sum + x[1], 0)]] : rows
    for (const [name, count] of shown) {
      const item = add(reviewList, 'li')
      add(item, 'span', name)
      add(item, 'b', count + ' từ')
    }
    const later = ids.length - left
    reviewNote.textContent = waiting
      ? 'Còn ' + ids.length + ' từ, mai được ôn trước. Nên để bài mới sang ngày mai.'
      : 'Khoảng ' + minutesFor(left) + ' phút, mỗi lượt ' + roundWords + ' từ.' + (done ? ' Hôm nay đã ôn ' + done + ' từ.' : '') + (later ? ' ' + later + ' từ nữa để ngày mai.' : '')
    reviewLabel.textContent = waiting ? 'Ôn thêm ' + Math.min(ids.length, roundWords) + ' từ' : done ? 'Ôn tiếp' : 'Bắt đầu ôn'
    if (reviewCard.hidden && learned().length)
      cardNote.textContent += (done ? ' Hôm nay đã ôn ' + done + ' từ.' : '') + ' Ngày mai có ' + dueTomorrow() + ' từ cần ôn.'
  }
  // Review and reading are already done.
  function shortDone(unit) {
    const place = read().units[unit.id]
    return Boolean(place) && screensOf(unit, place.review).filter((x) => shortDay.includes(x.stage)).every((x) => own(place.picks, x.key))
  }
  const shownBefore = homeShown
  homeShown = () => {
    shownBefore?.()
    refresh()
  }
  extra.addEventListener('close', refresh)
  wordRecall = () => open('bank')
  const bankRoute = byId('routes').children[5]
  bankRoute.querySelector('b').textContent = 'Kho từ của tôi'
  bankRoute.querySelector('small').textContent = 'Nhớ từ · 6 kỹ năng'
  openWordBank = () => {
    const word = activeWord()
    const sense = senseIndex
    book.close()
    wordRecall()
    activityParent = () => {
      extra.close()
      lookup(word, sense)
      byId('openWordBank')?.focus()
    }
  }
  savedReady.then(() => refresh())
  refresh()
  document.addEventListener('keydown', (event) => {
    const control = { h: start, o: reviewCard.hidden ? null : reviewStart }[event.key.toLowerCase()]
    if (!control || event.isComposing || event.repeat) return
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    if (home.hidden || document.querySelector('dialog[open]')) return
    event.preventDefault()
    // The dialog returns focus to the element that had it.
    control.focus()
    control.click()
  })
  byId('homeHint').textContent = 'Phím H mở lộ trình · ' + byId('homeHint').textContent
  // Another tab may have moved on.
  const reload = () => {
    memory = null
    refresh()
  }
  addEventListener('storage', (event) => event.key === key && !extra.open && reload())
  // Listening results so far, as [name, right, total].
  const heard = () =>
    courseUnits.flatMap((unit) => {
      const row = read().units[unit.id]?.done && score(unit.id).listening
      return row ? [[unit.id === 'test' ? 'Kiểm tra' : 'Ngày ' + Number(unit.id), ...row]] : []
    })
  function learnWords(ids) {
    ids.forEach(learn)
    save()
    refresh()
  }
  return { open, reload, listening: heard, writing, learnWords }
})()
