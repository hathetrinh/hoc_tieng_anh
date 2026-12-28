// Runs the Nano model inside the page. Learner text never leaves the browser.
const nanoBox = document.createElement('div')
nanoBox.id = 'nano'
byId('scope').after(nanoBox)
const nanoText = add(nanoBox, 'p')
nanoText.setAttribute('role', 'status')
const nanoBar = add(nanoBox, 'progress')
nanoBar.max = 1
nanoBar.setAttribute('aria-label', 'Tiến độ tải gia sư')
const nanoButtons = add(nanoBox, 'div', '', 'choices')
const nanoStart = action(nanoButtons, '', () => startNano(), 'chip')
const nanoRemove = action(
  nanoButtons,
  'Xóa gia sư khỏi máy',
  removeNano,
  'chip',
)
const nanoCredits = add(nanoBox, 'a', 'Nguồn và giấy phép')
nanoCredits.href = 'nano/licenses.txt'
const nanoModel = new URL(nanoConfig.model, location.href).href
const nanoSize = Math.round(nanoConfig.size / 1e6) + ' MB'
const sampleScope = byId('scope').textContent
const samplePlaceholder = field.placeholder
let engine, reading, opening
// The question on screen. Nano judges the tense and the topic against it.
const yesterday = { question: 'What did you do yesterday?', time: 'past' }
let nanoQuestion = yesterday
// three.js sets this to refresh its card.
let nanoChanged = null
// The samples only know the question about yesterday.
const askSamples = (text, mode) =>
  nanoQuestion === yesterday || !text.trim()
    ? matchExample(text, mode)
    : { kind: 'unknown' }

const nanoLabel = (cached) =>
  cached ? 'Bật gia sư' : 'Tải gia sư (khoảng ' + nanoSize + ')'
