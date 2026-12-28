const assert = require('node:assert/strict')

async function run() {
  const { words, collapse, judge } = await import('../experiments/speako/compare.js')
  const heard = (text) => text.split(' ').map((sound) => ({ sound, score: 1 }))
  const word = (name) => words.find((x) => x.word === name)

  assert.equal(words.length, 20)
  const known = new Set('ɑ æ ə aʊ aɪ b ʧ d ð ɾ ɛ ɝ eɪ f g h ɪ i ʤ k l m n ŋ oʊ ɔɪ p ɹ s ʃ t θ ʊ u v w j z'.split(' '))
  for (const x of words) {
    assert.ok(x.sounds.every((s) => known.has(s)), x.word)
    assert.ok(x.sounds[x.focus], x.word)
    assert.equal(judge(x, heard(x.sounds.join(' '))).result, 'match', x.word)
  }

  // Repeated frames are one sound; a blank between them makes two.
  assert.deepEqual(collapse(heard('t t [PAD] t | i')).map((x) => x.sound), ['t', 't', 'i'])

  assert.equal(judge(word('think'), heard('t ɪ ŋ k')).focus.sound, 't')
  assert.equal(judge(word('cats'), heard('k æ t')).focus, null)
  assert.equal(judge(word('school'), heard('k u l')).focus, null)
  // An error elsewhere, or an extra sound, does not change the sound on trial.
  assert.equal(judge(word('think'), heard('ə θ i n k')).result, 'match')
  assert.equal(judge(word('think'), []).result, 'silent')
  console.log('speako: ok')
}
run().catch((error) => {
  console.error(error)
  process.exit(1)
})
