const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { runInNewContext } = require('node:vm')

async function test() {
  const fresh = new Response('new')
  const old = new Response('old')
  const fail = async () => {
    throw new Error('Storage unavailable')
  }
  const cache = { match: async () => old, put: fail }
  const context = {
    self: { addEventListener() {} },
    cacheName: 'test',
    caches: { open: async () => cache },
    fetch: async () => fresh,
  }
  const answer = runInNewContext(readFileSync('src/nano/sw.js', 'utf8') + '\nanswer', context)
  const page = { url: 'https://example.org/self-study.html' }
  assert.equal(await answer(page), fresh)
  context.fetch = fail
  assert.equal(await answer(page), old)
  context.fetch = async () => fresh
  cache.match = fail
  assert.equal(await answer({ url: 'https://example.org/dictionary/a.js' }), fresh)
  context.caches.open = fail
  assert.equal(await answer(page), fresh)
}
test().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
