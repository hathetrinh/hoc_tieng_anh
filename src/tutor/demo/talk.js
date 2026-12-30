// "Giao tiếp": a conversation in which the learner reads one of three replies aloud. The speech
// model tells which one it was. Without the model or a microphone, the replies are chosen.
// Recordings stay in this page's memory until the conversation is left, and only counts are stored.
const talk = (() => {
  const key = 'daylish.v8.talk.' + profile
  const audio = (clip) => 'audio/toeic/' + clip + '.mp3'
  const letters = ['A', 'B', 'C']
  const limit = 9000
  const quiet = 1300 // A pause this long after speaking ends the recording.

  // { situation id: [most replies right first time, most replies said aloud, said without seeing the English] }
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      const good = (row) => Array.isArray(row) && row.length === 3 && row.every(Number.isInteger)
      return Object.fromEntries(Object.entries(saved ?? {}).filter(([, row]) => good(row)))
    } catch {
      return {}
    }
  }
  function keep(id, right, spoken, blind) {
    const all = read()
    const [a, b, c] = all[id] ?? [0, 0, 0]
    all[id] = [Math.max(a, right), Math.max(b, spoken), blind ? Math.max(c, spoken) : c]
    try {
      localStorage.setItem(key, JSON.stringify(all))
    } catch {
      notifyUser('Chưa lưu được kết quả trên thiết bị này.')
    }
  }

  // call: one conversation inside another activity, as { place, fact, back, done }.
  function start(stage, call) {
    // The model stays open from one conversation to the next, until the dialog closes.
    let speech = null
    let state = 'off' // off, loading, on or failed
    let done = 0
    let saved = false
    let gone = false
    let drawSpeech = () => {}
    let cancel = null // Ends a recording without using it.
    let own = [] // Addresses of the learner's recordings in this conversation.
    function forget() {
      for (const url of own) URL.revokeObjectURL(url)
      own = []
    }
    const plain = (word) => word.replace(/[.,?!]+$/, '')
    const possible = speechConfig && speechFits() && window.MediaRecorder && navigator.mediaDevices

    async function openModel() {
      state = 'loading'
      done = 0
      drawSpeech()
      await pauseNano()
      if (gone) return
      const mine = (speech = openSpeech((part) => {
        done = part
        drawSpeech()
      }))
      try {
        await mine.ready
        if (speech !== mine) return
        saved = true
        state = 'on'
      } catch (error) {
        if (speech !== mine) return
        console.warn(error)
        speech = null
        mine.close()
        resumeNano()
        state = 'failed'
      }
      drawSpeech()
    }
    function end() {
      if (gone) return
      gone = true
      extra.removeEventListener('close', end)
      removeEventListener('pagehide', end)
      cancel?.()
      stopReading()
      forget()
      speech?.close()
      speech = null
      if (speechConfig) resumeNano()
    }
    extra.addEventListener('close', end)
    addEventListener('pagehide', end)
    if (call) round(call.place, false)
    else hub()
    if (possible)
      speechSaved().then((found) => {
        saved = found
        if (found && !gone && state === 'off') openModel()
        else drawSpeech()
      })
    if (call) return end

    function page() {
      cancel?.()
      stopReading()
      forget()
      stage.className = 'course'
      stage.replaceChildren()
      extra.scrollTop = 0
      extra.onkeydown = (event) => {
        if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
        const control = stage.querySelector('[data-key="' + CSS.escape(recordingKey(event)) + '"]')
        if (!control || control.hidden || control.disabled) return
        event.preventDefault()
        control.click()
      }
    }
    function columns() {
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
    function offer(box) {
      const note = add(box, 'p')
      note.setAttribute('role', 'status')
      const button = action(box, '', openModel, 'chip')
      drawSpeech = () => {
        button.hidden = !possible || state === 'loading' || state === 'on'
        button.textContent = saved ? 'Bật nghe giọng nói' : 'Tải model nghe (' + (speechConfig ? speechSize : '') + ')'
        note.textContent = !possible
          ? 'Máy này chưa nghe được giọng bạn. Bạn đọc to câu mình chọn, rồi bấm vào câu đó.'
          : {
              off: 'Tải một lần để app nghe bạn đọc câu nào. Giọng của bạn không rời máy này.',
              loading:
                done && done < 1
                  ? 'Đang tải model nghe · ' + Math.floor(done * 100) + '%. Trong lúc chờ, bạn đọc to rồi bấm chọn câu.'
                  : 'Đang mở model nghe…',
              on: '✓ App đang nghe được giọng bạn. Bản thu chỉ ở trên máy này và mất khi bạn rời cuộc trò chuyện.',
              failed: 'Không mở được model nghe. Bạn đọc to câu mình chọn, rồi bấm vào câu đó.',
            }[state]
      }
      drawSpeech()
    }

    function hub() {
      page()
      const [left, right] = columns()
      const box = add(left, 'div', '', 'coursePanel')
      add(box, 'h2', 'Bạn muốn nói chuyện ở đâu?')
      add(box, 'p', 'Mỗi cuộc trò chuyện có 5 lượt, khoảng 3 phút.')
      const grid = add(box, 'div', '', 'choices talkPlaces')
      const all = read()
      talkSituations.forEach((place, i) => {
        const card = action(grid, '', () => round(place, false), 'chip choice')
        const text = add(card, 'span')
        const [best, , blind] = all[place.id] ?? [0, 0, 0]
        add(text, 'b', (best === place.turns.length ? '✓ ' : '') + place.title)
        add(text, 'small', place.can)
        add(
          text,
          'small',
          !all[place.id]
            ? 'Chưa thử'
            : 'Hợp ngay lần đầu ' + best + ' / ' + place.turns.length + (blind ? ' · Tự nói ' + blind + ' câu' : ''),
          'talkBest',
        )
        card.setAttribute('aria-keyshortcuts', i + 1 + ' Alt+' + (i + 1))
        add(card, 'kbd', altName + ' ' + (i + 1))
      })
      const how = add(right, 'div', '', 'coursePanel')
      add(how, 'h2', 'Trả lời bằng giọng của bạn')
      const steps = add(how, 'ol')
      add(steps, 'li', 'Nghe người kia nói.')
      add(steps, 'li', 'Chọn trong đầu câu A, B hoặc C hợp nhất.')
      add(steps, 'li', 'Bấm ' + speakKey + ' rồi đọc to câu đó. App nghe ra bạn đọc câu nào rồi nói tiếp.')
      offer(add(how, 'div', '', 'talkModel'))
      const named = Object.keys(all).length
      if (named) {
        const score = add(right, 'div', '', 'coursePanel talkScore')
        add(score, 'h2', 'Bạn đã làm được')
        const total = (at) => Object.values(all).reduce((sum, row) => sum + row[at], 0)
        add(score, 'p', named + ' / ' + talkSituations.length + ' tình huống đã nói chuyện.')
        add(score, 'p', total(1) + ' câu đã trả lời bằng giọng của bạn.')
        add(score, 'p', total(2) + ' câu tự nói mà không nhìn câu tiếng Anh.')
      }
      grid.querySelector('.choice').focus()
    }

    // blind: the replies show only their meaning, so the learner has to find the English.
    function round(place, blind) {
      page()
      let at = 0
      let right = 0
      let spoken = 0
      let clear = 0
      let said = 0
      const again = [] // Replies with words worth reading once more.
      const [left, side] = columns()
      const thread = add(left, 'div', '', 'coursePanel talkThread')
      thread.setAttribute('role', 'log')
      const desk = add(side, 'div')
      if (call) keyed(side, '← Hồ sơ vụ án', 'h', call.back)
      show()

      // unclear: the words of a spoken reply that the model did not hear well, or null when it was chosen.
      function bubble(mine, en, vi, clip, unclear = null, voice = '') {
        const item = add(thread, 'div', '', 'talkBubble' + (mine ? ' mine' : ''))
        add(item, 'small', mine ? 'Bạn' : place.name)
        const line = add(item, 'p', en, 'courseLine')
        line.lang = 'en'
        clickable(line)
        add(item, 'p', vi, 'muted')
        if (unclear) {
          const words = en.split(' ')
          const marked = line.querySelectorAll('.word')
          const total = marked.length
          // Every word is one button of the line, so the places agree.
          for (const { word } of unclear) marked[word]?.classList.add('unclearWord')
          const score = add(item, 'p', '', 'talkHeard')
          add(score, 'b', (unclear.length ? '' : '✓ ') + 'Nghe rõ ' + (total - unclear.length) + ' / ' + total + ' từ')
          if (unclear.length) add(score, 'span', readAgain(words.map(plain), unclear).join(' '))
        }
        const row = add(item, 'div', '', 'talkPlays')
        // The learner's own voice comes first, so the whole conversation is played back with it.
        if (voice) bindReader(action(row, '▶ Giọng bạn', null, 'talkPlay'), () => en, 1, voice)
        const play = action(row, mine ? '▶ Nghe mẫu' : '▶ Nghe', null, 'talkPlay')
        bindReader(play, () => en, 1, audio(clip))
        thread.scrollTop = thread.scrollHeight
        return play
      }

      function show() {
        const turn = place.turns[at]
        if (!turn) return finish()
        desk.replaceChildren()
        const play = bubble(false, ...turn.say, turn.clip)
        let first = true
        // Another order each time, so that the letter is not what the learner remembers.
        const replies = [...turn.replies]
        for (let i = replies.length - 1; i; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[replies[i], replies[j]] = [replies[j], replies[i]]
        }
        add(desk, 'span', 'Lượt ' + (at + 1) + ' / ' + place.turns.length, 'courseKind')
        add(desk, 'p', blind ? 'Nói một câu tiếng Anh có nghĩa hợp nhất' : 'Đọc to câu trả lời hợp nhất', 'courseAsk')
        const choices = add(desk, 'div', '', 'choices courseChoices')
        const buttons = replies.map((reply, i) => {
          const choice = action(choices, '', () => answer(i, null), 'chip choice')
          add(choice, 'b', letters[i], 'talkLetter')
          const label = add(choice, 'span', blind ? reply.vi : reply.en)
          if (!blind) label.lang = 'en'
          choice.setAttribute('aria-keyshortcuts', i + 1 + ' Alt+' + (i + 1))
          add(choice, 'kbd', altName + ' ' + (i + 1))
          return choice
        })
        const talkRow = add(desk, 'div', '', 'choices')
        const mic = keyed(talkRow, '● Đọc câu trả lời', 'r', () => (stop ? stop() : record()), 'primary talkMic')
        mic.querySelector('kbd').textContent = speakKey
        mic.setAttribute('aria-keyshortcuts', 'Backspace R Alt+R')
        const micLabel = [...mic.childNodes]
        const samples = add(desk, 'div', '', 'choices talkSamples')
        if (!blind) {
          add(samples, 'span', 'Nghe mẫu:', 'muted')
          replies.forEach((reply, i) => bindReader(keyed(samples, '▶ ' + letters[i], letters[i].toLowerCase()), () => reply.en, 1, audio(reply.clip)))
        }
        const status = add(desk, 'div', '', 'talkStatus')
        status.setAttribute('role', 'status')
        const model = add(desk, 'div', '', 'talkModel')
        offer(model)
        const drawOffer = drawSpeech
        drawSpeech = () => {
          drawOffer()
          model.hidden = state === 'on'
          mic.hidden = state !== 'on'
        }
        drawSpeech()
        let stop = null
        ;(mic.hidden ? play : mic).focus({ preventScroll: true })
        play.click()

        function say(text, style = '') {
          status.className = 'talkStatus ' + style
          status.replaceChildren()
          return add(status, 'p', text)
        }
        function answer(i, heard, voice) {
          const aloud = Boolean(heard)
          if (buttons[i].disabled) return say('Bạn vừa đọc lại câu ' + letters[i] + '. Thử một câu khác nhé.')
          cancel?.()
          stopReading()
          const reply = replies[i]
          if (reply.why) {
            first = false
            buttons[i].disabled = true
            buttons[i].classList.add('wrong')
            highlight(say((aloud ? 'Nghe được câu ' + letters[i] + '. ' : '') + 'Chưa hợp. ' + reply.why, 'miss'))
            ;(mic.hidden ? buttons.find((x) => !x.disabled) : mic).focus()
            return
          }
          if (first) right++
          // The sentence was recognised, so a reading that cannot be compared word by word gets no score.
          const unclear = aloud ? pronounce.review(reply.sounds, heard) : null
          if (aloud) spoken++
          if (unclear) {
            soundBook.note(reply.sounds, unclear)
            const total = reply.en.split(' ').length
            clear += total - unclear.length
            said += total
            if (unclear.length) again.push([reply, unclear, voice])
          }
          bubble(true, reply.en, reply.vi, reply.clip, unclear, voice)
          at++
          show()
        }

        async function record() {
          stopReading() // The other voice must not end up in the recording.
          say('')
          let stream, context, timer, watch
          let dropped = false
          const release = () => {
            clearTimeout(timer)
            clearInterval(watch)
            stream?.getTracks().forEach((track) => track.stop())
            if (context?.state !== 'closed') context?.close()
          }
          const reset = () => {
            stop = cancel = null
            mic.classList.remove('recording')
            mic.replaceChildren(...micLabel)
            mic.disabled = false
          }
          cancel = () => {
            dropped = true
            release()
            reset()
          }
          mic.disabled = true
          try {
            // Noise filters also remove the soft final sounds that the model listens for.
            stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } })
            if (dropped) return release()
            const recorder = new MediaRecorder(stream)
            const chunks = []
            recorder.ondataavailable = (event) => chunks.push(event.data)
            recorder.onstop = () => {
              release()
              if (!dropped) hear(new Blob(chunks, { type: recorder.mimeType }))
            }
            stop = () => recorder.state === 'recording' && recorder.stop()
            recorder.start()
            timer = setTimeout(stop, limit)
            context = new AudioContext()
            const meter = context.createAnalyser()
            context.createMediaStreamSource(stream).connect(meter)
            const wave = new Float32Array(meter.fftSize)
            const ended = pauseAfterVoice(quiet)
            watch = setInterval(() => {
              meter.getFloatTimeDomainData(wave)
              const level = Math.sqrt(wave.reduce((sum, x) => sum + x * x, 0) / wave.length)
              if (ended(level, Date.now())) stop?.()
            }, 100)
            mic.disabled = false
            mic.classList.add('recording')
            mic.textContent = '■ Đọc xong'
            add(mic, 'kbd', speakKey)
            say('Đang nghe… Đọc xong bạn dừng một chút, app tự hiểu.')
            mic.focus()
          } catch (error) {
            release()
            if (dropped) return
            reset()
            say(micProblem(error) + ' Bạn vẫn bấm chọn câu được.')
          }

          async function hear(blob) {
            stop = null
            mic.classList.remove('recording')
            mic.disabled = true
            mic.textContent = 'Đang nghe lại…'
            let heard = null
            let failed = false
            try {
              heard = await speech.hear(blob)
            } catch (error) {
              console.warn(error)
              failed = true
            }
            if (dropped || gone) return
            reset()
            const voice = URL.createObjectURL(blob)
            own.push(voice)
            const i = heard ? pronounce.pick(replies.map((x) => x.sounds), heard) : -1
            if (i >= 0) return answer(i, heard, voice)
            say(
              failed ? 'App chưa nghe được bản thu này. Bạn thử lại hoặc bấm chọn câu.'
                : heard ? 'Chưa rõ bạn đọc câu nào. Đọc lại chậm hơn, hoặc bấm chọn câu.'
                : noVoice(speech),
              'unsure',
            )
            bindReader(action(status, '▶ Nghe lại giọng bạn', null, 'talkPlay'), () => 'your voice', 1, voice)
            mic.focus()
          }
        }
      }

      function finish() {
        const last = bubble(false, ...place.end, place.endClip)
        drawSpeech = () => {}
        if (call) return finishCall(last)
        keep(place.id, right, spoken, blind)
        complete('conversation')
        desk.replaceChildren()
        const box = add(desk, 'div', '', 'coursePanel')
        const total = place.turns.length
        add(box, 'h2', right === total ? '✓ Bạn đã nói trọn cuộc trò chuyện' : 'Xong cuộc trò chuyện')
        add(box, 'p', 'Trả lời hợp ngay lần đầu: ' + right + ' / ' + total + '.')
        add(box, 'p', spoken ? 'Trả lời bằng giọng của bạn: ' + spoken + ' / ' + total + '.' : 'Lần tới, bạn thử đọc to để app nghe nhé.')
        if (said) add(box, 'p', 'App nghe rõ ' + clear + ' / ' + said + ' từ bạn đọc.')
        const row = add(box, 'div', '', 'choices')
        const more = action(row, blind ? 'Nói lại lần nữa' : 'Nói lại, chỉ nhìn nghĩa tiếng Việt', () => round(place, true), 'primary')
        action(row, '▶ Nghe cả cuộc trò chuyện', () => playAll(0))
        action(row, 'Tình huống khác', hub)
        if (again.length) {
          const list = add(desk, 'div', '', 'coursePanel talkAgain')
          add(list, 'h2', 'Từ nên đọc lại')
          for (const [reply, unclear, voice] of again) {
            const words = reply.en.split(' ').map(plain)
            const line = add(list, 'div')
            const text = add(line, 'p', reply.en, 'courseLine')
            text.lang = 'en'
            highlight(text, unclear.map((x) => words[x.word]))
            const row = add(line, 'div', '', 'talkPlays')
            bindReader(action(row, '▶ Giọng bạn', null, 'talkPlay'), () => reply.en, 1, voice)
            bindReader(action(row, '▶ Nghe mẫu', null, 'talkPlay'), () => reply.en, 1, audio(reply.clip))
          }
          add(list, 'p', 'Model đôi khi nghe nhầm. Bạn nghe mẫu rồi tự so nhé.', 'muted')
        }
        more.focus({ preventScroll: true })
        last.click()
      }
      function finishCall(last) {
        call.done()
        desk.replaceChildren()
        const note = add(desk, 'div', '', 'courseReply good')
        note.setAttribute('role', 'status')
        add(note, 'b', '✓ Đã ghi vào sổ tay')
        add(note, 'p', call.fact)
        if (spoken) add(note, 'p', 'Bạn đã tự hỏi bằng giọng của mình ' + spoken + ' / ' + place.turns.length + ' câu.')
        action(desk, '▶ Nghe cả cuộc gọi', () => playAll(0))
        last.focus({ preventScroll: true })
        last.click()
      }
      // One bubble after the other. Stopping one, or leaving, ends it.
      function playAll(i) {
        const play = thread.querySelectorAll('.talkBubble')[i]?.querySelector('.talkPlay')
        if (!play || gone) return
        stopReading()
        play.click()
        play.closest('.talkBubble').scrollIntoView({ block: 'nearest' })
        current?.clip?.addEventListener('ended', () => setTimeout(() => !current && playAll(i + 1), 300), { once: true })
      }
    }
  }

  function report() {
    const all = Object.entries(read())
    if (!all.length) return []
    const title = (id) => talkSituations.find((x) => x.id === id)?.title ?? id
    return [
      '',
      '## Giao tiếp',
      ...all.map(([id, [best, spoken, blind]]) => '- ' + title(id) + ': hợp ngay lần đầu ' + best + '/5, đọc to ' + spoken + ' câu, tự nói ' + blind + ' câu'),
    ]
  }
  talkHub = start
  const route = document.querySelectorAll('#routes button')[1]
  for (const node of route?.querySelectorAll('*') ?? [])
    if (!node.children.length && node.textContent === 'Chào đồng nghiệp mới') node.textContent = 'Trả lời bằng giọng'
  return { report }
})()
