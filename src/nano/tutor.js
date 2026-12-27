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
nanoCredits.href = 'licenses.txt'
const nanoModel = new URL(nanoConfig.model, location.href).href
const nanoSize = Math.round(nanoConfig.size / 1e6) + ' MB'
const sampleScope = byId('scope').textContent
let engine, reading

function showNano(state, cached = false) {
  nanoBar.hidden = state !== 'loading'
  nanoStart.hidden = !['off', 'failed'].includes(state)
  nanoRemove.hidden = !(state === 'on' || (state === 'off' && cached))
  nanoStart.textContent = cached
    ? 'Bật gia sư'
    : 'Tải gia sư (khoảng ' + nanoSize + ')'
  const on = state === 'on'
  // The model corrects English only, so the Vietnamese suggestion and samples step aside.
  for (const id of ['suggest', 'topics']) byId(id).hidden = on
  byId('scope').textContent = on
    ? 'Viết một câu tiếng Anh về ngày hôm qua. Gia sư là AI, có thể bỏ sót lỗi hoặc góp ý chưa đúng.'
    : sampleScope
  nanoText.textContent = {
    off: 'Gia sư AI chấm được câu bạn tự viết. Gia sư chạy ngay trong trình duyệt, câu của bạn không rời khỏi máy.',
    loading: 'Đang mở gia sư…',
    on: 'Gia sư đang bật. Câu của bạn không rời khỏi máy.',
    failed: 'Không mở được gia sư. Bạn vẫn dùng được các câu mẫu.',
  }[state]
}
async function openEngine() {
  const { Wllama } = await import(new URL('wllama/index.min.js', location.href))
  const quiet = { debug() {}, log() {}, warn() {}, error: console.error }
  const wllama = new Wllama(
    { default: new URL('wllama/wllama.wasm', location.href).href },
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
async function startNano() {
  showNano('loading')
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
    clearFeedback()
  } catch (error) {
    console.error(error)
    await wllama?.exit().catch(() => {})
    showNano('failed')
  }
}
async function askNano(text, mode) {
  if (!text.trim()) return { kind: 'empty' }
  if (!nanoGrade.isEnglish(text)) return { kind: 'vietnamese' }
  // Only the latest check matters, so stop the one before.
  reading?.abort()
  const mine = (reading = new AbortController())
  const reply = await engine.createCompletion({
    prompt: nanoGrade.prompt('What did you do yesterday?', 'past', text),
    max_tokens: 200,
    temperature: 0,
    stop: ['<|im_end|>'],
    abortSignal: mine.signal,
  })
  const [choice] = reply.choices
  // A cut-off reply would drop the end of the learner's sentence.
  if (choice.finish_reason === 'length') return { kind: 'unsure' }
  return nanoGrade.review(text, choice.text)
}
async function removeNano() {
  reading?.abort()
  tutor = matchExample
  try {
    const wllama = engine ?? (await openEngine())
    for (const model of await savedModels(wllama)) await model.remove()
    await engine?.exit()
    engine = undefined
    clearFeedback()
    showNano('off')
  } catch (error) {
    console.error(error)
    showNano('failed')
    nanoText.textContent =
      'Không xóa được gia sư. Hãy tải lại trang rồi thử lại.'
  }
}
showNano('off')
openEngine()
  .then(savedModels)
  .then((models) => {
    const cached = models.some((x) => x.url === nanoModel)
    if (!nanoStart.hidden) showNano('off', cached)
  })
  .catch(() => {})
