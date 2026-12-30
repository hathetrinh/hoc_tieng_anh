// Opens the speech model for "Luyện đọc". The build fills in speechConfig.
const speechStore = 'daylish-speech'
const speechModel = new URL(speechConfig.model, location.href).href
const speechSize = Math.round(speechConfig.size / 1e6) + ' MB'
// The model needs about 1 GB of memory, so phones and tablets are left out for now.
const speechFits = () => matchMedia('(hover: hover) and (pointer: fine)').matches
async function speechSaved() {
  try {
    return Boolean(await caches.match(speechModel, { cacheName: speechStore }))
  } catch {
    return false
  }
}
const forgetSpeech = () => caches.delete(speechStore)

// Why a recording had no voice. A microphone that sends nothing is not the same as a silent reader.
const noVoice = (speech) =>
  speech?.silent
    ? 'Micro không gửi tiếng nào. Kiểm tra micro đang chọn, nút tắt tiếng hoặc tai nghe Bluetooth rồi thu lại.'
    : 'Chưa nghe thấy tiếng nói. Bạn thu lại nhé.'
// Tells when a pause follows speech. Voices and microphones differ a lot in loudness, so a sound
// counts as voice next to the loudest one so far, not above a fixed level.
function pauseAfterVoice(quiet) {
  let top = 0
  let low = Infinity
  let voiced = 0
  let last = 0
  return (level, now) => {
    top = Math.max(top, level)
    if (level > 0) low = Math.min(low, level)
    // Even noise has no loud and quiet parts.
    if (top > 0.001 && top > low * 4 && level > top * 0.15) {
      voiced++
      last = now
    }
    return voiced >= 3 && now - last > quiet
  }
}

function openSpeech(progress) {
  const worker = new Worker(new URL('speako/worker.js', location.href), { type: 'module' })
  const waiting = new Map()
  let nextId = 0
  let opened, failed
  const ready = new Promise((resolve, reject) => ([opened, failed] = [resolve, reject]))
  function fail(error) {
    failed(error)
    for (const { reject } of waiting.values()) reject(error)
    waiting.clear()
  }
  worker.onerror = () => fail(new Error('The speech worker stopped'))
  worker.onmessage = ({ data }) => {
    if (data.type === 'progress') return progress(data.done)
    if (data.type === 'ready') return opened()
    if (data.id === undefined) return fail(new Error(data.message))
    const asked = waiting.get(data.id)
    waiting.delete(data.id)
    if (data.type === 'error') asked?.reject(new Error(data.message))
    else asked?.resolve(data.frames)
  }
  worker.postMessage({ type: 'load', url: speechModel, size: speechConfig.size, store: speechStore })
  const speech = {
    ready,
    silent: false, // The last recording was empty.
    // The sounds in a recording, or null when it holds no voice.
    async hear(blob) {
      const audio = await new OfflineAudioContext(1, 1, 16000).decodeAudioData(await blob.arrayBuffer())
      const samples = audio.getChannelData(0).slice()
      // Soft voices are fine: the model evens out loudness and hears nothing in plain noise.
      // Only a recording without any signal is left out.
      speech.silent = samples.reduce((top, x) => Math.max(top, Math.abs(x)), 0) < 0.0005
      if (speech.silent) return null
      const frames = await new Promise((resolve, reject) => {
        waiting.set(nextId, { resolve, reject })
        worker.postMessage({ type: 'hear', id: nextId++, samples }, [samples.buffer])
      })
      const heard = pronounce.collapse(frames)
      return heard.length ? heard : null
    },
    close() {
      worker.terminate()
      fail(new Error('closed'))
    },
  }
  return speech
}
