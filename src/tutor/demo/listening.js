// "Luyện nghe": real situations, four kinds of exercise, and what the learner can now follow.
// The build fills in listeningSituations. Only results stay on the device, never typed words.
const listening = (() => {
  const key = 'daylish.v8.listening.' + profile
  const kinds = {
    ask: ['Bắt từ để hỏi', 'When, why, who… rồi chọn câu đáp'],
    same: ['Cùng ý, khác từ', 'Tìm câu nói lại điều vừa nghe'],
    talk: ['Hội thoại, thông báo', 'Nghe đoạn dài, trả lời hai câu'],
    type: ['Nghe và gõ', 'Gõ những từ còn thiếu'],
  }
  const goal = 6 // Of the 8 questions of a situation, heard right the first time.
  const roundSize = 8
  const today = () => {
    const now = new Date()
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5
  }
  const audio = (clip) => 'audio/toeic/' + clip + '.mp3'
  const plain = (text) => text.replace(/[[\]]/g, '')
  const wide = matchMedia('(min-width: 1000px)') // As in course.css.

  // A talk keeps its two questions together, so items are picked, not questions.
  const items = listeningSituations.flatMap((place) =>
    place.items.map((item) => ({
      ...item,
      place,
      questions: (item.questions ?? [item]).map((q) => ({ clip: item.clip, ...q, item })),
      lines: item.lines ?? [item.line],
    })),
  )
  const questions = new Map(items.flatMap((item) => item.questions.map((q) => [q.id, { ...q, item }])))
  for (const item of items) item.questions = item.questions.map((q) => questions.get(q.id))

  // In a dictation, the words that were typed are the ones to look at.
  const keysOf = (q) => q.keys ?? [...q.item.lines[0][1].matchAll(/\[(.+?)\]/g)].map((x) => x[1])

  let memory = null
  function read() {
    if (memory) return memory
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      const whole = (row, size) => Array.isArray(row) && row.length === size && row.every(Number.isInteger)
      if (saved?.heard && Array.isArray(saved.rounds))
        return (memory = {
          // { question: [right the first time the last time it was asked, day] }
          heard: Object.fromEntries(Object.entries(saved.heard).filter(([id, row]) => questions.has(id) && whole(row, 2))),
          // [day, right, total] of each finished round
          rounds: saved.rounds.filter((row) => whole(row, 3)),
        })
    } catch {}
    return (memory = { heard: {}, rounds: [] })
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(read()))
    } catch {
      notifyUser('Không lưu được tiến độ trên thiết bị.')
    }
  }
  function tally(test) {
    const asked = [...questions.values()].filter(test)
    const rows = asked.map((q) => read().heard[q.id]).filter(Boolean)
    return { right: rows.filter((row) => row[0]).length, done: rows.length, all: asked.length }
  }
  const ofPlace = (place) => tally((q) => q.item.place === place)
  const ofKind = (kind) => tally((q) => q.item.type === kind)
  const can = (place) => ofPlace(place).right >= goal
  const missed = () => [...questions.values()].filter((q) => read().heard[q.id]?.[0] === 0)

  // Missed on an earlier day, then new, then missed today, then the oldest.
  function urgency(item) {
    const rows = item.questions.map((q) => read().heard[q.id])
    const last = Math.max(...rows.map((row) => row?.[1] ?? 0))
    if (rows.some((row) => row?.[0] === 0)) return last < today() ? 0 : 2
    return rows.some((row) => !row) ? 1 : 3 + last
  }
  // The weakest kind first, then the others in turn, from as many situations as possible.
  function pick(test) {
    const rate = (kind) => {
      const { right, done } = ofKind(kind)
      return done ? right / done : 0.5
    }
    const order = Object.keys(kinds).sort((a, b) => rate(a) - rate(b))
    const left = items.filter(test)
    const chosen = []
    const used = (item) => chosen.filter((x) => x.place === item.place).length
    const best = (list) =>
      list.reduce((a, b) => ((urgency(b) - urgency(a) || used(b) - used(a)) < 0 ? b : a))
    let size = 0
    while (size < roundSize && left.length) {
      const due = left.filter((x) => urgency(x) === 0)
      const turn = order.map((_, i) => order[(chosen.length + i) % order.length]).find((x) => left.some((y) => y.type === x))
      const item = best(due.length ? due : left.filter((x) => x.type === turn))
      left.splice(left.indexOf(item), 1)
      chosen.push(item)
      size += item.questions.length
    }
    return chosen.flatMap((item) => item.questions)
  }

  // Finished rounds, after the listening parts of the entry test and the lessons.
  function history() {
    const before = typeof course === 'undefined' ? [] : course.listening()
    return [...before, ...read().rounds.map(([, right, total], i) => ['Lượt ' + (i + 1), right, total])]
  }
  const percent = (rows) =>
    Math.round((100 * rows.reduce((sum, x) => sum + x[1], 0)) / rows.reduce((sum, x) => sum + x[2], 0))

  function bar(parent, label, value, max, note) {
    const row = add(parent, 'div')
    add(row, 'span', label)
    const track = add(row, 'progress')
    track.max = max
    track.value = value
    track.setAttribute('aria-label', label)
    add(row, 'b', note ?? value + ' / ' + max)
    return row
  }

  function hub(stage, warmUp) {
    stopReading()
    extra.onkeydown = null
    stage.className = 'course listenHub'
    stage.replaceChildren()
    const split = add(stage, 'div', '', 'courseSplit')
    const left = add(split, 'div')
    const right = add(split, 'div')
    const again = () => hub(stage, warmUp)
    const start = (test) => round(stage, pick(test), again)

    const box = add(left, 'div', '', 'coursePanel')
    add(box, 'h2', 'Lượt nghe hôm nay')
    const wrong = missed().length
    add(
      box,
      'p',
      roundSize + ' câu, khoảng 5 phút. ' +
        (wrong ? 'Có ' + wrong + ' câu bạn từng nghe sai, app sẽ cho gặp lại.' : 'App ưu tiên dạng bạn còn yếu.'),
    )
    const first = add(box, 'div', '', 'choices')
    action(first, 'Bắt đầu nghe', () => start(() => true), 'primary')
    const easy = action(first, 'Khởi động: 5 câu dễ', () => {
      stage.className = ''
      stage.replaceChildren()
      warmUp()
    })
    easy.id = 'listenWarmUp'
    add(box, 'span', 'Hoặc chọn một dạng', 'courseKind')
    const grid = add(box, 'div', '', 'listenKinds')
    Object.entries(kinds).forEach(([kind, [title, note]], i) => {
      const { right, done } = ofKind(kind)
      const card = action(grid, '', () => start((x) => x.type === kind), 'chip choice')
      card.setAttribute('aria-keyshortcuts', i + 1 + ' Alt+' + (i + 1))
      const text = add(card, 'span')
      add(text, 'b', title)
      add(text, 'small', done ? 'Đúng ' + right + ' / ' + done + ' câu đã nghe' : note)
      add(card, 'kbd', altName + ' ' + (i + 1))
    })

    const growth = add(left, 'div', '', 'coursePanel')
    add(growth, 'h2', 'Bạn đang tiến bộ thế nào?')
    chart(growth)

    const places = add(right, 'div', '', 'coursePanel')
    add(places, 'h2', 'Nghe được ngoài đời')
    add(places, 'p', 'Nghe đúng ngay lần đầu ' + goal + ' trên 8 câu là đạt một tình huống. Bấm để luyện riêng.', 'muted')
    const list = add(places, 'div', '', 'listenPlaces')
    for (const place of listeningSituations) {
      const { right: good, all } = ofPlace(place)
      const row = action(list, '', () => start((x) => x.place === place), can(place) ? 'can' : '')
      const text = add(row, 'span')
      add(text, 'b', (can(place) ? '✓ ' : '') + place.title)
      add(text, 'small', place.can)
      const track = add(row, 'progress')
      track.max = all
      track.value = good
      track.setAttribute('aria-hidden', 'true')
      add(row, 'span', good + ' / ' + all, 'listenCount')
    }
  }

  function chart(parent) {
    const rows = history().slice(-8)
    if (!rows.length) {
      add(parent, 'p', 'Nghe xong lượt đầu, bạn sẽ thấy điểm từng lượt ở đây.')
      return
    }
    const all = history()
    if (all.length > 1) {
      const recent = all.slice(-Math.min(2, all.length - 1))
      const [first, now] = [percent([all[0]]), percent(recent)]
      const line = add(parent, 'p')
      add(line, 'b', all[0][0] + ': ' + first + '% → ' + (recent.length > 1 ? 'hai lần gần nhất: ' : 'lần gần nhất: ') + now + '%')
      if (now > first) add(line, 'span', ' ↑ ' + (now - first) + ' điểm', 'listenUp')
    }
    const list = add(parent, 'ol', '', 'listenChart')
    for (const [label, right, total] of rows) {
      const item = add(list, 'li')
      add(item, 'b', right + '/' + total)
      add(item, 'i').style.height = Math.max(3, (100 * right) / total) + '%'
      add(item, 'span', label)
    }
    add(parent, 'small', 'Tính câu đúng ngay lần đầu. Các lượt có câu hỏi khác nhau, nên nhìn xu hướng thay vì một lượt.', 'muted')
  }

  function round(stage, list, back) {
    const before = new Map(list.map((q) => [q.id, read().heard[q.id]?.[0]]))
    const could = new Set(listeningSituations.filter(can))
    const results = new Map()
    let at = 0
    const next = () => {
      at++
      show()
    }
    show()

    function keyed(parent, label, letter, style = 'chip') {
      const control = action(parent, label, null, style)
      control.dataset.key = letter
      control.setAttribute('aria-keyshortcuts', letter.toUpperCase() + ' Alt+' + letter.toUpperCase())
      add(control, 'kbd', altName + ' ' + letter.toUpperCase())
      return control
    }

    function show() {
      stopReading()
      stage.className = 'course'
      stage.replaceChildren()
      extra.scrollTop = 0
      extra.onkeydown = (event) => {
        if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.shiftKey) return
        const typing = event.target.matches('input')
        // While typing, only the Alt form plays the sentence.
        if (event.altKey !== typing) return
        const letter = typing ? event.code.replace('Key', '').toLowerCase() : event.key.toLowerCase()
        const control = stage.querySelector('[data-key="' + CSS.escape(letter) + '"]')
        if (!control) return
        event.preventDefault()
        control.click()
      }
      const q = list[at]
      if (!q) return finish()
      const title = add(stage, 'h3', kinds[q.item.type][0] + ' · ' + (at + 1) + ' / ' + list.length)
      title.tabIndex = -1
      const track = add(stage, 'progress')
      track.max = list.length
      track.value = at
      track.setAttribute('aria-label', 'Đã xong ' + at + ' trên ' + list.length + ' câu')
      const split = add(stage, 'div', '', 'courseSplit')
      const [left, side] = [add(split, 'div'), add(split, 'div')]
      const box = add(left, 'div', '', 'coursePanel')
      add(box, 'span', q.item.place.title + (q.item.kind ? ' · ' + q.item.kind : ''), 'courseKind')
      const row = add(box, 'div', '', 'choices')
      const text = () => q.item.lines.map((x) => plain(x[1])).join(' ')
      const play = keyed(row, '▶ Nghe', 'r', 'playClip')
      bindReader(play, text, 1, audio(q.item.clip))
      bindReader(keyed(row, 'Nghe chậm', 's'), text, 0.8, audio(q.item.clip))
      ;(q.item.type === 'type' ? gaps : choose)(q, box, left, side)
      play.focus()
    }

    // Only the first try counts, and it is saved at once, so closing the page keeps it.
    function record(q, right) {
      if (results.has(q.id)) return
      results.set(q.id, right)
      read().heard[q.id] = [Number(right), today()]
      save()
    }

    function choose(q, box, left, side) {
      const prompt = { ask: 'Câu nào trả lời đúng câu hỏi vừa nghe?', same: 'Câu nào cùng ý với câu vừa nghe?' }[q.item.type]
      const line = add(box, 'p', prompt ?? q.q, 'courseAsk')
      if (!prompt) line.lang = 'en'
      const hint = add(box, 'div', '', 'listenHint')
      hint.setAttribute('role', 'status')
      const choices = add(side, 'div', '', 'choices courseChoices')
      const buttons = q.options.map((label, i) => {
        const choice = action(choices, label, () => answer(i), 'chip choice')
        choice.lang = 'en'
        choice.setAttribute('aria-keyshortcuts', i + 1 + ' Alt+' + (i + 1))
        add(choice, 'kbd', altName + ' ' + (i + 1))
        return choice
      })
      function answer(i) {
        const right = i === q.answer
        const retry = !results.has(q.id)
        record(q, right)
        if (right || !retry) return reveal(i)
        buttons[i].disabled = true
        buttons[i].classList.add('wrong')
        add(hint, 'b', '✗ Chưa đúng. Nghe lại rồi chọn lần nữa.')
        const row = add(hint, 'div', '', 'choices')
        const talk = q.item.type === 'talk'
        const replay = keyed(row, talk ? '▶ Đoạn chứa đáp án' : '▶ Nghe lại', 'e')
        bindReader(replay, () => plain(talk ? q.item.lines[q.line][1] : q.item.line[1]), talk ? 1 : 0.8, audio(q.clip))
        replay.focus()
        replay.click()
      }
      function reveal(i) {
        stopReading()
        hint.replaceChildren()
        buttons.forEach((button, at) => {
          button.disabled = true
          if (at === q.answer) button.classList.add('right')
          else if (at === i) button.classList.add('wrong')
        })
        const last = q === q.item.questions.at(-1)
        explain(q, wide.matches ? left : side, i === q.answer, 'Đáp án: ' + q.options[q.answer], last ? q.item.lines : [q.item.lines[q.line]])
        forward(side)
      }
    }

    function gaps(q, box, left, side) {
      add(box, 'p', 'Nghe và gõ những từ còn thiếu.', 'courseAsk')
      add(box, 'p', q.item.line[2], 'muted')
      const form = add(side, 'form', '', 'coursePanel listenGaps')
      const line = add(form, 'p', '', 'courseAsk')
      line.lang = 'en'
      const inputs = []
      for (const [i, part] of q.item.line[1].split(/\[(.*?)\]/).entries()) {
        if (i % 2 === 0) {
          line.append(part)
          continue
        }
        const input = add(line, 'input')
        Object.assign(input, { maxLength: 24, autocomplete: 'off', spellcheck: false })
        input.setAttribute('autocapitalize', 'off')
        input.setAttribute('aria-label', 'Từ thiếu thứ ' + (inputs.length + 1))
        input.style.width = part.length + 3 + 'ch'
        input.dataset.word = part
        inputs.push(input)
      }
      const hint = add(form, 'p')
      hint.setAttribute('role', 'status')
      const check = add(form, 'button', 'Kiểm tra', 'primary')
      add(check, 'kbd', 'Enter')
      const same = (input) => {
        const said = input.value.toLowerCase().replace(/[^a-z']/g, '')
        return said === input.dataset.word || (said === 'colour' && input.dataset.word === 'color')
      }
      form.onsubmit = (event) => {
        event.preventDefault()
        const empty = inputs.find((x) => !x.value.trim())
        if (empty && document.activeElement !== empty) return empty.focus()
        if (empty && !results.has(q.id) && inputs.every((x) => !x.value.trim())) {
          hint.textContent = 'Nghe rồi gõ thử nhé. Chưa chắc cũng được.'
          return
        }
        const wrong = inputs.filter((x) => !same(x))
        const retry = !results.has(q.id)
        record(q, !wrong.length)
        for (const input of inputs) {
          const right = same(input)
          input.className = right ? 'right' : 'wrong'
          input.readOnly = right
        }
        if (wrong.length && retry) {
          hint.textContent = 'Còn ' + wrong.length + ' từ. Chữ đầu: ' + wrong.map((x) => x.dataset.word[0].toUpperCase() + '…').join(' ') + ' Nghe lại rồi sửa nhé.'
          wrong[0].focus()
          wrong[0].select()
          return
        }
        stopReading()
        for (const input of inputs) {
          input.readOnly = true
          if (same(input)) continue
          // What was typed, crossed out, then the word that was said.
          const typed = document.createElement('s')
          typed.textContent = input.value.trim()
          if (typed.textContent) input.before(typed)
          input.value = input.dataset.word
          input.className = 'right'
        }
        check.remove()
        hint.remove()
        explain(q, wide.matches ? left : side, !wrong.length, 'Các từ thiếu: ' + inputs.map((x) => x.dataset.word).join(', '), q.item.lines)
        forward(side)
      }
    }

    function explain(q, parent, right, answer, lines) {
      const first = results.get(q.id)
      const reply = add(parent, 'div', '', (right ? 'good' : 'miss') + ' courseReply')
      reply.setAttribute('role', 'status')
      add(
        reply,
        'b',
        !right ? '✗ ' + answer
          : !first ? '✓ Đúng ở lần nghe lại'
          : before.get(q.id) === 0 ? '✓ Lần trước sai, lần này nghe đúng ngay!'
          : '✓ Đúng ngay lần đầu',
      )
      if (q.why) highlight(add(reply, 'p', q.why), q.keys)
      for (const [, en, vi] of lines) {
        const line = highlight(add(reply, 'p', plain(en), 'courseLine'), keysOf(q))
        line.lang = 'en'
        clickable(line)
        add(reply, 'p', vi, 'muted')
      }
    }
    function forward(parent) {
      action(parent, at + 1 < list.length ? 'Câu tiếp theo' : 'Xem kết quả', next, 'primary').focus()
    }

    function finish() {
      extra.onkeydown = null
      const right = [...results.values()].filter(Boolean).length
      if (results.size) {
        read().rounds.push([today(), right, results.size])
        read().rounds = read().rounds.slice(-60)
        save()
      }
      complete('listening')
      const split = add(stage, 'div', '', 'courseSplit')
      const [left, side] = [add(split, 'div'), add(split, 'div')]
      const box = add(left, 'div', '', 'coursePanel')
      add(box, 'h2', 'Đúng ngay lần đầu ' + right + ' / ' + results.size + ' câu').tabIndex = -1
      const better = list.filter((q) => before.get(q.id) === 0 && results.get(q.id))
      if (better.length) {
        const note = add(box, 'p', '', 'listenBetter')
        add(note, 'b', '↑ ' + better.length + ' câu trước đây nghe sai, giờ đã nghe đúng.')
      }
      const places = [...new Set(list.map((q) => q.item.place))]
      for (const place of places.filter((x) => can(x) && !could.has(x)))
        add(add(box, 'p', '', 'listenBetter'), 'b', '✓ Đạt tình huống: ' + place.title + '. ' + place.can + '.')
      const scores = add(box, 'div', '', 'courseScore listenScore')
      for (const kind of Object.keys(kinds)) {
        const asked = list.filter((q) => q.item.type === kind)
        if (asked.length) bar(scores, kinds[kind][0], asked.filter((q) => results.get(q.id)).length, asked.length)
      }
      chart(box)
      const row = add(left, 'div', '', 'choices')
      const more = action(row, 'Nghe lượt nữa', () => round(stage, pick(() => true), back), 'primary')
      action(row, 'Về Luyện nghe', () => {
        back()
        stage.querySelector('.primary').focus()
      })

      // One sentence to say in the situation practised most.
      const count = (place) => list.filter((q) => q.item.place === place).length
      const { use, title } = places.sort((a, b) => count(b) - count(a) || can(a) - can(b))[0]
      const real = add(side, 'div', '', 'coursePanel listenUse')
      add(real, 'span', 'Dùng ngoài đời · ' + title, 'courseKind')
      const line = add(real, 'p', use.en, 'courseAsk')
      line.lang = 'en'
      clickable(line)
      add(real, 'p', use.vi, 'muted')
      add(real, 'p', 'Nghe một lần, rồi nói to câu này hai lần.')
      bindReader(action(add(real, 'div', '', 'choices'), '▶ Nghe câu', null), () => use.en, 1, audio(use.clip))
      const wrong = list.filter((q) => !results.get(q.id))
      if (wrong.length) add(side, 'h3', wrong.length + ' câu sẽ gặp lại')
      for (const q of wrong) {
        const item = add(side, 'details', '', 'courseMissed')
        add(item, 'summary', q.q ?? plain(q.item.line[1]))
        if (q.options) add(item, 'b', 'Đáp án: ' + q.options[q.answer])
        if (q.why) highlight(add(item, 'p', q.why), q.keys)
        for (const [, en, vi] of q.item.lines) {
          highlight(add(item, 'p', plain(en), 'courseLine'), keysOf(q)).lang = 'en'
          add(item, 'p', vi, 'muted')
        }
        bindReader(action(add(item, 'div', '', 'choices'), '▶ Nghe lại', null), () => plain(q.item.lines.map((x) => x[1]).join(' ')), 1, audio(q.item.clip))
      }
      more.focus()
    }
  }

  listeningHub = hub
  const shownBefore = homeShown
  homeShown = () => {
    shownBefore?.()
    refresh()
  }
  // Runs after the home page writes its own hint for this card.
  function refresh() {
    queueMicrotask(() => {
      const reached = listeningSituations.filter(can).length
      const { done } = tally(() => true)
      byId('routes').children[4].querySelector('small').textContent = done
        ? 'Đạt ' + reached + ' / ' + listeningSituations.length + ' tình huống'
        : listeningSituations.length + ' tình huống · 4 dạng bài'
    })
  }
  extra.addEventListener('close', refresh)
  refresh()

  // For the export to an AI tutor.
  function report() {
    const { heard, rounds } = read()
    if (!Object.keys(heard).length) return []
    const out = ['', '## Luyện nghe']
    for (const [kind, [title]] of Object.entries(kinds)) {
      const { right, done } = ofKind(kind)
      if (done) out.push('- ' + title + ': đúng ngay lần đầu ' + right + '/' + done)
    }
    if (rounds.length) out.push('- Điểm từng lượt: ' + rounds.map((x) => x[1] + '/' + x[2]).join(', '))
    const reached = listeningSituations.filter(can).map((x) => x.title)
    if (reached.length) out.push('- Tình huống đã đạt: ' + reached.join(', '))
    for (const q of missed()) out.push('- Còn nghe sai: ' + (q.q ? q.q + ' ' : '') + plain(q.item.lines[q.line ?? 0][1]))
    return out
  }
  return { report }
})()
