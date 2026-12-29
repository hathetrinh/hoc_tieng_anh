// Listens to one recording and returns the sounds, frame by frame. Everything stays on this
// machine: the only requests are for the model and its runtime, from this site.
import * as ort from './ort.wasm.min.mjs'

ort.env.wasm.numThreads = 1 // More would need headers that GitHub Pages cannot send.
ort.env.wasm.wasmPaths = new URL('./', import.meta.url).href
// The model's vocab.json, in order. The last two mean "unknown" and "blank".
const sounds =
  '| ɑ æ ə aʊ aɪ b ʧ d ð ɾ ɛ ɝ eɪ f g _ h ɪ i ʤ k l m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ u v w j z [UNK] [PAD]'
    .split(' ')
    .map((x) => (x === '_' ? ' ' : x))
let session

async function modelBytes({ url, size, store }) {
  const cache = await caches.open(store).catch(() => null)
  const saved = await cache?.match(url).catch(() => undefined)
  if (saved) {
    const bytes = new Uint8Array(await saved.arrayBuffer())
    if (bytes.length === size) return bytes
    await cache.delete(url)
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('HTTP ' + response.status)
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

async function hear(samples) {
  let mean = 0
  for (const x of samples) mean += x / samples.length
  let variance = 0
  for (const x of samples) variance += (x - mean) ** 2 / samples.length
  const scale = 1 / Math.sqrt(variance + 1e-7)
  const input = new ort.Tensor('float32', samples.map((x) => (x - mean) * scale), [1, samples.length])
  const { logits } = await session.run({ input_values: input })
  const [, count, width] = logits.dims
  const frames = []
  for (let i = 0; i < count; i++) {
    let best = 0
    for (let j = 1; j < width; j++) if (logits.data[i * width + j] > logits.data[i * width + best]) best = j
    frames.push(sounds[best] ?? '[UNK]')
  }
  return frames
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      session = await ort.InferenceSession.create(await modelBytes(data), { executionProviders: ['wasm'] })
      postMessage({ type: 'ready' })
    } else postMessage({ type: 'heard', id: data.id, frames: await hear(data.samples) })
  } catch (error) {
    postMessage({ type: 'error', id: data.id, message: String(error?.message ?? error) })
  }
}
