// "Nói": the learner says the sentence instead of typing it. The text lands in the editable box and
// is checked only when the learner asks, because the model can mishear, or quietly correct, a mistake.
// The build fills in dictationConfig. Recordings are never stored.
;(() => {
  if (!window.MediaRecorder || !navigator.mediaDevices || !window.DecompressionStream) return
  const store = 'daylish-dictation'
  const model = new URL(dictationConfig.model, location.href).href
  const size = Math.round(dictationConfig.size / 1e6) + ' MB'
  const limit = 30000
  const button = document.createElement('button')
  button.id = 'dictate'
  button.className = 'chip'
  byId('tools').prepend(button)
  const box = document.createElement('div')
  box.id = 'dictation'
  byId('tools').after(box)
  const note = add(box, 'p', '', 'muted')
  note.setAttribute('role', 'status')
  const remove = action(box, 'Xóa phần nghe khỏi máy', forget, 'chip')
  const credits = add(box, 'a', 'Nguồn và giấy phép')
  credits.href = 'dictation/licenses.txt'

  let saved = false
  let state = 'idle' // idle, loading, recording or writing
  let worker = null
  let ready = null
  let waiting = null
  let nextId = 0
  let stop = null // Ends the recording and uses it.
  let cancel = null // Ends it without using it.

  function show(next, message = '') {
    state = next
    button.disabled = next === 'loading' || next === 'writing'
    button.classList.toggle('recording', next === 'recording')
    button.textContent = {
      idle: saved ? '● Nói' : '● Nói thay vì gõ (tải ' + size + ')',
      loading: 'Đang tải phần nghe…',
      recording: '■ Nói xong',
      writing: 'Đang chép lại…',
    }[next]
    note.textContent = message
    remove.hidden = credits.hidden = !(saved && next === 'idle')
  }

  function close(error) {
    worker?.terminate()
    worker = ready = null
    waiting?.reject(error)
    waiting = null
  }
  function open() {
    if (ready) return ready
    const mine = (worker = new Worker('dictation/worker.js', { type: 'module' }))
    ready = new Promise((resolve, reject) => {
      const fail = (error) => {
        reject(error)
        if (worker === mine) close(error)
      }
      mine.onerror = () => fail(new Error('The dictation worker stopped'))
      mine.onmessage = ({ data }) => {
        if (data.type === 'progress') {
          if (state === 'loading') note.textContent = 'Đang tải phần nghe · ' + Math.floor(data.done * 100) + '%'
        } else if (data.type === 'ready') resolve()
        else if (data.id === undefined) fail(new Error(data.message))
        else if (waiting?.id === data.id) {
          const { resolve: done, reject: failed } = waiting
          waiting = null
          if (data.type === 'error') failed(new Error(data.message))
          else done(data.text)
        }
      }
    })
    ready.catch(() => {}) // Reported where it is awaited.
    mine.postMessage({ type: 'load', url: model, size: dictationConfig.size, store })
    return ready
  }

  async function download() {
    show('loading', 'Tải một lần. Giọng của bạn không rời máy này.')
    try {
      await open()
      saved = true
      show('idle', 'Xong. Bấm Nói rồi nói một câu tiếng Anh.')
    } catch (error) {
      console.warn(error)
      show('idle', 'Chưa tải được phần nghe. Bạn thử lại, hoặc gõ câu như bình thường.')
    }
  }
  async function forget() {
    close(new Error('removed'))
    await caches.delete(store).catch(() => {})
    saved = false
    show('idle', 'Đã xóa phần nghe khỏi máy.')
    button.focus()
  }

  const away = () => byId('lesson').hidden || Boolean(document.querySelector('dialog[open]'))
  async function record() {
    stopReading() // The other voice must not end up in the recording.
    const asked = byId('question').textContent
    let stream, timer, watch
    let dropped = false
    const release = () => {
      clearTimeout(timer)
      clearInterval(watch)
      removeEventListener('pagehide', cancel)
      stream?.getTracks().forEach((track) => track.stop())
      stop = cancel = null
    }
    cancel = () => {
      dropped = true
      release()
      show('idle')
    }
    addEventListener('pagehide', cancel)
    show('recording', 'Đang mở micro…')
    // Leaving the exercise must also turn the microphone off.
    watch = setInterval(() => (away() || byId('question').textContent !== asked) && cancel?.(), 200)
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (dropped) return opened.getTracks().forEach((track) => track.stop())
      stream = opened
      const recorder = new MediaRecorder(stream)
      const chunks = []
      recorder.ondataavailable = (event) => chunks.push(event.data)
      recorder.onstop = () => {
        if (dropped) return
        release()
        write(new Blob(chunks, { type: recorder.mimeType }), asked)
      }
      recorder.start()
      stop = () => recorder.state === 'recording' && recorder.stop()
      timer = setTimeout(stop, limit)
      note.textContent = 'Đang nghe, tối đa 30 giây. Nói xong thì bấm lại nút.'
      open() // Opens the saved model while the learner is speaking.
    } catch (error) {
      if (dropped) return
      release()
      show('idle', micProblem(error) + ' Bạn vẫn gõ câu được.')
    }
  }

  async function write(blob, asked) {
    show('writing')
    const left = () => away() || byId('question').textContent !== asked
    try {
      const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await blob.arrayBuffer())
      const samples = audio.getChannelData(0).slice()
      await open()
      const text = await new Promise((resolve, reject) => {
        waiting = { id: nextId++, resolve, reject }
        worker.postMessage({ type: 'write', id: waiting.id, samples }, [samples.buffer])
      })
      if (left()) return show('idle')
      if (!text) return show('idle', 'Chưa nghe ra câu nào. Bạn nói gần micro hơn rồi thử lại.')
      // The earlier text stays under "Hoàn tác".
      setDraft(text.slice(0, field.maxLength))
      show('idle', 'App có thể nghe nhầm hoặc tự sửa lỗi của bạn. Sửa lại cho đúng lời bạn nói, rồi bấm Kiểm tra câu.')
    } catch (error) {
      console.warn(error)
      show('idle', left() ? '' : 'Chưa chép được bản thu này. Bạn thử lại hoặc gõ câu.')
    }
  }

  button.onclick = () => {
    if (state === 'recording') return stop ? stop() : cancel?.()
    if (state === 'idle') saved ? record() : download()
  }
  show('idle')
  if (window.caches)
    caches
      .match(model, { cacheName: store })
      .then((found) => {
        if (!found || state !== 'idle') return
        saved = true
        show('idle')
      })
      .catch(() => {})
})()
