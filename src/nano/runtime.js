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
async function readSentence(engine, text, { question, time }, abortSignal) {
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
