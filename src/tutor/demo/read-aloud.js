// "Luyện đọc": hear the sample, record, then compare the two. Nothing is graded, and
// the recording stays in this page's memory until the next sentence.
const readKey = 'daylish.v8.readAloud.' + profile
const readLimit = 8000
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
function readAloud(stage) {
  let at = readAloudAt()
  // Changes with every sentence and on closing, so a late answer from the browser is ignored.
  let turn = 0
  let stop = null
  let clipUrl = ''
  let ownClip = null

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
    const line = readAloudLines[at]
    const panel = add(stage, 'div', '', 'listeningPanel readPanel')
    add(panel, 'h3', 'Câu ' + (at + 1) + ' / ' + readAloudLines.length)
    const text = add(panel, 'p', line.en, 'readLine')
    text.lang = 'en'
    add(panel, 'span', line.vi, 'readMeaning')
    add(panel, 'span', 'Chú ý: ' + line.tip, 'readTip')
    const controls = add(panel, 'div', '', 'choices')
    const sample = labelled(controls, '▶ Nghe mẫu', 'L', null, 'playClip')
    bindReader(sample, () => line.en, 1)
    const rec = labelled(controls, '● Thu giọng bạn', 'R', () => (stop ? stop() : record()), 'chip')
    const own = labelled(controls, '▶ Giọng bạn', 'G', playOwn, 'chip')
    own.hidden = true
    const status = add(panel, 'p', '', 'readStatus')
    status.setAttribute('role', 'status')
    const next = labelled(
      stage,
      'Câu tiếp theo',
      'N',
      () => {
        at = (at + 1) % readAloudLines.length
        try {
          localStorage.setItem(readKey, at)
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
      altName + ' L · Nghe mẫu     ' + altName + ' R · Thu, dừng     ' + altName + ' G · Giọng bạn     ' + altName + ' N · Câu tiếp',
      'keyHint readKeys',
    )
    add(stage, 'p', 'Trang không chấm điểm. Bản thu chỉ nằm trên máy này và mất khi sang câu khác.', 'muted')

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
      status.textContent = ''
      busy(true)
      rec.disabled = true
      let stream
      try {
        if (!window.MediaRecorder || !navigator.mediaDevices) throw Error()
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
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
            status.textContent = 'Nghe giọng bạn rồi nghe mẫu, so từng từ. Chưa giống thì thu lại.'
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
    const control = stage.querySelector('[data-key="' + CSS.escape(event.key.toLowerCase()) + '"]')
    if (!control || control.hidden || control.disabled) return
    event.preventDefault()
    control.click()
  }
  extra.addEventListener('close', leave, { once: true })
  addEventListener('pagehide', leave, { once: true })
  show()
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
