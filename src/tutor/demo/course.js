// "Lộ trình TOEIC": an entry test, then lessons that start from what the learner got wrong.
// The build fills in courseUnits from assets/tutor/toeic. The device keeps the place, the chosen
// options and the IDs of wrong answers, never the sentences written or the recordings.
const course = (() => {
  const key = 'daylish.v8.course.' + profile
  const areas = { words: 'Từ vựng', grammar: 'Ngữ pháp', listening: 'Nghe', reading: 'Đọc hiểu' }
  const lessons = courseUnits.filter((unit) => unit.id !== 'test')
  const unitOf = (id) => courseUnits.find((unit) => unit.id === id)
  const audio = (clip) => 'audio/toeic/' + clip + '.mp3'
  const wide = matchMedia('(min-width: 1000px)') // As in course.css.
  const drafts = new Map() // Written sentences last until the page closes.
  let chosen = 'test'
  let leave = null

  // Every question by its ID, so that a wrong answer can come back in a later lesson.
  const questions = new Map()
  for (const unit of courseUnits) {
    const put = (area, q, more) => questions.set(q.id, { kind: 'question', area, q, ...more })
    const { words = [], vocabulary = [] } = unit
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
        return (memory = saved)
      }
    } catch {}
    return (memory = { units: {}, wrong: [] })
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(read()))
    } catch {
      notifyUser('Không lưu được tiến độ trên thiết bị.')
    }
  }
  // Right answers of each area: { words: [right, total], ... }.
  function score(id) {
    const { picks } = read().units[id]
    const found = {}
    for (const [question, pick] of Object.entries(picks)) {
      const item = questions.get(question)
      if (!item) continue // A review answer, or a question that was removed.
      const row = (found[item.area] ??= [0, 0])
      row[0] += pick === item.q.answer
      row[1]++
    }
    return found
  }
  // The results as text for an AI tutor. The learner copies or saves it; the page sends nothing.
  function report() {
    const { units, wrong } = read()
    const out = ['# Kết quả học TOEIC trên Daylish', '', 'Ngày xuất: ' + new Date().toLocaleDateString('vi-VN')]
    const answers = (picks, again) =>
      Object.entries(picks).flatMap(([key, pick]) => {
        const review = key.startsWith('again.')
        const item = review === again && questions.get(review ? key.slice(6) : key)
        return item ? [{ ...item, pick }] : []
      })
    for (const unit of courseUnits) {
      const place = units[unit.id]
      if (!place) continue
      const name = unit.id === 'test' ? unit.title : 'Buổi ' + Number(unit.id) + ': ' + unit.title
      out.push('', '## ' + name + (place.done ? ' (đã xong)' : ' (đang học)'))
      const rows = score(unit.id)
      for (const [area, label] of Object.entries(areas))
        if (rows[area]) out.push('- ' + label + ': đúng ' + rows[area].join('/'))
      const review = answers(place.picks, true)
      if (review.length)
        out.push('- Ôn câu sai cũ: đúng ' + review.filter((x) => x.pick === x.q.answer).length + '/' + review.length)
      const missed = [...answers(place.picks, false), ...review].filter((x) => x.pick !== x.q.answer)
      if (missed.length) out.push('', '### Câu sai')
      for (const { area, q, word, group, pick } of missed) {
        const heard = group?.lines
        out.push('', '- [' + areas[area] + ' · ' + q.id + '] ' + (word ? word.en + ' (' + word.example + ')' : q.q))
        if (heard) out.push('  Lời thoại: ' + heard.map((x) => x[1]).join(' / '))
        out.push('  Đã chọn: ' + (q.options[pick] ?? 'Chưa biết') + ' · Đáp án: ' + q.options[q.answer])
      }
    }
    if (typeof listening !== 'undefined') out.push(...listening.report())
    if (typeof talk !== 'undefined') out.push(...talk.report())
    out.push('', '## Còn cần ôn', wrong.length ? wrong.join(', ') : 'Không còn câu nào.')
    const written = [...drafts].filter(([, text]) => text.trim())
    if (written.length) {
      out.push('', '## Câu tự viết trong lần mở trang này')
      for (const [question, text] of written) out.push('- ' + question, '  ' + text.trim())
    }
    out.push('', 'Nhờ AI: tìm lỗi lặp lại, giải thích ngắn bằng tiếng Việt và đề xuất nội dung cho buổi học sau.')
    return out.join('\n')
  }
  function weakest() {
    if (!read().units.test?.done) return
    const rows = Object.entries(score('test')).filter(([, [right, total]]) => right < total)
    return rows.sort(([, a], [, b]) => a[0] / a[1] - b[0] / b[1])[0]?.[0]
  }
  function toReview(count, skip) {
    const first = weakest()
    const ids = read().wrong.filter((id) => !skip || !skip.has(id))
    return ids
      .map((id) => [questions.get(id).area === first ? 0 : 1, id])
      .sort((a, b) => a[0] - b[0])
      .slice(0, count)
      .map((x) => x[1])
  }

  function screensOf(unit, review) {
    const of = (list, stage) => list.map((q) => ({ ...questions.get(q.id), stage }))
    const list = review.map((id) => ({ ...questions.get(id), stage: 'Ôn câu sai', again: true, last: true }))
    if (!unit) return list
    list.push(...of(unit.words ?? unit.vocabulary, areas.words))
    const heard = of(unit.listening.flatMap((x) => x.questions), areas.listening)
    const grammar = unit.grammar.flatMap((topic) => [
      ...(topic.points ? [{ kind: 'note', topic, stage: areas.grammar }] : []),
      ...of(topic.questions, areas.grammar),
    ])
    list.push(...(unit.id === 'test' ? [...grammar, ...heard] : [...heard, ...grammar]))
    list.push(...of(unit.reading.questions, areas.reading))
    if (unit.speak) list.push({ kind: 'speak', stage: 'Đọc to' })
    for (const task of unit.write ?? []) list.push({ kind: 'write', task, stage: 'Viết' })
    return list
  }
  function begin(id) {
    const unit = unitOf(id)
    const own = new Set(screensOf(unit, []).map((x) => x.q?.id))
    read().units[id] = { at: 0, picks: {}, review: id === 'test' ? [] : toReview(5, own) }
    save()
  }

  function open(id) {
    chosen = id
    if (unitOf(id) && !read().units[id]) begin(id)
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

  courseStage = (stage, focus) => {
    if (chosen === 'export') {
      exportPanel(stage)
      if (focus) stage.querySelector('.primary').focus()
      return
    }
    const unit = unitOf(chosen)
    const place = unit ? read().units[chosen] : { at: 0, picks: {}, review: toReview(10) }
    const screens = screensOf(unit, place.review)
    const testing = chosen === 'test'
    byId('extraTitle').textContent = unit ? unit.title : 'Ôn câu sai'
    extra.addEventListener('close', () => { leave?.(); leave = null }, { once: true })

    function go(at) {
      place.at = at
      if (unit) {
        if (at >= screens.length && !place.done) {
          place.done = true
          complete('toeic.' + chosen)
        }
        save()
      }
      show()
      focusScreen()
    }
    // Focus must stay inside the dialog, or its keys stop working.
    function focusScreen() {
      const target = ['.playClip, textarea', '.primary', 'h3'].map((x) => stage.querySelector(x)).find(Boolean)
      target.focus()
      extra.scrollTop = 0
    }
    const next = () => go(place.at + 1)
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
      extra.onkeydown = (event) => {
        if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
        if (event.target.matches('textarea')) return
        const control = stage.querySelector('[data-key="' + CSS.escape(event.key.toLowerCase()) + '"]')
        if (!control) return
        event.preventDefault()
        control.click()
      }
      const screen = screens[place.at]
      if (!screen) return finish()
      const same = screens.filter((x) => x.stage === screen.stage && x.kind === screen.kind)
      const count = same.length > 1 ? (same.indexOf(screen) + 1) + ' / ' + same.length : ''
      rail(screen.stage, count)
      const title = add(stage, 'h3', screen.stage + (count && ' · ' + count))
      title.tabIndex = -1
      const track = add(stage, 'progress')
      track.max = screens.length
      track.value = place.at
      track.setAttribute('aria-label', 'Đã xong ' + place.at + ' trên ' + screens.length + ' phần')
      ;({ question, note, speak, write })[screen.kind](screen)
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
      for (const text of group.head) lines.push(add(box, 'b', text))
      for (const text of group.text) lines.push(add(box, 'p', text))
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

    function question({ area, q, word, group, last, again }) {
      const pickKey = (again ? 'again.' : '') + q.id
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
        const store = read()
        store.wrong = store.wrong.filter((id) => id !== q.id)
        if (i !== q.answer) store.wrong.push(q.id)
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
        if (word) clickable(box.querySelector('.courseLine'))
        else if (line.lang) clickable(line)
        if (area === 'listening' && last) transcript(reply, group)
        if (area === 'reading') {
          for (const x of text.lines) clickable(highlight(x, q.keys))
          if (last) translation(text.box, group.vi)
        }
        return action(side, 'Tiếp tục', next, 'primary')
      }
    }

    function speak() {
      const box = add(stage, 'div')
      leave = readAloud(box, { lines: unit.speak, done: next })
    }

    function write({ task }) {
      const [left, right] = columns()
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
      const forward = action(right, 'Tiếp tục', next, 'primary')
      add(forward, 'kbd', modifier + ' Enter')
      const hasNano = typeof readSentence === 'function'
      let asked = null
      const drop = () => {
        asked?.abort()
        asked = null
        reply.replaceChildren()
      }
      leave = drop
      input.oninput = () => {
        drafts.set(task.question, input.value)
        drop()
      }
      input.onkeydown = (event) => {
        if (event.isComposing || event.key !== 'Enter' || event.shiftKey || event.altKey) return
        event.preventDefault()
        if (event.repeat) return
        if (event.ctrlKey || event.metaKey) next()
        else if (hasNano) check()
        else sample.open = true
      }
      if (!hasNano) return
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
    }

    function finish() {
      const [left, right] = columns()
      const box = add(left, 'div', '', 'coursePanel')
      const title = add(box, 'h3', unit ? 'Xong ' + (testing ? 'bài kiểm tra' : 'buổi ' + Number(unit.id)) : 'Xong lượt ôn')
      title.tabIndex = -1
      let missed
      if (unit) {
        const rows = score(chosen)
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
        }
        missed = Object.keys(place.picks).filter((id) => questions.has(id) && place.picks[id] !== questions.get(id).q.answer)
        const weak = testing && weakest()
        if (weak) add(box, 'p', 'Nên ôn trước: ' + areas[weak] + '. Buổi học kế tiếp mở đầu bằng những câu bạn làm sai, ưu tiên phần này.')
        else if (!missed.length) add(box, 'p', 'Bạn trả lời đúng tất cả.')
        if (testing) add(box, 'p', 'Đây là bài ngắn để chọn chỗ cần ôn, không phải điểm TOEIC.', 'muted')
      } else {
        const correct = screens.filter((x) => place.picks['again.' + x.q.id] === x.q.answer).length
        add(box, 'p', 'Đúng ' + correct + ' / ' + screens.length + ' câu. Câu đúng đã ra khỏi danh sách ôn.')
        missed = []
      }
      const lesson = nextLesson()
      if (testing && lesson) action(left, 'Vào buổi ' + Number(lesson.id) + ': ' + lesson.title, () => switchTo(lesson.id), 'primary')
      else action(left, 'Về trang chủ', () => extra.close(), 'primary')
      const row = add(left, 'div', '', 'choices')
      if (!testing && read().wrong.length) action(row, 'Ôn ' + Math.min(10, read().wrong.length) + ' câu sai', () => switchTo('again'))
      if (unit)
        action(row, testing ? 'Làm lại bài kiểm tra' : 'Học lại buổi này', () => {
          begin(chosen)
          switchTo(chosen)
        })
      action(row, 'Xuất cho AI', () => switchTo('export'))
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
    function switchTo(id) {
      stopReading()
      leave?.()
      leave = null
      chosen = id
      if (unitOf(id) && !read().units[id]) begin(id)
      stage.replaceChildren()
      courseStage(stage, true)
    }
    // Last, because the first screen can use anything above.
    show()
    if (focus) focusScreen()
  }

  const nextLesson = () => lessons.find((unit) => !read().units[unit.id]?.done)

  const card = document.createElement('section')
  card.id = 'courseCard'
  document.querySelector('#home .welcome').after(card)
  add(card, 'span', 'Lộ trình TOEIC 600+ · bản thử', 'courseKind')
  const cardTitle = add(card, 'h2')
  const cardNote = add(card, 'p')
  const cardRow = add(card, 'div', '', 'choices')
  const start = action(cardRow, '', () => open(start.dataset.unit), 'primary')
  start.setAttribute('aria-keyshortcuts', 'H Alt+H')
  const startLabel = add(start, 'span')
  add(start, 'kbd', altName + ' H')
  const second = action(cardRow, '', () => open(second.dataset.unit))
  const again = action(cardRow, '', () => open('again'))
  const send = action(cardRow, 'Xuất cho AI', () => open('export'))
  function refresh() {
    const { units, wrong } = read()
    const lesson = nextLesson()
    const testFirst = !units.test?.done && !Object.keys(units).some((id) => id !== 'test')
    const unit = testFirst ? unitOf('test') : (lesson ?? lessons.at(-1))
    const begun = units[unit.id]
    cardTitle.textContent = testFirst || !lesson ? unit.title : 'Buổi ' + Number(unit.id) + ': ' + unit.title
    cardNote.textContent = testFirst || lesson
      ? unit.goal + ' Khoảng ' + unit.minutes + ' phút, dừng lúc nào cũng được.'
      : 'Bạn đã xong buổi này. Buổi tiếp theo đang được soạn.'
    startLabel.textContent = begun?.done ? 'Xem kết quả' : begun?.at ? 'Học tiếp' : testFirst ? 'Bắt đầu kiểm tra' : 'Bắt đầu học'
    start.dataset.unit = unit.id
    second.dataset.unit = testFirst ? lessons[0].id : 'test'
    second.textContent = testFirst ? 'Bỏ qua, vào buổi 1' : units.test?.done ? 'Kết quả kiểm tra' : 'Làm bài kiểm tra'
    again.textContent = 'Ôn câu sai (' + wrong.length + ')'
    again.hidden = !wrong.length
    send.hidden = !Object.keys(units).length
  }
  const shownBefore = homeShown
  homeShown = () => {
    shownBefore?.()
    refresh()
  }
  extra.addEventListener('close', refresh)
  refresh()
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'h' || event.isComposing || event.repeat) return
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    if (home.hidden || document.querySelector('dialog[open]')) return
    event.preventDefault()
    // The dialog returns focus to the element that had it.
    start.focus()
    start.click()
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
      return row ? [[unit.id === 'test' ? 'Kiểm tra' : 'Buổi ' + Number(unit.id), ...row]] : []
    })
  return { open, reload, listening: heard }
})()
