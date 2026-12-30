const { createServer } = require('node:http')
const { readFileSync } = require('node:fs')
const { resolve, extname } = require('node:path')

// Stands in for the vendored library, so the page logic runs without a model.
const fakeLibrary = `
export class Wllama {
  constructor() { this.modelManager = { getModels: async () => window.models ??= [] } }
  setCompat(value) { window.compat = value }
  async loadModelFromUrl(url, options) {
    options.progressCallback({ loaded: 1, total: 4 })
    await window.beforeLoad?.()
    window.models.push({ url, remove: async () => { window.models = [] } })
  }
  async createCompletion(options) {
    window.asked = options
    return { choices: [await window.reply(options)] }
  }
  async exit() { window.stopped = true }
}`
async function serve() {
  const root = resolve('dist/daylish-nano')
  const types = { '.html': 'text/html', '.js': 'text/javascript' }
  const server = createServer((request, response) => {
    const path = request.url.split('?')[0].replace(/\/$/, '/index.html')
    if (path === '/nano/wllama/index.min.js') {
      response.setHeader('content-type', types['.js'])
      return response.end(fakeLibrary)
    }
    response.setHeader('content-type', types[extname(path)] ?? 'text/plain')
    try {
      response.end(readFileSync(root + path))
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return server
}
module.exports = { serve, fakeLibrary }
