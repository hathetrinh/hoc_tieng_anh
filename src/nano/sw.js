// Keeps the self-study page and its dictionary usable without a network. The model is not
// stored here: wllama saves it by itself, and so do the workers of the two speech models. The build fills in cacheName and wordParts.
const shell = [
  'self-study.html',
  'nano/wllama/index.min.js',
  'nano/wllama/wllama.wasm',
  'nano/licenses.txt',
]
self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(shell)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((x) => x.startsWith('daylish-study-') && x !== cacheName)
            .map((x) => caches.delete(x)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})
const isWord = (url) => url.includes('/dictionary/')
async function answer(request) {
  const cache = await caches.open(cacheName).catch(() => null)
  const saved = () => cache?.match(request, { ignoreSearch: true }).catch(() => undefined)
  // Dictionary files change only together with cacheName. The page itself must stay fresh.
  if (isWord(request.url)) {
    const found = await saved()
    if (found) return found
  }
  let response
  try {
    response = await fetch(request)
  } catch (error) {
    const found = await saved()
    if (found) return found
    throw error
  }
  if (cache && response.status === 200) {
    try {
      await cache.put(request, response.clone())
    } catch {
      // Storage may be full. The fresh network response is still usable.
    }
  }
  return response
}
self.addEventListener('fetch', (event) => {
  const { request } = event
  if (
    request.method === 'GET' &&
    request.url.startsWith(new URL('./', self.location).href) &&
    !/\.gguf$|\/model-[0-9a-f]+\.(onnx|bin)$/.test(request.url)
  )
    event.respondWith(answer(request))
})
// The page asks for this once Nano is on. Parts already saved are skipped.
async function saveWords() {
  const cache = await caches.open(cacheName)
  const waiting = wordParts.split(' ').map((x) => 'dictionary/' + x + '.js')
  const next = async () => {
    for (let path; (path = waiting.pop()); )
      if (!(await cache.match(path))) await cache.add(path)
  }
  await Promise.all(Array.from({ length: 6 }, next))
}
self.addEventListener('message', (event) => {
  if (event.data !== 'save-words') return
  event.waitUntil(
    saveWords().then(
      () => event.source.postMessage('words-saved'),
      () => {}, // Tried again the next time Nano opens.
    ),
  )
})
