import { AutoProcessor, AutoModelForCTC, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2'

env.allowLocalModels = false
const name = 'robg/speako-phoneme-recognizer'
let processor, model, labels

async function load() {
  const progress_callback = (p) => {
    if (p.status === 'progress' && p.file.endsWith('.onnx'))
      postMessage({ type: 'progress', loaded: p.loaded, total: p.total })
  }
  const vocab = await (await fetch(`https://huggingface.co/${name}/resolve/main/vocab.json`)).json()
  labels = []
  for (const [sound, id] of Object.entries(vocab)) labels[id] = sound
  processor = await AutoProcessor.from_pretrained(name)
  model = await AutoModelForCTC.from_pretrained(name, { dtype: 'q8', device: 'wasm', progress_callback })
  postMessage({ type: 'ready' })
}

async function recognize(id, samples) {
  const start = performance.now()
  const { logits } = await model(await processor(samples))
  const [, count, size] = logits.dims
  const frames = []
  for (let t = 0; t < count; t++) {
    const row = logits.data.subarray(t * size, (t + 1) * size)
    const top = Math.max(...row)
    const sum = row.reduce((total, x) => total + Math.exp(x - top), 0)
    frames.push({ sound: labels[row.indexOf(top)] ?? '[?]', score: 1 / sum })
  }
  postMessage({ type: 'result', id, frames, ms: Math.round(performance.now() - start) })
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') await load()
    else await recognize(data.id, data.samples)
  } catch (error) {
    postMessage({ type: 'error', id: data.id, message: String(error?.message ?? error) })
  }
}
