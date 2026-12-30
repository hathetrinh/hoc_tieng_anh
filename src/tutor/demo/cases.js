// "Khám phá": office mysteries. The learner reads and hears the clues in any order, calls a witness,
// proves the answer with two clues and reports it. The build fills in caseFiles from cases.json.
// Only IDs and counts are stored, never the sentences written or the recordings.
const cases = (() => {
  const key = 'daylish.v8.cases.' + profile
  const audio = (clip) => 'audio/toeic/' + clip + '.mp3'
  const steps = ['board', 'verdict', 'proof', 'write', 'end']

  // { case id: { stars: the best result, at: a step, found: [clue IDs], hints: [clue IDs], tries: wrong conclusions } }
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key)) ?? {}
      const good = (x) => x && Array.isArray(x.found) && Array.isArray(x.hints) && Number.isInteger(x.tries) && Number.isInteger(x.stars) && (!x.at || steps.includes(x.at))
      return Object.fromEntries(Object.entries(saved).filter(([, x]) => good(x)))
    } catch {
      return {}
    }
  }
  function keep(id, place) {
    try {
      localStorage.setItem(key, JSON.stringify({ ...read(), [id]: place }))
    } catch {
      notifyUser('Chưa lưu được kết quả trên thiết bị này.')
    }
  }
  const starsOf = (place) => 1 + (place.tries === 0) + (place.hints.length <= 1)
  const drawn = (n) => '★'.repeat(n) + '☆'.repeat(3 - n)

  function start(stage, warmUp) {
    let leave = null
    extra.addEventListener('close', () => leave?.(), { once: true })
    hub()

    function page(title) {
      stopReading()
      leave?.()
      leave = null
      stage.className = 'course cases'
      stage.replaceChildren()
      extra.scrollTop = 0
      extra.onkeydown = (event) => {
        if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
        if (event.target.matches('textarea, input')) return
        const control = stage.querySelector('[data-key="' + CSS.escape(event.key.toLowerCase()) + '"]')
        if (!control || control.disabled) return
        event.preventDefault()
        control.click()
      }
      byId('extraTitle').textContent = title
      const split = add(stage, 'div', '', 'courseSplit')
      return [add(split, 'div'), add(split, 'div')]
    }
    function keyed(parent, label, letter, run, style = 'chip') {
      const control = action(parent, label, run, style)
      control.dataset.key = letter
      control.setAttribute('aria-keyshortcuts', letter.toUpperCase() + ' Alt+' + letter.toUpperCase())
      add(control, 'kbd', altName + ' ' + letter.toUpperCase())
      return control
    }
    function numbered(parent, i, run) {
      const card = action(parent, '', run, 'chip choice')
      card.setAttribute('aria-keyshortcuts', i + 1 + ' Alt+' + (i + 1))
      return card
    }

    function hub() {
      const [left, right] = page('Khám phá')
      const box = add(left, 'div', '', 'coursePanel')
      add(box, 'h2', 'Vụ án văn phòng')
      add(box, 'p', 'Có chuyện rắc rối ở chỗ làm. Bạn đọc và nghe manh mối, hỏi nhân chứng, rồi tự tìm ra sự thật.')
      const grid = add(box, 'div', '', 'choices talkPlaces')
      const all = read()
      caseFiles.forEach((file, i) => {
        const place = all[file.id]
        const card = numbered(grid, i, () => (place?.at ? resume(file) : brief(file)))
        const text = add(card, 'span')
        add(text, 'b', file.title)
        add(text, 'small', file.intro)
        add(text, 'small', [place?.stars && drawn(place.stars) + ' đã phá án', place?.at && place.at !== 'end' && 'Đang điều tra dở'].filter(Boolean).join(' · ') || 'Khoảng 10 phút', 'talkBest')
        add(card, 'kbd', altName + ' ' + (i + 1))
      })
      const easy = numbered(grid, caseFiles.length, () => {
        // The short story draws itself on an empty stage, without this frame.
        extra.onkeydown = null
        stage.className = ''
        stage.replaceChildren()
        warmUp()
        stage.querySelector('button').focus()
      })
      easy.id = 'caseWarmUp'
      const text = add(easy, 'span')
      add(text, 'b', activities.story.title)
      add(text, 'small', 'Khởi động dễ hơn: ba manh mối, một câu hỏi, khoảng 2 phút.')
      add(easy, 'kbd', altName + ' ' + (caseFiles.length + 1))
      const how = add(right, 'div', '', 'coursePanel')
      add(how, 'h2', 'Cách phá án')
      const list = add(how, 'ol')
      for (const line of ['Nghe sếp giao việc.', 'Mở từng manh mối, trả lời một câu để ghi vào sổ tay.', 'Gọi cho nhân chứng và tự đọc to câu hỏi của bạn.', 'Kết luận, rồi chọn 2 manh mối làm bằng chứng.', 'Viết báo cáo hai câu cho sếp.']) add(list, 'li', line)
      const stars = add(right, 'div', '', 'coursePanel talkScore')
      add(stars, 'h2', 'Ba ngôi sao')
      const rules = add(stars, 'ul')
      for (const line of ['★ Phá được án.', '★ Kết luận và bằng chứng đúng ngay lần đầu.', '★ Xem bản dịch hoặc lời thoại trước khi trả lời ở nhiều nhất 1 manh mối.']) add(rules, 'li', line)
      add(stars, 'p', 'Bấm vào từ để tra nghĩa thì không bị trừ sao.', 'muted')
      grid.querySelector('.choice').focus()
    }

    // A message that is listened to. Its words stay hidden until asked for.
    function message(parent, part, name, hinted) {
      const box = add(parent, 'div', '', 'coursePanel')
      add(box, 'span', name, 'courseKind')
      const row = add(box, 'div', '', 'choices')
      const text = () => part.lines.map((x) => x[1]).join(' ')
      const play = keyed(row, '▶ Nghe', 'r', null, 'playClip')
      bindReader(play, text, 1, audio(part.clip))
      bindReader(keyed(row, 'Nghe chậm', 's', null), text, 0.8, audio(part.clip))
      const more = add(box, 'details')
      add(more, 'summary', 'Xem lời thoại')
      for (const [, en, vi] of part.lines) {
        const line = add(more, 'p', en, 'courseLine')
        line.lang = 'en'
        clickable(line)
        add(more, 'p', vi, 'muted')
      }
      more.ontoggle = () => more.open && hinted?.()
      return play
    }

    function brief(file) {
      const [left, right] = page(file.title)
      const play = message(left, file.brief, file.brief.name)
      const box = add(right, 'div', '', 'coursePanel')
      add(box, 'h2', 'Nhiệm vụ của bạn')
      const list = add(box, 'ul')
      add(list, 'li', 'Tìm xem ghế đang ở đâu.')
      add(list, 'li', 'Tìm ra sai ở khâu nào, và chứng minh được.')
      add(box, 'p', 'Nghe trước, chưa rõ thì mở lời thoại. Bước này không tính sao.', 'muted')
      const go = action(right, 'Bắt đầu điều tra', () => {
        const stars = read()[file.id]?.stars ?? 0
        keep(file.id, { stars, at: 'board', found: [], hints: [], tries: 0 })
        board(file)
      }, 'primary')
      play.focus()
      return go
    }
    function resume(file) {
      ;({ board, verdict, proof, write: (x) => report(x, 0), end })[read()[file.id].at](file)
    }
    function change(file, more) {
      const place = { ...read()[file.id], ...more }
      keep(file.id, place)
      return place
    }
    const cluesOf = (file) => [...file.clues, file.call]

    function notebook(parent, file) {
      const { found } = read()[file.id]
      const box = add(parent, 'div', '', 'coursePanel')
      add(box, 'h2', 'Sổ tay · ' + found.length + ' / ' + cluesOf(file).length)
      if (!found.length) add(box, 'p', 'Trả lời đúng câu hỏi của mỗi manh mối, điều quan trọng sẽ được ghi vào đây.', 'muted')
      const list = add(box, 'ul')
      // In the order they were found.
      for (const id of found) {
        const clue = cluesOf(file).find((x) => x.id === id)
        const item = add(list, 'li')
        add(item, 'b', clue.title)
        item.append(': ' + clue.fact)
      }
    }
    function board(file, last) {
      const [left, right] = page(file.title)
      const { found } = read()[file.id]
      const box = add(left, 'div', '', 'coursePanel')
      add(box, 'h2', 'Hồ sơ vụ án')
      add(box, 'p', 'Mở manh mối theo thứ tự bạn muốn.')
      const grid = add(box, 'div', '', 'choices talkPlaces')
      const cards = cluesOf(file).map((clue, i) => {
        const done = found.includes(clue.id)
        const locked = clue.after && !found.includes(clue.after)
        const card = numbered(grid, i, () => (clue === file.call ? call(file) : open(file, clue)))
        card.disabled = Boolean(locked)
        const text = add(card, 'span')
        add(text, 'b', (done ? '✓ ' : '') + (locked ? 'Nhân chứng chưa rõ' : clue.title))
        add(text, 'small', locked ? 'Đọc “' + file.clues.find((x) => x.id === clue.after).title + '” để biết cần gọi cho ai.' : clue.kind)
        add(card, 'kbd', altName + ' ' + (i + 1))
        return card
      })
      notebook(right, file)
      const row = add(right, 'div', '', 'choices')
      const ready = found.length === cards.length
      const go = action(row, ready ? 'Kết luận' : 'Còn ' + (cards.length - found.length) + ' manh mối', () => {
        change(file, { at: 'verdict' })
        verdict(file)
      }, 'primary')
      go.disabled = !ready
      keyed(row, 'Nghe lại lời sếp', 'd', null).onclick = () => {
        const [a, b] = page(file.title)
        const play = message(a, file.brief, file.brief.name)
        notebook(b, file)
        back(b, file)
        play.focus()
      }
      const next = cards.find((card, i) => !card.disabled && !found.includes(cluesOf(file)[i].id))
      ;(ready ? go : next ?? cards.find((_, i) => cluesOf(file)[i].id === last)).focus({ preventScroll: true })
    }
    const back = (parent, file, last, style = 'chip') => keyed(parent, '← Hồ sơ vụ án', 'b', () => board(file, last), style)

    function open(file, clue) {
      const [left, right] = page(clue.title)
      const known = () => read()[file.id].found.includes(clue.id)
      const hinted = () => {
        const { hints } = read()[file.id]
        if (!known() && !hints.includes(clue.id)) change(file, { hints: [...hints, clue.id] })
      }
      let first = null
      if (clue.lines) first = message(left, clue, clue.kind, hinted)
      else {
        const box = add(left, 'article', '', 'coursePanel')
        add(box, 'span', clue.kind, 'courseKind')
        clue.parts.forEach((part, i) => {
          if (i) add(box, 'hr')
          for (const text of part.head) add(box, 'b', text).lang = 'en'
          for (const text of part.text) {
            const line = add(box, 'p', text)
            line.lang = 'en'
            clickable(line)
          }
        })
        const more = add(box, 'details')
        add(more, 'summary', 'Xem bản dịch')
        for (const text of clue.vi) add(more, 'p', text)
        more.ontoggle = () => more.open && hinted()
      }
      if (known()) {
        notebook(right, file)
        back(right, file, clue.id, 'primary').focus()
        return
      }
      const choices = choose(right, clue, () => {
        const place = read()[file.id]
        change(file, { found: [...place.found, clue.id] })
        const note = add(right, 'div', '', 'courseReply good')
        note.setAttribute('role', 'status')
        add(note, 'b', '✓ Đã ghi vào sổ tay')
        add(note, 'p', clue.fact)
        return back(right, file, clue.id, 'primary')
      })
      back(right, file, clue.id)
      ;(first ?? choices[0]).focus({ preventScroll: true })
    }

    // One question. done returns the control that gets the focus after the right answer.
    function choose(parent, { q, options, whys, answer = whys.indexOf('') }, done, missed) {
      const box = add(parent, 'div', '', 'coursePanel')
      add(box, 'p', q, 'courseAsk').lang = 'en'
      const list = add(box, 'div', '', 'choices courseChoices')
      const reply = add(box, 'p', '', 'verdict')
      reply.setAttribute('role', 'status')
      const buttons = options.map((label, i) => {
        const choice = numbered(list, i, () => {
          const right = i === answer
          choice.classList.add(right ? 'right' : 'wrong')
          choice.disabled = true
          if (!right) {
            missed?.()
            reply.className = 'verdict miss'
            reply.textContent = '✗ ' + whys[i]
            highlight(reply)
            return buttons.find((x) => !x.disabled).focus()
          }
          for (const x of buttons) x.disabled = true
          reply.className = 'verdict good'
          reply.textContent = '✓ Đúng rồi'
          parent.querySelector(':scope > [data-key="b"]')?.remove()
          done().focus()
        })
        add(choice, 'span', label).lang = 'en'
        add(choice, 'kbd', altName + ' ' + (i + 1))
        return choice
      })
      return buttons
    }

    function call(file) {
      if (read()[file.id].found.includes('call')) {
        const [left, right] = page(file.call.title)
        const box = add(left, 'div', '', 'coursePanel')
        add(box, 'b', file.call.title)
        add(box, 'p', file.call.fact)
        action(box, 'Gọi lại để luyện nói', () => talkTo(file))
        notebook(right, file)
        back(right, file, 'call', 'primary').focus()
      } else talkTo(file)
    }
    function talkTo(file) {
      page(file.call.title)
      stage.replaceChildren()
      leave = talkHub(stage, {
        place: file.call,
        fact: file.call.fact,
        back: () => board(file, 'call'),
        done: () => {
          const { found } = read()[file.id]
          if (!found.includes('call')) change(file, { found: [...found, 'call'] })
        },
      })
    }

    const wrong = (file) => change(file, { tries: read()[file.id].tries + 1 })
    function verdict(file) {
      const [left, right] = page('Kết luận')
      notebook(left, file)
      const choices = choose(right, file.verdict, () => action(right, 'Đưa ra bằng chứng', () => {
        change(file, { at: 'proof' })
        proof(file)
      }, 'primary'), () => wrong(file))
      choices[0].focus({ preventScroll: true })
    }
    function proof(file) {
      const [left, right] = page('Bằng chứng')
      const { verdict: { options, answer }, proof: rule } = file
      const box = add(right, 'div', '', 'coursePanel')
      add(box, 'span', 'Kết luận của bạn', 'courseKind')
      add(box, 'p', options[answer], 'courseAsk').lang = 'en'
      add(box, 'p', rule.q)
      const picked = new Set()
      const list = add(box, 'div', '', 'choices courseChoices')
      const reply = add(box, 'p', '', 'verdict')
      reply.setAttribute('role', 'status')
      const cards = file.clues.map((clue, i) => {
        const card = numbered(list, i, () => {
          if (!picked.delete(clue.id)) {
            if (picked.size === 2) {
              reply.className = 'verdict'
              reply.textContent = 'Chỉ chọn 2 thôi. Bỏ bớt một manh mối trước nhé.'
              return
            }
            picked.add(clue.id)
          }
          card.setAttribute('aria-pressed', picked.has(clue.id))
          reply.className = 'verdict'
          reply.textContent = ''
          send.disabled = picked.size !== 2
        })
        card.setAttribute('aria-pressed', 'false')
        add(card, 'span', clue.title)
        add(card, 'kbd', altName + ' ' + (i + 1))
        return card
      })
      notebook(left, file)
      const send = action(right, 'Nộp bằng chứng', () => {
        const must = picked.has(rule.must)
        if (!must || !rule.other.some((id) => picked.has(id))) {
          wrong(file)
          reply.className = 'verdict miss'
          reply.textContent = '✗ ' + (must ? rule.noOther : rule.noMust)
          // The next try starts from this choice, so nothing is cleared.
          return cards[0].focus()
        }
        for (const card of cards) card.disabled = true
        reply.className = 'verdict good'
        reply.textContent = '✓ Đủ bằng chứng. ' + rule.why
        highlight(reply)
        send.remove()
        change(file, { at: 'write' })
        action(right, 'Viết báo cáo', () => report(file, 0), 'primary').focus()
      }, 'primary')
      send.disabled = true
      cards[0].focus({ preventScroll: true })
    }
    function report(file, i) {
      const task = file.write[i]
      if (!task) {
        const place = read()[file.id]
        change(file, { at: 'end', stars: Math.max(place.stars, starsOf(place)) })
        return end(file)
      }
      const [left, right] = page('Báo cáo cho sếp · ' + (i + 1) + ' / ' + file.write.length)
      leave = course.writing(left, right, task, () => report(file, i + 1))
      stage.querySelector('textarea').focus()
    }
    function end(file) {
      const [left, right] = page('Đã phá án')
      complete('case.' + file.id)
      course.learnWords(file.words.map((x) => x.id))
      const place = read()[file.id]
      const now = starsOf(place)
      const box = add(left, 'div', '', 'coursePanel')
      const score = add(box, 'p', drawn(now), 'caseStars')
      score.setAttribute('role', 'img')
      score.setAttribute('aria-label', now + ' trên 3 sao')
      add(box, 'h2', 'Bạn đã phá án')
      add(box, 'p', place.tries ? 'Kết luận và bằng chứng: chưa đúng ' + place.tries + ' lần trước khi ra kết quả.' : '✓ Kết luận và bằng chứng đúng ngay lần đầu.')
      add(box, 'p', place.hints.length ? 'Mở bản dịch hoặc lời thoại trước khi trả lời: ' + place.hints.length + ' manh mối.' : '✓ Tự đọc và nghe hết, không cần bản dịch.')
      const play = message(left, file.ending, file.ending.name)
      const words = add(right, 'div', '', 'coursePanel')
      add(words, 'h2', file.words.length + ' từ của vụ này')
      const list = add(words, 'ul')
      for (const { en, vi } of file.words) {
        const item = add(list, 'li')
        const word = add(item, 'b', en)
        word.lang = 'en'
        item.append(': ' + vi)
      }
      add(words, 'p', 'Các từ này đã vào Nhớ từ, ngày mai bạn gặp lại.', 'muted')
      const row = add(right, 'div', '', 'choices')
      action(row, 'Xong', () => extra.close(), 'primary')
      action(row, 'Điều tra lại từ đầu', () => brief(file))
      action(row, 'Vụ khác', hub)
      play.focus({ preventScroll: true })
      play.click()
    }
  }

  function report() {
    const all = Object.entries(read()).filter(([, x]) => x.stars || x.at)
    if (!all.length) return []
    return [
      '',
      '## Khám phá',
      ...all.map(([id, x]) => '- ' + (caseFiles.find((y) => y.id === id)?.title ?? id) + ': ' + (x.stars ? x.stars + '/3 sao' : 'đang làm dở') + ', cần gợi ý ở ' + x.hints.length + ' manh mối, kết luận sai ' + x.tries + ' lần'),
    ]
  }
  caseHub = start
  const route = document.querySelectorAll('#routes button')[2]
  for (const node of route?.querySelectorAll('*') ?? [])
    if (!node.children.length && node.textContent === 'Tìm chìa khóa trước giờ diễn') node.textContent = 'Vụ án: ' + caseFiles.at(-1).title
  return { report }
})()
