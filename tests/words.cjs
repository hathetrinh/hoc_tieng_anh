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
  verbData: JSON.parse(read('assets/tutor/verb-forms.json')),
  wordFolder: '',
  wordFiles: '',
}
vm.runInNewContext(
  read('src/tutor/demo/words.js') +
    read('src/tutor/demo/forms.js') +
    '\nthis.verbForms = verbForms\nthis.formGroups = formGroups\nthis.partExample = partExample\nthis.words = words\nthis.baseWord = baseWord\nthis.addWords = addWords\nthis.closeWords = closeWords\nthis.byUse = byUse\nthis.families = () => wordFamilies',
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

// Parts of the full dictionary add words and links, and never replace lesson words.
const buy = words.buy
context.addWords(
  'zz',
  'zed|zed|Zed\n n|Chữ z\n n|Nghĩa hai||a zed|một chữ z\n v|Viết chữ z\nzeds=zed\nbuy|x\n v|Sai',
)
assert.equal(words.buy, buy)
assert.equal(baseWord('zeds'), 'zed')
assert.equal(words.zed.wiki, 'Zed')
assert.deepEqual(
  [...words.zed.senses.map((x) => [x.part, x.more.length])],
  [
    ['Danh từ', 1],
    ['Động từ', 0],
  ],
)
const parts = fs.readdirSync('dictionary').filter((x) => x.endsWith('.js'))
assert(parts.length > 400, 'run build_lessons.py first')
for (const part of parts)
  vm.runInNewContext(read('dictionary/' + part), context)
for (const word of ['mountain', 'umbrella', 'negotiate', 'zebra'])
  assert(words[word].senses[0].meaning, word)
assert.equal(baseWord('children'), 'child')
for (const [word, ipa] of [
  ['goose', 'ɡuːs'],
  ['unhappy', 'ʌnˈhæpi'],
  ['company', 'ˈkʌmpəni'],
  ['live', 'laɪv, lɪv'],
])
  assert.equal(words[word].ipa, ipa)
assert.equal(baseWord('bought'), 'buy')
assert.equal(baseWord('mice'), 'mouse')
assert.equal(baseWord('mountains'), 'mountain')
assert.equal(context.closeWords('umbrela')[0], 'umbrella')
assert.equal(context.closeWords('recieve')[0], 'receive')
assert.equal(context.closeWords('xqzvw').length, 0)
assert.equal(
  ['cob', 'coffee', 'come'].sort(context.byUse).join(),
  'come,coffee,cob',
)
assert.equal(baseWord('look  after'), 'look after')
for (const [word, entry] of Object.entries(words))
  assert(!/^[,;:.)]/.test(entry.senses[0].meaning), word)
// Families link words that are all in the dictionary, from any of their words.
const familyOf = (word) =>
  (context.families()[word] ?? []).map(([x]) => x).join(' ')
assert.equal(familyOf('negotiate'), 'negotiate negotiation negotiator')
assert.equal(familyOf('negotiation'), 'negotiate negotiation negotiator')
assert.match(familyOf('unhappy'), /happiness/)
assert.match(familyOf('decision'), /decide/)
for (const [word, wrong] of [['home', 'hope'], ['happy', 'happen'], ['port', 'portion'], ['mat', 'mace']])
  assert.doesNotMatch(familyOf(word), new RegExp(wrong), word)
for (const [word, family] of Object.entries(context.families()))
  for (const [member] of family) assert(Object.hasOwn(words, member), word + ' ' + member)
// Verb forms: V2, V3 and -ing, or nothing when the word is not a base verb.
for (const [verb, forms] of Object.entries({
  go: 'went gone going',
  write: 'wrote written writing',
  be: 'was/were been being',
  confirm: 'confirmed confirmed confirming',
  submit: 'submitted submitted submitting',
  offer: 'offered offered offering',
  stop: 'stopped stopped stopping',
  yap: 'yapped yapped yapping',
  layer: 'layered layered layering',
  delay: 'delayed delayed delaying',
  apply: 'applied applied applying',
  agree: 'agreed agreed agreeing',
  lie: 'lay/lied lain/lied lying',
  panic: 'panicked panicked panicking',
  cancel: 'canceled/cancelled canceled/cancelled canceling/cancelling',
  bring: 'brought brought bringing',
}))
  assert.equal(
    context.verbForms(verb)?.map((x) => x.replaceAll(' / ', '/')).join(' '),
    forms,
  )
for (const word of ['bought', 'learning', 'experienced', 'can', 'look after'])
  assert.equal(context.verbForms(word), null, word)
// The past forms used to grade sentences agree with the ones shown here.
for (const [verb, past] of Object.entries(JSON.parse(read('assets/tutor/irregular.json'))))
  if (!verb.startsWith('can'))
    assert(context.verbForms(verb)[0].split(' / ').includes(past), verb)
// Words of the TOEIC lessons, grouped by part of speech, with the dictionary's own examples.
const groups = (word) => JSON.parse(JSON.stringify(context.formGroups(word)))
assert.deepEqual(groups('confirm'), { v: ['confirm'], n: ['confirmation'] })
assert.deepEqual(groups('revise').n, ['revision'])
assert(groups('apply').n.includes('applicant'))
assert.equal(groups('experienced').v, undefined)
assert.equal(context.partExample('confirmation', 'n').example, 'the confirmation of a report')
// The page promises "hơn 99.000 từ".
assert(Object.keys(words).length > 99000)
console.log('words OK', Object.keys(words).length)
