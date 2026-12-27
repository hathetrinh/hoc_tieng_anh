const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')

const read = (path) => fs.readFileSync(path, 'utf8')
const packed = read('assets/tutor/lesson-words.txt')
const context = {
  packedWords: packed,
  curatedWords: {
    ...JSON.parse(read('assets/tutor/words.json')),
    ...JSON.parse(read('assets/tutor/demo-words.json')),
  },
  wordForms: JSON.parse(read('assets/tutor/word-forms.json')),
}
vm.runInNewContext(
  read('src/tutor/demo/words.js') +
    '\nthis.words = words\nthis.baseWord = baseWord',
  context,
)
const { words, baseWord } = context

// Every packed line unpacks to a complete entry, and no word is defined twice.
const heads = packed.split('\n').filter((x) => x && x[0] !== ' ')
assert.equal(new Set(heads.map((x) => x.split('|')[0])).size, heads.length)
for (const head of heads) {
  const word = head.split('|')[0]
  assert(!Object.hasOwn(context.curatedWords, word), word)
  const entry = words[word]
  assert(entry.ipa && entry.draft && entry.senses.length, word)
  for (const sense of entry.senses) {
    for (const key of [
      'part',
      'meaning',
      'definition',
      'example',
      'translation',
    ])
      assert(sense[key]?.trim(), word + ' ' + key)
    assert(
      sense.example.toLowerCase().includes(word),
      word + ': ' + sense.example,
    )
  }
}
for (const line of packed.split('\n').filter((x) => x[0] === ' '))
  assert.equal(line.split('|').length, 5, line)

for (const [form, base] of Object.entries({
  bought: 'buy',
  Friends: 'friend',
  studies: 'study',
  buses: 'bus',
  planes: 'plane',
  swapped: 'swap',
  cycling: 'cycle',
  earlier: 'early',
  'don’t': "don't",
  "friend's": 'friend',
  eat: 'eat',
}))
  assert.equal(baseWord(form), base, form)
// Words that only look like a changed form of something else.
for (const word of [
  'seed',
  'king',
  'bees',
  'number',
  'evening',
  'constructor',
  '',
])
  assert.equal(baseWord(word), undefined, word)

// Every English word in the lessons can be looked up, apart from names.
const names = new Set(
  'alex anna ben denver james kim lan lee lily linh mai maya mia minh noah ruby sam tran vietnam'.split(
    ' ',
  ),
)
const missing = new Set()
const walk = (value, key) => {
  if (Array.isArray(value)) return value.forEach((x) => walk(x, key))
  if (value && typeof value === 'object')
    return Object.entries(value).forEach(([k, x]) => walk(x, k))
  if (typeof value !== 'string' || !value.includes(' ') || key === 'id') return
  if (/[^\x00-\x7f’‘–—…“”]/.test(value)) return
  for (const [word] of value.matchAll(/[a-z]+(?:['’][a-z]+)*/gi))
    if (!baseWord(word) && !names.has(word.toLowerCase().replace(/['’]s$/, '')))
      missing.add(word.toLowerCase())
}
for (const path of fs.globSync('assets/lessons/**/*.json'))
  walk(JSON.parse(read(path)))
walk(JSON.parse(read('assets/tutor/workspace-v8.json')))
assert.deepEqual([...missing], [])
console.log('words OK', Object.keys(words).length)
