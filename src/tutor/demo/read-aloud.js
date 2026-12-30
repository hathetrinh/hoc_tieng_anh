// "Luyện đọc": hear the sample, record, then compare the two. The optional speech model names
// words worth reading again. Nothing is graded, and
// the recording stays in this page's memory until the next sentence.
const readKey = 'daylish.v8.readAloud.' + profile
const readLimit = 8000
// Backspace is large and easy to find without looking, so it also starts and stops a recording.
const speakKey = altName === '⌥' ? '⌫' : 'Backspace'
const recordingKey = (event) => (event.key === 'Backspace' ? 'r' : event.key.toLowerCase())
function readAloudAt() {
  let at = NaN
  try {
    at = Number(localStorage.getItem(readKey))
  } catch {}
  return Number.isInteger(at) && at >= 0 && at < readAloudLines.length ? at : 0
}
function micProblem(error) {
  if (error?.name === 'NotAllowedError')
    return 'Chưa được dùng micro. Cho phép micro cho trang này trong trình duyệt rồi thử lại.'
  if (error?.name === 'NotFoundError') return 'Không tìm thấy micro trên thiết bị.'
  return 'Không mở được micro. Kiểm tra xem ứng dụng khác có đang dùng không.'
}
const soundNames = { ʃ: 'sh', ʧ: 'ch', ʤ: 'j', θ: 'th', ð: 'th', ɹ: 'r' }
const nameSound = (sound) => '“' + (soundNames[sound] ?? sound) + '”'
// Unclear sounds from every activity, as { sound: [times unclear, clear readings in a row since] }.
// Only sounds are kept: no sentence, word or recording.
const soundBook = (() => {
  const key = 'daylish.v8.sounds.' + profile
  const enough = 3
  // [example word, how to make the sound]
  const guide = {
    θ: ['think', 'Đặt đầu lưỡi giữa hai hàm răng rồi thổi hơi, cổ họng không rung.'],
    ð: ['this', 'Đặt đầu lưỡi giữa hai hàm răng như “think”, nhưng cổ họng rung.'],
    ʃ: ['she', 'Tròn môi rồi thổi hơi dài, như khi ra hiệu giữ im lặng.'],
    ʧ: ['cheap', 'Chặn hơi như âm “t” rồi bật mạnh sang “sh”.'],
    ʤ: ['job', 'Làm như “ch” trong cheap, nhưng cổ họng rung.'],
    s: ['bus', 'Khép răng và thổi hơi. Ở cuối từ vẫn phải nghe thấy tiếng xì.'],
    z: ['zoo', 'Làm như “s”, nhưng cổ họng rung.'],
    f: ['fish', 'Răng trên chạm môi dưới rồi thổi hơi.'],
    v: ['very', 'Răng trên chạm môi dưới như “f”, nhưng cổ họng rung.'],
    ɹ: ['right', 'Cong lưỡi về sau, đầu lưỡi không chạm vào đâu.'],
    l: ['light', 'Đầu lưỡi chạm phía sau răng trên. Ở cuối từ cũng đưa lưỡi lên.'],
    w: ['we', 'Tròn môi như “u” rồi mở nhanh sang âm sau.'],
    j: ['you', 'Bắt đầu như “i” rồi lướt nhanh sang âm sau.'],
    h: ['home', 'Thở ra nhẹ, không rung cổ họng.'],
    p: ['pen', 'Mím môi rồi bật hơi mạnh. Để tay trước miệng sẽ thấy hơi.'],
    b: ['book', 'Mím môi rồi bật ra, cổ họng rung.'],
    t: ['time', 'Đầu lưỡi chạm lợi trên rồi bật hơi mạnh.'],
    d: ['day', 'Đầu lưỡi chạm lợi trên rồi bật ra, cổ họng rung.'],
    k: ['key', 'Nâng cuống lưỡi chặn hơi rồi bật mạnh.'],
    g: ['go', 'Nâng cuống lưỡi như “k”, nhưng cổ họng rung.'],
    m: ['time', 'Khép hẳn môi, kể cả khi âm này đứng cuối từ.'],
    n: ['ten', 'Đầu lưỡi chạm lợi trên và cho hơi ra mũi, kể cả ở cuối từ.'],
    ŋ: ['long', 'Nâng cuống lưỡi và cho hơi ra mũi.'],
  }
  const known = (sound) => sound.split('+').every((x) => own(guide, x))
  const own = Object.hasOwn
  function read() {
    try {
      const good = ([sound, row]) => known(sound) && Array.isArray(row) && row.length === 2 && row.every((x) => Number.isInteger(x) && x >= 0)
      return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(key)) ?? {}).filter(good))
    } catch {
      return {}
    }
  }
  // After one reading of a sentence: what was unclear, and what was clear this time.
  function note(sounds, unclear) {
    const all = read()
    const missed = new Set(unclear.flatMap((x) => x.sounds).filter(known))
    for (const sound of missed) all[sound] = [(all[sound]?.[0] ?? 0) + 1, 0]
    for (const sound of pronounce.judged(sounds))
      if (!missed.has(sound) && own(all, sound)) all[sound][1] = Math.min(enough, all[sound][1] + 1)
    if (!Object.keys(all).length) return
    try {
      localStorage.setItem(key, JSON.stringify(all))
    } catch {
      // Only this list is lost.
    }
  }
  const open = () =>
    Object.entries(read())
      .filter(([, [, clear]]) => clear < enough)
      .sort(([, a], [, b]) => b[0] - a[0])
      .map(([sound, [missed, clear]]) => ({ sound, missed, clear }))
  const clear = (sound) => read()[sound]?.[1] ?? 0
  const name = (sound) => (sound.includes('+') ? sound.split('+').map(nameSound).join(' liền ') : nameSound(sound) + ' · ' + guide[sound][0])
  const tip = (sound) => (sound.includes('+') ? 'Đọc liền hai phụ âm, không thêm “ờ” ở giữa.' : guide[sound][1])
  // Sentences with this sound, from the reading list, the lessons and the conversations.
  function lines(sound) {
    const all = [
      ...readAloudLines,
      ...(typeof courseUnits === 'undefined' ? [] : courseUnits.flatMap((unit) => unit.speak ?? [])),
      ...(typeof talkSituations === 'undefined' ? [] : talkSituations.flatMap((x) => x.turns.flatMap((turn) => turn.replies))),
    ].filter((line) => pronounce.judged(line.sounds).includes(sound))
    if (!all.length) return []
    // Another round starts further on. A rare sound repeats its few sentences.
    const from = (read()[sound]?.[0] ?? 0) - 1
    return Array.from({ length: Math.max(enough, Math.min(5, all.length)) }, (_, i) => all[(Math.max(0, from) * 5 + i) % all.length])
  }
  function report() {
    const rows = open()
    return rows.length ? ['', '## Âm đọc chưa rõ (model nghe, có thể nhầm)', ...rows.map((x) => '- ' + name(x.sound) + ': ' + x.missed + ' lần, sau đó rõ ' + x.clear + '/' + enough + ' lần liền')] : []
  }
  return { note, open, clear, enough, name, tip, lines, report }
})()
// The model's symbols as learners know them from dictionaries.
const dictionarySign = { ʧ: 'tʃ', ʤ: 'dʒ', ɹ: 'r', ɝ: 'ɜr', ɾ: 't' }
const signOf = (sound) => dictionarySign[sound] ?? sound
// At most two words, so that one recording never reads like a list of failures.
function readAgain(words, unclear) {
  return unclear.slice(0, 2).map(({ word, sounds }) => {
    const pushed = sounds.find((x) => x.includes('+'))?.split('+').map(nameSound)
    const advice = pushed
      ? 'đọc liền ' + pushed.join(' và ') + ', không thêm “ờ” ở giữa'
      : 'nghe chưa rõ âm ' + [...new Set(sounds.map(nameSound))].join(', ')
    return '“' + words[word] + '” ' + advice + '.'
  })
}
// A lesson passes its own lines and what to do after the last one. The returned function ends the activity.
function readAloud(stage, { lines = readAloudLines, done, wordMode = false } = {}) {
  let at = done ? 0 : readAloudAt()
  // Changes with every sentence and on closing, so a late answer from the browser is ignored.
  let turn = 0
  let stop = null
  let clipUrl = ''
  let ownClip = null
  // One sound practised in other sentences, and where to go back to.
  let drill = null
  function practise(sound) {
    drill = { sound, lines, at, back: drill }
    lines = soundBook.lines(sound)
    at = 0
    show()
    stage.querySelector('.playClip').focus()
  }
  // One word on its own, then the sentence it came from again.
  function practiseWord(word, sounds, missed, sentence) {
    drill = { word, missed, sentence, right: 0, lines, at, back: drill }
    lines = [{ en: word, vi: 'Trong câu: ' + sentence, sounds: pronounce.alone(sounds) }]
    at = 0
    show()
    stage.querySelector('.playClip').focus()
  }
  function endDrill() {
    ;({ lines, at, back: drill } = drill)
    show()
    stage.querySelector('.playClip').focus()
  }

  // The speech model stays open from sentence to sentence, until this activity closes.
  let speech = null
  let speechState = 'off' // off, loading, on or failed
  let speechDone = 0
  let speechCached = false
  let gone = false
  let drawSpeech = () => {}
  function setSpeech(state) {
    speechState = state
    drawSpeech()
  }
  async function startSpeech() {
    speechDone = 0
    setSpeech('loading')
    await pauseNano()
    if (gone) return
    const mine = (speech = openSpeech((done) => {
      speechDone = done
      drawSpeech()
    }))
    try {
      await mine.ready
      speechCached = await speechSaved()
      if (speech === mine) setSpeech('on')
    } catch (error) {
      if (speech !== mine) return
      console.warn(error)
      closeSpeech()
      setSpeech('failed')
    }
  }
  function closeSpeech() {
    const open = speech
    speech = null
    open?.close()
    if (!wordMode && speechConfig) resumeNano()
  }
  async function removeSpeech() {
    closeSpeech()
    speechCached = false
    setSpeech('off')
    await forgetSpeech()
  }

  function dropClip() {
    if (ownClip) {
      // Unload it first: the browser may still be reading the address.
      ownClip.onended = ownClip.onerror = null
      ownClip.removeAttribute('src')
      ownClip.load()
      ownClip = null
    }
    if (clipUrl) URL.revokeObjectURL(clipUrl)
    clipUrl = ''
  }
  function leave() {
    turn++
    stop?.()
    stop = null
    dropClip()
  }
  function labelled(parent, label, key, run, style) {
    const control = action(parent, label, run, style)
    control.setAttribute('aria-keyshortcuts', key + ' Alt+' + key)
    control.dataset.key = key.toLowerCase()
    return control
  }

  function show() {
    stopReading()
    leave()
    stage.replaceChildren()
    const mine = turn
    const line = lines[at]
    const panel = add(stage, 'div', '', 'listeningPanel readPanel')
    const lastOne = at === lines.length - 1
    add(panel, 'h3', wordMode ? 'Phát âm · Tự đánh giá' : drill?.word ? 'Luyện từ' : (drill ? 'Luyện âm ' + soundBook.name(drill.sound) + ' · câu ' : 'Câu ') + (at + 1) + ' / ' + lines.length)
    const text = add(panel, 'p', '', 'readLine')
    const words = line.en.split(' ')
    const spans = words.map((word, i) => {
      if (i) text.append(' ')
      const span = add(text, 'span', word)
      if (drill?.sound && pronounce.judged(line.sounds.split(' ')[i]).includes(drill.sound)) span.classList.add('readFocus')
      return span
    })
    text.lang = 'en'
    if (wordMode && line.ipa) add(panel, 'span', line.ipa, 'readSounds')
    add(panel, 'span', line.vi, 'readMeaning')
    if (drill?.word) {
      add(panel, 'span', '/' + line.sounds.split('_').map((x) => signOf(x.replace('?', '').split('/')[0])).join('') + '/', 'readSounds')
      for (const sound of drill.missed) add(panel, 'span', nameSound(sound.split('+')[0]) + (sound.includes('+') ? ' liền ' + nameSound(sound.split('+')[1]) : '') + ': ' + soundBook.tip(sound), 'readTip')
    } else if (drill || line.tip) add(panel, 'span', 'Chú ý: ' + (drill ? soundBook.tip(drill.sound) : line.tip), 'readTip')
    const controls = add(panel, 'div', '', 'choices')
    const sample = labelled(controls, '▶ Nghe mẫu', 'L', null, 'playClip')
    const sampleFile = line.clip ? 'audio/toeic/' + line.clip + '.mp3' : recordingOf(line.en)
    bindReader(sample, () => line.en, 1, line.clip && sampleFile)
    if (wordMode || drill?.word) bindReader(labelled(controls, 'Nghe chậm', 'S', null, 'chip'), () => line.en, 0.7)
    const rec = labelled(controls, '● Thu giọng bạn', 'R', () => (stop ? stop() : record()), 'chip')
    const own = labelled(controls, '▶ Giọng bạn', 'G', playOwn, 'chip')
    rec.setAttribute('aria-keyshortcuts', 'Backspace R Alt+R')
    own.hidden = true
    const meter = add(panel, 'meter', '', 'readMeter')
    meter.hidden = true
    meter.setAttribute('aria-label', 'Âm lượng micro')
    const status = add(panel, 'p', '', 'readStatus')
    status.setAttribute('role', 'status')
    const detail = add(panel, 'div', '', 'readDetail')
    const chart = add(panel, 'div', '', 'readChart')
    if (!wordMode && speechConfig && speechFits()) speechOffer(add(panel, 'div', '', 'readSpeech'))
    if (wordMode && sampleFile) {
      const both = labelled(controls, '▶ Mẫu rồi giọng bạn', 'B', () => playBoth(both), 'chip')
      both.hidden = true
    }
    const next = wordMode ? null : labelled(
      stage,
      drill?.word ? 'Đọc lại cả câu' : drill && lastOne ? 'Xong phần luyện âm' : done && lastOne ? 'Xong phần đọc to' : 'Câu tiếp theo',
      'N',
      () => {
        if (drill && lastOne) return endDrill()
        if (done && lastOne) return done()
        at = (at + 1) % lines.length
        try {
          if (!done && !drill) localStorage.setItem(readKey, at)
        } catch {
          // Only the place is lost.
        }
        show()
        stage.querySelector('.playClip').focus()
      },
      'primary',
    )
    if (wordMode) {
      status.textContent = 'Nghe mẫu, đọc theo rồi so âm cuối và trọng âm. Bạn có thể đọc không cần micro.'
      const grading = add(stage, 'div', '', 'choices wordGrade')
      action(grading, 'Cần luyện lại', () => done(false))
      action(grading, 'Mình đọc giống mẫu', () => done(true), 'primary')
      add(stage, 'small', 'L · Nghe mẫu    S · Nghe chậm    R · Thu hoặc dừng    G · Nghe lại', 'keyHint readKeys')
      add(stage, 'p', 'Bạn tự đánh giá phát âm. Bản thu chỉ ở trên thiết bị và được bỏ khi rời từ này.', 'muted')
      sample.focus()
      return
    }
    if (drill?.sound) action(stage, 'Thôi luyện âm này', endDrill, 'chip')
    add(
      stage,
      'small',
      altName + ' L · Nghe mẫu     ' + speakKey + ' · Thu, dừng     ' + altName + ' G · Giọng bạn     ' + altName + ' N · Câu tiếp',
      'keyHint readKeys',
    )
    add(stage, 'p', (speechConfig ? 'Model chỉ xét phụ âm, chưa xét nguyên âm và trọng âm, nên bạn vẫn nên so với mẫu và xem đường giọng. ' : '') + 'Bản thu chỉ nằm trên máy này và mất khi sang câu khác.', 'muted')
    const book = add(stage, 'div')
    drawBook()

    function drawBook() {
      book.replaceChildren()
      const rows = done || drill ? [] : soundBook.open().filter((x) => soundBook.lines(x.sound).length)
      book.className = rows.length ? 'soundBook' : ''
      if (!rows.length) return
      add(book, 'h3', 'Âm cần luyện')
      add(book, 'p', 'Bấm một âm để luyện trong vài câu khác. Đọc rõ ' + soundBook.enough + ' lần liền thì âm ra khỏi danh sách. Model đôi khi nghe nhầm.', 'muted')
      const row = add(book, 'div', '', 'choices')
      for (const { sound, clear } of rows.slice(0, 8))
        add(action(row, soundBook.name(sound), () => practise(sound), 'chip'), 'small', clear + ' / ' + soundBook.enough)
    }

    function speechOffer(box) {
      const note = add(box, 'p')
      note.setAttribute('role', 'status')
      const bar = add(box, 'progress')
      bar.max = 1
      bar.setAttribute('aria-label', 'Tiến độ tải model nghe')
      const start = action(box, '', startSpeech, 'chip')
      const remove = action(box, 'Xóa model nghe khỏi máy', removeSpeech, 'chip')
      const credits = add(box, 'a', 'Nguồn và giấy phép')
      credits.href = 'speako/licenses.txt'
      drawSpeech = () => {
        const state = speechState
        const hadFocus = [start, remove].includes(document.activeElement)
        bar.hidden = state !== 'loading'
        if (speechDone) bar.value = speechDone
        else bar.removeAttribute('value')
        start.hidden = state === 'loading' || state === 'on'
        start.textContent = speechCached ? 'Bật nghe thử phát âm' : 'Tải model nghe (' + speechSize + ')'
        remove.hidden = state !== 'on'
        const percent = Math.floor(speechDone * 100)
        // A button that hides while it has the focus would take the keys with it.
        if (hadFocus) rec.focus()
        note.textContent = {
          off: 'Nghe thử phát âm (bản thử): sau khi thu, trang chỉ ra từ nên đọc lại. Tải một lần, giọng của bạn không rời máy này.',
          loading:
            speechDone && speechDone < 1
              ? 'Đang tải model nghe · ' + percent + '%. Bạn vẫn luyện đọc được.'
              : 'Đang mở model nghe…',
          on: '✓ Model nghe đang bật (bản thử), đôi khi nghe nhầm.' + (nanoReturns ? ' Gia sư Nano tạm đóng cho nhẹ máy.' : ''),
          failed: 'Không mở được model nghe. Bạn vẫn nghe mẫu và tự so giọng được.',
        }[state]
      }
      drawSpeech()
    }
    function mark(unclear) {
      spans.forEach((span, i) => span.classList.toggle('readAgain', unclear.some((x) => x.word === i)))
    }
    // The words that were unclear: how they should sound and what the model heard.
    function showSounds(plain, found, heard) {
      const rows = pronounce.compare(line.sounds, heard)
      found.forEach(({ word, sounds }, i) => {
        const row = add(detail, 'div', '', 'soundRow')
        add(row, 'b', plain[word]).lang = 'en'
        const want = add(row, 'span', 'Chuẩn ')
        const got = add(row, 'span', 'Máy nghe ')
        const wanted = add(want, 'span', '/', 'readSounds')
        const spoken = add(got, 'span', '/', 'readSounds')
        for (const x of rows[word]) {
          if (x.want) add(wanted, 'span', signOf(x.want), x.bad ? 'aim' : '')
          if (x.got || x.bad) add(spoken, 'span', x.got ? signOf(x.got) : '–', x.bad ? 'off' : '')
        }
        wanted.append('/')
        spoken.append('/')
        if (drill?.word) return
        const go = () => practiseWord(plain[word], line.sounds.split(' ')[word], sounds, line.en)
        const control = i ? action(row, 'Luyện từ này', go, 'chip') : labelled(row, 'Luyện từ này', 'W', go, 'chip')
        control.setAttribute('aria-label', 'Luyện từ ' + plain[word])
        if (!i) add(control, 'kbd', altName + ' W')
      })
      add(detail, 'p', 'Đỏ là âm chưa khớp, – là âm không nghe thấy. Nguyên âm chỉ để tham khảo vì model hay nghe nhầm.', 'muted')
    }
    async function listen(blob) {
      status.textContent = 'Đang nghe bản thu…'
      const asked = clipUrl
      let message
      let unclear = []
      let result = ''
      let sounds = null
      try {
        const heard = await speech.hear(blob)
        const found = heard && pronounce.review(line.sounds, heard)
        const plain = words.map((x) => x.replace(/[.,?!]$/, ''))
        if (!heard) message = noVoice(speech)
        else if (!found) message = 'Chưa nghe ra ' + (drill?.word ? 'từ' : 'câu') + ' này. Bạn thử đọc lại chậm hơn nhé.'
        else if (!found.length) {
          result = 'clear'
          message = drill?.word ? '✓ Rõ rồi.' : '✓ Bạn đọc rõ cả ' + words.length + ' từ. Sang câu tiếp theo được rồi.'
        }
        else {
          unclear = found
          sounds = heard
          result = 'unclear'
          message = (drill?.word ? '' : 'Rõ ' + (words.length - found.length) + ' / ' + words.length + ' từ. ') + readAgain(plain, found).join(' ') + ' Nghe mẫu rồi thử lại nhé.'
        }
        if (found && turn === mine && clipUrl === asked) {
          // Saying one word again and again is practice, not proof that the sound is learned.
          if (drill?.word) {
            drill.right = found.length ? 0 : drill.right + 1
            if (drill.right) message = drill.right < 2 ? '✓ Rõ rồi. Đọc lại một lần nữa cho chắc.' : '✓ Rõ ' + drill.right + ' lần liền. Giờ đọc lại cả câu nhé.'
          } else soundBook.note(line.sounds, found)
          const clear = drill?.sound && soundBook.clear(drill.sound)
          if (clear) message = 'Âm ' + nameOfDrill() + (clear < soundBook.enough ? ' rõ ' + clear + ' / ' + soundBook.enough + ' lần. ' : ' đã rõ ' + clear + ' lần liền, ra khỏi danh sách. ') + message
          drawBook()
        }
      } catch (error) {
        console.warn(error)
        message = 'Model chưa nghe được bản thu này. Bạn tự nghe và so với mẫu nhé.'
      }
      // A newer recording or sentence has taken over.
      if (turn !== mine || clipUrl !== asked) return
      mark(unclear)
      status.className = 'readStatus ' + result
      status.textContent = message
      detail.replaceChildren()
      if (sounds) showSounds(words.map((x) => x.replace(/[.,?!]$/, '')), unclear, sounds)
      if (drill?.right > 1) next.focus()
    }

    // The melody of the sample and of this recording. It needs no speech model.
    const soundOf = async (data) => (await new OfflineAudioContext(1, 1, 16000).decodeAudioData(data)).getChannelData(0)
    let sampleLine = null
    async function drawMelody(blob) {
      // A page opened from disk cannot read its own files, and one word is too short for a melody.
      if (drill?.word || !sampleFile || location.protocol === 'file:') return
      const asked = clipUrl
      try {
        sampleLine ??= melody.trace(await soundOf(await (await fetch(sampleFile)).arrayBuffer()), 16000)
        const mine = melody.trace(await soundOf(await blob.arrayBuffer()), 16000)
        if (clipUrl !== asked || !chart.isConnected || !sampleLine || !mine) return
        const said = melody.notes(sampleLine, mine).join(' ') || 'Độ lên xuống và tốc độ khá gần với mẫu.'
        const reach = melody.reach(sampleLine, mine)
        const shape = (own) => '<path class="' + (own ? 'ownLine' : 'sampleLine') + '" d="' + melody.shapes(own ? mine : sampleLine, 600, 110, reach) + '"/>'
        const head = add(chart, 'div', '', 'chartHead')
        add(head, 'b', 'Lên xuống giọng')
        add(head, 'span', 'Mẫu', 'sampleLine')
        add(head, 'span', 'Bạn', 'ownLine')
        const both = labelled(head, '▶ Nghe mẫu rồi giọng bạn', 'B', () => playBoth(both), 'chip')
        add(both, 'kbd', altName + ' B')
        const picture = add(chart, 'div')
        picture.innerHTML = '<svg viewBox="0 0 600 110" preserveAspectRatio="none" role="img">' + shape(false) + shape(true) + '</svg>'
        picture.firstChild.setAttribute('aria-label', 'Đường lên xuống giọng của mẫu và của bạn. ' + said)
        add(chart, 'p', said, 'chartNote')
        add(chart, 'p', 'Đường cao là giọng cao, đường dày là đọc to. Một câu có nhiều cách lên xuống giọng đúng, nên chỉ dùng để so sánh.', 'muted')
      } catch (error) {
        console.warn(error) // Only the picture is missing.
      }
    }
    function playBoth(control) {
      const again = current?.control === control
      stopReading()
      if (again) return
      const reading = { control, label: [...control.childNodes], status: {}, clip: new Audio(sampleFile) }
      current = reading
      control.textContent = '■ Dừng'
      const end = () => current === reading && stopReading()
      const play = () => reading.clip.play().catch(end)
      reading.clip.onerror = end
      reading.clip.onended = () => {
        if (current !== reading) return
        // Kept with the recording, so that it is unloaded together with it.
        reading.clip = ownClip = new Audio(clipUrl)
        reading.clip.onended = reading.clip.onerror = end
        play()
      }
      play()
    }

    const nameOfDrill = () => soundBook.name(drill.sound).split(' · ')[0]
    function busy(on) {
      const buttons = wordMode ? stage.querySelectorAll('.choices button') : [sample, own, next]
      for (const control of buttons) if (control !== rec) control.disabled = on
    }
    function ready() {
      stop = null
      busy(false)
      rec.disabled = false
      rec.classList.remove('recording')
      rec.textContent = clipUrl ? '● Thu lại' : '● Thu giọng bạn'
    }
    function playOwn() {
      const again = current?.control === own
      stopReading()
      if (again) return
      const clip = (ownClip = new Audio(clipUrl))
      const reading = { control: own, label: [...own.childNodes], status: {}, clip } // Its end must not clear the result.
      current = reading
      own.textContent = '■ Dừng'
      clip.onended = clip.onerror = () => {
        if (current === reading) stopReading()
      }
      clip.play().catch(() => {
        if (current !== reading) return
        stopReading()
        status.textContent = 'Không phát được bản thu này. Bạn thu lại nhé.'
      })
    }
    async function record() {
      stopReading() // The sample must not end up in the recording.
      mark([])
      detail.replaceChildren()
      chart.replaceChildren()
      status.className = 'readStatus'
      status.textContent = ''
      busy(true)
      rec.disabled = true
      let stream, context, watch
      try {
        if (!window.MediaRecorder || !navigator.mediaDevices) throw Error()
        stream = await navigator.mediaDevices.getUserMedia({
          // Noise filters also remove the soft final sounds that the model listens for.
          audio: speech ? { echoCancellation: false, noiseSuppression: false } : true,
        })
        if (turn !== mine) return release()
        const recorder = new MediaRecorder(stream)
        const chunks = []
        recorder.ondataavailable = (event) => chunks.push(event.data)
        recorder.onstop = () => {
          clearTimeout(timer)
          release()
          if (turn !== mine) return
          const blob = new Blob(chunks, { type: recorder.mimeType })
          if (blob.size) {
            dropClip()
            clipUrl = URL.createObjectURL(blob)
            own.hidden = false
            if (wordMode) {
              const both = controls.querySelector('[data-key="b"]')
              if (both) both.hidden = false
            } else drawMelody(blob)
            if (speechState === 'on') listen(blob)
            else status.textContent = wordMode ? 'Nghe lại và so với mẫu. Bạn có thể thu lại trước khi tự đánh giá.' :
              'Nghe giọng bạn rồi nghe mẫu, so từng từ. Chưa giống thì thu lại.'
          } else status.textContent = 'Chưa thu được tiếng. Bạn thử lại nhé.'
          ready()
          rec.focus()
        }
        recorder.start()
        showLevel()
        const timer = setTimeout(() => stop?.(), readLimit)
        stop = () => recorder.state === 'recording' && recorder.stop()
        rec.disabled = false
        rec.classList.add('recording')
        rec.textContent = '■ Dừng'
        status.textContent = 'Đang thu, tối đa 8 giây.'
        rec.focus()
      } catch (error) {
        release()
        if (turn !== mine) return
        ready()
        status.textContent = micProblem(error) + ' Bạn vẫn có thể nghe mẫu và đọc theo.'
        rec.focus()
      }
      function release() {
        clearInterval(watch)
        meter.hidden = true
        if (context && context.state !== 'closed') context.close()
        stream?.getTracks().forEach((track) => track.stop())
      }
      // Shows that the microphone works while there is still time to do something about it.
      function showLevel() {
        context = new AudioContext()
        const input = context.createAnalyser()
        context.createMediaStreamSource(stream).connect(input)
        const wave = new Float32Array(input.fftSize)
        const from = Date.now()
        let top = 0
        meter.value = 0
        meter.hidden = false
        watch = setInterval(() => {
          input.getFloatTimeDomainData(wave)
          const level = wave.reduce((most, x) => Math.max(most, Math.abs(x)), 0)
          top = Math.max(top, level)
          // Loudness is felt in steps, so a soft voice still moves the bar.
          meter.value = level > 0.0005 ? 1 + Math.log10(level) / 3.3 : 0
          if (context.state === 'running' && top < 0.0005 && Date.now() - from > 2000)
            status.textContent = 'Micro chưa gửi tiếng nào. Kiểm tra micro đang chọn, nút tắt tiếng hoặc tai nghe Bluetooth.'
        }, 80)
      }
    }
  }

  extra.onkeydown = (event) => {
    if (event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
    const control = stage.querySelector('[data-key="' + CSS.escape(recordingKey(event)) + '"]')
    if (!control || control.hidden || control.disabled) return
    event.preventDefault()
    control.click()
  }
  function end() {
    if (gone) return
    gone = true
    extra.removeEventListener('close', end)
    removeEventListener('pagehide', leave)
    leave()
    closeSpeech()
  }
  extra.addEventListener('close', end)
  addEventListener('pagehide', leave, { once: true })
  show()
  // The learner chose the model on an earlier visit, so it opens by itself.
  if (!wordMode && speechConfig && speechFits())
    speechSaved().then((saved) => {
      speechCached = saved
      if (saved && !gone && speechState === 'off') startSpeech()
    })
  return end
}
addRoute([
  'Luyện đọc',
  'Nghe mẫu, thu và so giọng',
  '#d8eef0',
  '#1f6570',
  'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5 11a7 7 0 0 0 14 0M12 18v3',
  () => openExtra('readAloud'),
])
byId('homeHint').textContent = byId('homeHint').textContent.replace('1–6', '1–7')