function showNano(state, cached = false) {
  nanoBox.dataset.state = state
  nanoBar.hidden = state !== 'loading'
  nanoStart.hidden = !['off', 'failed'].includes(state)
  nanoRemove.hidden = !(state === 'on' || (state === 'off' && cached))
  nanoStart.textContent = nanoLabel(cached)
  const on = state === 'on'
  // The model corrects English only, so the Vietnamese suggestion and samples step aside.
  for (const id of ['suggest', 'topics', 'suggestHint']) byId(id).hidden = on
  field.placeholder = on ? 'Viết một câu tiếng Anh…' : samplePlaceholder
  byId('scope').textContent = on
    ? 'Trả lời câu hỏi bằng một câu tiếng Anh. Gia sư là AI, có thể bỏ sót lỗi hoặc góp ý chưa đúng.'
    : sampleScope
  nanoText.textContent = {
    off: 'Gia sư AI (bản thử) chấm được câu bạn tự viết. Gia sư chạy ngay trong trình duyệt, câu của bạn không rời khỏi máy.',
    loading: 'Đang mở gia sư…',
    on: '✓ Nano đang bật. Câu của bạn không rời khỏi máy.',
    failed: 'Không mở được gia sư. Bạn vẫn dùng được các câu mẫu.',
  }[state]
  nanoChanged?.()
}
async function openEngine() {
  const { Wllama } = await import(new URL('nano/wllama/index.min.js', location.href))
  const quiet = { debug() {}, log() {}, warn() {}, error: console.error }
  const wllama = new Wllama(
    { default: new URL('nano/wllama/wllama.wasm', location.href).href },
    { suppressNativeLog: true, logger: quiet, allowOffline: true },
  )
  // Safari needs the fallback build. It is served from this folder, never from the default CDN.
  wllama.setCompat(
    nanoConfig.compat
      ? { wasm: new URL(nanoConfig.compat, location.href).href }
      : null,
  )
  return wllama
}
async function savedModels(wllama) {
  return wllama.modelManager.getModels()
}
// Shows that something is happening: a reply can take several seconds on a slow device.
async function whileWaiting(label, work) {
  const started = Date.now()
  const tick = () => {
    const line = result.querySelector('.waiting')
    const seconds = Math.round((Date.now() - started) / 1000)
    if (line) line.textContent = label + (seconds > 1 ? ' ' + seconds + ' giây' : '')
  }
  queueMicrotask(tick)
  const timer = setInterval(tick, 1000)
  try {
    return await work
  } finally {
    clearInterval(timer)
  }
}
// Answers a check made while the model is still loading.
async function askWhenOpen(text, mode) {
  await whileWaiting('Đang mở gia sư, xong sẽ xem câu của bạn…', opening)
  return tutor(text, mode)
}
offerTutor = (box) => {
  add(box, 'h3', 'Gia sư Nano chưa bật')
  add(
    box,
    'p',
    'Khi chưa bật, trang chỉ nhận ra các câu mẫu. Bật Nano để xem câu bạn tự viết.',
  )
  const label = nanoStart.textContent || nanoLabel(false)
  action(
    result,
    label,
    () => {
      startNano()
      evaluateDraft('check')
    },
    'primary',
  )
}
function startNano() {
  return (opening = loadNano())
}
async function loadNano() {
  showNano('loading')
  tutor = askWhenOpen
  nanoBar.removeAttribute('value')
  let wllama
  try {
    wllama = await openEngine()
    await wllama.loadModelFromUrl(nanoModel, {
      n_ctx: 1024,
      n_gpu_layers: 0,
      progressCallback: ({ loaded, total }) => {
        nanoBar.value = loaded / total
        nanoText.textContent =
          'Đang tải gia sư · ' + Math.round((100 * loaded) / total) + '%'
      },
    })
    for (const old of await savedModels(wllama))
      if (old.url !== nanoModel) await old.remove()
    engine = wllama
    tutor = askNano
    showNano('on')
    notifyUser('Gia sư Nano đã sẵn sàng. Viết một câu rồi bấm Kiểm tra câu.')
    saveOffline()
  } catch (error) {
    console.error(error)
    tutor = askSamples
    await wllama?.exit().catch(() => {})
    showNano('failed')
  }
}
async function askNano(text, mode) {
  if (!nanoGrade.hasLetters(text)) return { kind: 'empty' }
  if (!nanoGrade.isEnglish(text)) return { kind: 'vietnamese' }
  // Asking twice about one sentence shares the reply instead of starting over.
  // The same words can be wrong for another question, so that starts again.
  const asked = nanoQuestion
  if (reading?.text !== text || reading.asked !== asked) {
    // Only the latest check matters, so stop the one before.
    reading?.stop.abort()
    const mine = (reading = { text, asked, stop: new AbortController() })
    mine.reply = readSentence(text, asked, mine.stop.signal).finally(() => {
      if (reading === mine) reading = undefined
    })
  }
  return whileWaiting('Nano đang đọc câu của bạn…', reading.reply)
}
async function readSentence(text, { question, time }, abortSignal) {
  const reply = await engine.createCompletion({
    prompt: nanoGrade.prompt(question, time, text),
    max_tokens: 200,
    temperature: 0,
    stop: ['<|im_end|>'],
    abortSignal,
  })
  const [choice] = reply.choices
  // A cut-off reply would drop the end of the learner's sentence.
  if (choice.finish_reason === 'length') return { kind: 'unsure' }
  return nanoGrade.review(text, choice.text, time)
}
// Saves the page and the whole dictionary (about 4 MB), so both open without a network.
async function saveOffline() {
  const workers = navigator.serviceWorker
  if (!workers) return
  try {
    workers.onmessage = ({ data }) => {
      if (data === 'words-saved' && nanoBox.dataset.state === 'on')
        nanoText.textContent += ' Mất mạng vẫn tra từ được.'
    }
    // Only this page: the course has no offline copy.
    await workers.register('self-study-sw.js', { scope: 'self-study.html' })
    const { active } = await workers.ready
    active.postMessage('save-words')
  } catch (error) {
    console.warn(error) // Everything still works with a network.
  }
}
async function forgetOffline() {
  const scope = await navigator.serviceWorker?.getRegistration()
  await scope?.unregister()
  if (!window.caches) return
  for (const name of await caches.keys())
    if (name.startsWith('daylish-study-')) await caches.delete(name)
}
async function removeNano() {
  reading?.stop.abort()
  tutor = askSamples
  try {
    const wllama = engine ?? (await openEngine())
    for (const model of await savedModels(wllama)) await model.remove()
    await engine?.exit()
    engine = undefined
    await forgetOffline()
    clearFeedback()
    showNano('off')
  } catch (error) {
    console.error(error)
    showNano('failed')
    nanoText.textContent =
      'Không xóa được gia sư. Hãy tải lại trang rồi thử lại.'
  }
}
tutor = askSamples
showNano('off')
openEngine()
  .then(savedModels)
  .then((models) => {
    const cached = models.some((x) => x.url === nanoModel)
    if (nanoStart.hidden) return
    // The learner chose the model on an earlier visit, so it opens by itself.
    if (cached) return startNano()
    showNano('off')
  })
  .catch(() => {})
