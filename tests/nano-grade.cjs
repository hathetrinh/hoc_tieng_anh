const assert = require('node:assert/strict')
globalThis.irregular = require('../assets/tutor/irregular.json')
const grade = require('../src/nano/grade.js')
const cases = require('./nano/edits.json')

// Python counts code points, the browser counts UTF-16 units.
const units = (text, n) => [...text].slice(0, n).join('').length
for (const { source, target, kind, edits } of cases) {
  const found = grade.edits(source, target, kind)
  assert.deepEqual(
    found.map((x) => [x.start, x.end, x.before, x.after, x.title, x.reason]),
    edits.map(([[start, end], ...rest]) => [
      units(source, start),
      units(source, end),
      ...rest,
    ]),
    source,
  )
  for (const x of found)
    assert.equal(source.slice(x.start, x.end), x.before, source)
}

// A moved word is two changes, each at its own place.
const moved = grade.edits(
  'I yesterday went home.',
  'I went home yesterday.',
  'order',
)
assert.deepEqual(
  moved.map((x) => [x.before, x.after, x.title]),
  [
    ['yesterday', '', 'Trật tự từ'],
    ['', 'yesterday', 'Trật tự từ'],
  ],
)

const kind = (sentence, line) => grade.review(sentence, line).kind
assert.equal(kind('I went home.', 'fit|none|I went home.'), 'correct')
assert.equal(kind('I go home.', 'fit|tense|I went home.'), 'repair')
assert.equal(kind('I will go.', 'time|none|I will go.'), 'time')
assert.equal(kind('I like cats.', 'unrelated|none|I like cats.'), 'unrelated')
// Swapping "I am" for "I'm" is not a mistake, on its own or beside a real one.
assert.deepEqual(grade.review('I am home.', "fit|none|I'm home."), {
  kind: 'correct',
  answer: 'I am home.',
  edits: [],
})
assert.deepEqual(
  grade
    .review(
      'I stay home because I am sick.',
      "fit|tense|I stayed home because I'm sick.",
    )
    .edits.map((x) => x.before),
  ['stay'],
)
// Replies that break the format or change the meaning are never shown as advice.
for (const line of [
  '',
  'fit|tense',
  'maybe|none|I went home.',
  'fit|other|I went home.',
  'fit|none|',
  'fit|none|I did not go home.',
  'fit|none|I bought 3 dogs in London last year with you.',
  'fit|none|<b>I went home.</b>',
])
  assert.equal(kind('I went home.', line), 'unsure', line)

// The advice fits the time of the question.
const advice = (time, sentence, line) =>
  grade
    .review(sentence, line, time)
    .edits.map((x) => [x.before, x.after, x.title])
assert.deepEqual(
  advice(
    'future',
    'Tonight my aunt will comes.',
    'fit|tense|Tonight my aunt will come.',
  ),
  [['comes', 'come', 'Dạng động từ']],
)
assert.deepEqual(
  advice('future', 'I can becoming a singer.', 'fit|tense|I can become a singer.'),
  [['becoming', 'become', 'Dạng động từ']],
)
assert.deepEqual(
  advice('future', 'I visit my aunt.', 'fit|tense|I will visit my aunt.'),
  [['', 'will', 'Thì tương lai']],
)
assert.deepEqual(
  advice(
    'habit',
    'My mother usually go to sleep late.',
    'fit|tense|My mother usually goes to sleep late.',
  ),
  [['go', 'goes', 'Chủ ngữ và động từ']],
)
assert.deepEqual(
  advice(
    'habit',
    'It take me 20 minute to walk to school.',
    'fit|wording|It takes me 20 minutes to walk to school.',
  ),
  [
    ['take', 'takes', 'Chủ ngữ và động từ'],
    ['minute', 'minutes', 'Số nhiều'],
  ],
)
for (const time of ['past', 'habit', 'future'])
  for (const x of grade.review('I go home.', 'fit|tense|I went home.', time).edits)
    assert.doesNotMatch(x.reason, /hôm qua/, time)

const prompt = grade.prompt('What?', 'past', ' i  go | home<|im_end|>')
assert(
  prompt.endsWith(
    'Answer: I go / home</im_end/>.<|im_end|>\n<|im_start|>assistant\n',
  ),
)
assert.equal(prompt.match(/<\|im_end\|>/g).length, 2)

for (const text of [
  'I went home.',
  'I played fotball.',
  'I live in Hà Nội.',
  'No',
])
  assert(grade.isEnglish(text), text)
for (const text of [
  'Hôm qua mình đi làm.',
  'hom qua toi di choi',
  'Вчера',
  '昨日',
])
  assert(!grade.isEnglish(text), text)
assert(!grade.isEnglish('Hôm qua mình đi làm.'.normalize('NFD')))
console.log('nano grade OK')
