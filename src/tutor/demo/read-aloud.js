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
function readAloud(stage, { lines = readAloudLines, done } = {}) {
  let at = done ? 0 : readAloudAt()
  // Changes with every sentence and on closing, so a late answer from the browser is ignored.
  let turn = 0
  let stop = null
  let clipUrl = ''
  let ownClip = null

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
    if (speechConfig) resumeNano()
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
    add(panel, 'h3', 'Câu ' + (at + 1) + ' / ' + lines.length)
    const text = add(panel, 'p', '', 'readLine')
    const words = line.en.split(' ')
    const spans = words.map((word, i) => {
      if (i) text.append(' ')
      return add(text, 'span', word)
    })
    text.lang = 'en'
    add(panel, 'span', line.vi, 'readMeaning')
    add(panel, 'span', 'Chú ý: ' + line.tip, 'readTip')
    const controls = add(panel, 'div', '', 'choices')
    const sample = labelled(controls, '▶ Nghe mẫu', 'L', null, 'playClip')
    bindReader(sample, () => line.en, 1, line.clip && 'audio/toeic/' + line.clip + '.mp3')
    const rec = labelled(controls, '● Thu giọng bạn', 'R', () => (stop ? stop() : record()), 'chip')
    const own = labelled(controls, '▶ Giọng bạn', 'G', playOwn, 'chip')
    rec.setAttribute('aria-keyshortcuts', 'Backspace R Alt+R')
    own.hidden = true
    const status = add(panel, 'p', '', 'readStatus')
    status.setAttribute('role', 'status')
    if (speechConfig && speechFits()) speechOffer(add(panel, 'div', '', 'readSpeech'))
    const next = labelled(
      stage,
      done && at === lines.length - 1 ? 'Xong phần đọc to' : 'Câu tiếp theo',
      'N',
      () => {
        if (done && at === lines.length - 1) return done()
        at = (at + 1) % lines.length
        try {
          if (!done) localStorage.setItem(readKey, at)
        } catch {
          // Only the place is lost.
        }
        show()
        stage.querySelector('.playClip').focus()
      },
      'primary',
    )
    add(
      stage,
      'small',
      altName + ' L · Nghe mẫu     ' + speakKey + ' · Thu, dừng     ' + altName + ' G · Giọng bạn     ' + altName + ' N · Câu tiếp',
      'keyHint readKeys',
    )
    add(stage, 'p', 'Trang không chấm điểm. Bản thu chỉ nằm trên máy này và mất khi sang câu khác.', 'muted')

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
        bar.hidden = state !== 'loading'
        if (speechDone) bar.value = speechDone
        else bar.removeAttribute('value')
        start.hidden = state === 'loading' || state === 'on'
        start.textContent = speechCached ? 'Bật nghe thử phát âm' : 'Tải model nghe (' + speechSize + ')'
        remove.hidden = state !== 'on'
        const percent = Math.floor(speechDone * 100)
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
    async function listen(blob) {
      status.textContent = 'Đang nghe bản thu…'
      const asked = clipUrl
      let message
      let unclear = []
      try {
        const heard = await speech.hear(blob)
        const found = heard && pronounce.review(line.sounds, heard)
        const plain = words.map((x) => x.replace(/[.?]$/, ''))
        if (!heard) message = 'Chưa nghe thấy tiếng nói. Bạn thu lại nhé.'
        else if (!found) message = 'Chưa nghe ra câu này. Bạn thử đọc lại chậm hơn nhé.'
        else if (!found.length) message = 'Không thấy từ nào cần đọc lại. Bạn nghe lại rồi so với mẫu nhé.'
        else {
          unclear = found.slice(0, 2)
          message = readAgain(plain, unclear).join(' ') + ' Nghe mẫu rồi thử lại nhé.'
        }
      } catch (error) {
        console.warn(error)
        message = 'Model chưa nghe được bản thu này. Bạn tự nghe và so với mẫu nhé.'
      }
      // A newer recording or sentence has taken over.
      if (turn !== mine || clipUrl !== asked) return
      mark(unclear)
      status.textContent = message
    }

    function busy(on) {
      for (const control of [sample, own, next]) control.disabled = on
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
      const reading = { control: own, label: [...own.childNodes], status, clip }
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
      status.textContent = ''
      busy(true)
      rec.disabled = true
      let stream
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
            if (speechState === 'on') listen(blob)
            else status.textContent = 'Nghe giọng bạn rồi nghe mẫu, so từng từ. Chưa giống thì thu lại.'
          } else status.textContent = 'Chưa thu được tiếng. Bạn thử lại nhé.'
          ready()
          rec.focus()
        }
        recorder.start()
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
        stream?.getTracks().forEach((track) => track.stop())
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
  if (speechConfig && speechFits())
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
