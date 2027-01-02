// Turns one English recording into text with TinyASR. Everything stays on this machine: the only
// requests are for the model and its engine, from this site.
const here = (name) => new URL(name, import.meta.url)
let engine, models

const unzip = (bytes) =>
  new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
async function get(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('HTTP ' + response.status)
  return response
}
async function modelBytes({ url, size, store }) {
  const cache = await caches.open(store).catch(() => null)
  const saved = await cache?.match(url).catch(() => undefined)
  if (saved) {
    const bytes = new Uint8Array(await saved.arrayBuffer())
    if (bytes.length === size) return bytes
    await cache.delete(url)
  }
  const response = await get(url)
  const bytes = new Uint8Array(size)
  let at = 0
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    bytes.set(value, at) // Throws when the file is longer than expected.
    at += value.length
    postMessage({ type: 'progress', done: at / size })
  }
  if (at !== size) throw new Error('Incomplete model')
  try {
    for (const old of (await cache?.keys()) ?? []) await cache.delete(old)
    await cache?.put(url, new Response(bytes))
  } catch {
    // Storage may be full. The model still works for this visit.
  }
  return bytes
}

// The engine's memory can move whenever it grows, so its bytes are looked up each time.
const memory = () => new Uint8Array(engine.memory.buffer)
function put(bytes) {
  const at = engine.tinyasr_alloc(bytes.length)
  memory().set(bytes, at)
  return at
}
function text(at) {
  const bytes = memory()
  return new TextDecoder().decode(bytes.slice(at, bytes.indexOf(0, at)))
}
// Runs a call that reports its problem in a buffer, and returns what it made.
function make(call) {
  const problem = put(new Uint8Array(512))
  const made = call(problem, 512)
  const message = text(problem)
  engine.tinyasr_dealloc(problem, 512)
  if (!made) throw new Error(message || 'The engine failed')
  return made
}

async function load(data) {
  const [packed, voice, code] = await Promise.all([
    modelBytes(data),
    get(here('silero_vad.onnx.gz')).then((x) => x.arrayBuffer()),
    get(here('tinyasr.wasm')).then((x) => x.arrayBuffer()),
  ])
  const files = [new Uint8Array(await unzip(packed)), new Uint8Array(await unzip(voice))]
  const { instance } = await WebAssembly.instantiate(code, { env: { now: () => performance.now() / 1000 } })
  engine = instance.exports
  const [a, b] = files.map(put)
  models = make((...problem) => engine.tinyasr_load(a, files[0].length, b, files[1].length, ...problem))
  engine.tinyasr_dealloc(a, files[0].length)
  engine.tinyasr_dealloc(b, files[1].length)
}

function write(samples) {
  const language = put(new TextEncoder().encode('en\0'))
  const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength)
  const sound = put(bytes)
  let file
  try {
    file = make((...problem) => engine.tinyasr_file_new(models, language, 0, ...problem))
    engine.tinyasr_file_push(file, sound, samples.length)
    engine.tinyasr_file_finish(file)
    const words = []
    for (let part; (part = engine.tinyasr_file_next(file)); ) words.push(...JSON.parse(text(part)))
    return words.map((x) => x.text).join(' ').replace(/\s+/g, ' ').trim()
  } finally {
    if (file) engine.tinyasr_file_free(file)
    engine.tinyasr_dealloc(sound, bytes.length)
    engine.tinyasr_dealloc(language, 3)
  }
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      await load(data)
      postMessage({ type: 'ready' })
    } else postMessage({ type: 'written', id: data.id, text: write(data.samples) })
  } catch (error) {
    postMessage({ type: 'error', id: data.id, message: String(error?.message ?? error) })
  }
}
