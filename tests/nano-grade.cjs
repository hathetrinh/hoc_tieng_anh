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

assert.match(
  grade.review('I go home.', 'fit|tense|I went home.', 'past').edits[0].reason,
  /chuyện đã qua/,
)

// Every change names its own reason instead of the general "Cách diễn đạt".
for (const [time, sentence, answer, expected] of [
  ['habit', 'She happy at school.', 'She is happy at school.', ['Động từ to be']],
  ['present', 'He cooking rice.', 'He is cooking rice.', ['Động từ to be']],
  ['past', 'I hungry.', 'I was hungry.', ['Động từ to be']],
  ['habit', 'My shoes is old.', 'My shoes are old.', ['Chủ ngữ và động từ']],
  ['habit', 'She have a cat.', 'She has a cat.', ['Chủ ngữ và động từ']],
  ['habit', 'They likes tea.', 'They like tea.', ['Chủ ngữ và động từ']],
  ['present', 'I am read a book.', 'I am reading a book.', ['Dạng -ing']],
  ['habit', 'I learn by read books.', 'I learn by reading books.', ['Dạng -ing']],
  ['habit', 'I run for stay healthy.', 'I run to stay healthy.', ['Mục đích']],
  ['habit', 'I sit in the door.', 'I sit at the door.', ['Giới từ']],
  ['habit', 'I talk my friend.', 'I talk to my friend.', ['Thiếu to']],
  ['habit', 'I want buy a car.', 'I want to buy a car.', ['Thiếu to']],
  ['habit', 'My childs are tall.', 'My children are tall.', ['Số nhiều']],
  ['past', 'I drinked tea.', 'I drank tea.', ['Thì quá khứ']],
  ['habit', 'I go to abroad.', 'I go abroad.', ['Giới từ']],
  ['present', "I'm interesting in art.", "I'm interested in art.", ['Dạng từ']],
  ['present', 'I live here since two years.', 'I live here for two years.', ['Giới từ']],
  ['past', 'I got informations.', 'I got information.', ['Danh từ không đếm được']],
  ['habit', 'I run every days.', 'I run every day.', ['Số ít']],
  ['past', 'I used my sister phone.', "I used my sister's phone.", ['Sở hữu']],
  ['habit', 'He sings beautiful.', 'He sings beautifully.', ['Trạng từ']],
  ['habit', 'My job is bored.', 'My job is boring.', ['Dạng từ']],
  ['present', 'I am exciting.', 'I am excited.', ['Dạng từ']],
  ['habit', 'My brother he works here.', 'My brother works here.', ['Thừa chủ ngữ']],
  ['habit', 'Although it rains but I run.', 'Although it rains, I run.', ['Từ nối']],
  ['habit', 'She helps we.', 'She helps us.', ['Đại từ']],
  ['habit', 'I know a man which sings.', 'I know a man who sings.', ['Đại từ']],
  ['past', 'I ate brekfast.', 'I ate breakfast.', ['Chính tả']],
  ['past', 'She said me a story.', 'She told me a story.', ['Chọn từ']],
  ['past', 'I was go home.', 'I went home.', ['Thừa to be', 'Thì quá khứ']],
  ['habit', 'I walk everyday.', 'I walk every day.', ['Viết tách từ', 'Viết tách từ']],
  ['habit', 'I cooks many meal.', 'I cook many meals.', ['Chủ ngữ và động từ', 'Số nhiều']],
])
  assert.deepEqual(
    grade.review(sentence, 'fit|wording|' + answer, time).edits.map((x) => x.title),
    expected,
    sentence,
  )

// The reason fits the kind of mistake, not just the letters that changed.
for (const [time, sentence, answer, before, title, reason] of [
  ['habit', 'I very like tea.', 'I like tea very much.', 'very', 'Trật tự từ', /very much/i],
  ['habit', 'I very like tea.', 'I really like tea.', 'very', 'Chọn từ', /động từ/],
  ['habit', 'This bag is more bigger.', 'This bag is bigger.', 'more', 'So sánh hơn', /-er/],
  ['habit', 'On my table have a lamp.', 'There is a lamp on my table.', '', 'There is, there are', /there is/],
  ['habit', 'The soup is salt.', 'The soup is salty.', 'salt', 'Dạng từ', /tính từ/],
  ['habit', 'The shop is always close.', 'The shop is always closed.', 'close', 'Dạng từ', /to be/],
  ['past', 'I saw a car red.', 'I saw a red car.', 'red', 'Trật tự từ', /trước danh từ/],
  ['habit', 'I am tired of works.', 'I am tired of work.', 'works', 'Danh từ không đếm được', /không đếm được/],
  ['past', "I don't sleep well.", "I didn't sleep well.", "don't", 'Thì quá khứ', /didn/],
  ['habit', "She don't eat meat.", "She doesn't eat meat.", "don't", 'Chủ ngữ và động từ', /doesn/],
  ['past', "I didn't went out.", "I didn't go out.", 'went', 'Phủ định', /nguyên mẫu/],
  ['habit', 'I eat an appl.', 'I eat an apple.', 'appl', 'Chính tả', /apple/],
  ['habit', 'You must to rest.', 'You must rest.', 'to', 'Dạng động từ', /nguyên mẫu/],
  ['habit', 'We go to fishing.', 'We go fishing.', 'to', 'Dạng -ing', /go/],
  ['past', 'I met her on last Monday.', 'I met her last Monday.', 'on', 'Giới từ', /last/],
  ['habit', 'I get up and brushing my teeth.', 'I get up and brush my teeth.', 'brushing', 'Dạng động từ', /and/],
  ['habit', "I don't must cook.", "I don't have to cook.", 'must', 'Chọn từ', /don/],
  ['future', 'I will stay in two weeks.', 'I will stay for two weeks.', 'in', 'Giới từ', /khoảng thời gian/],
  ['habit', 'There have two parks.', 'There are two parks.', 'have', 'There is, there are', /there have/],
  ['habit', 'It makes me to laugh.', 'It makes me laugh.', 'to', 'Dạng động từ', /make/],
  ['habit', 'I get up lately.', 'I get up late.', 'lately', 'Chọn từ', /gần đây/],
  ['habit', 'They are happiness.', 'They are happy.', 'happiness', 'Dạng từ', /tính từ/],
  ['habit', 'I have dog.', 'I have a dog.', '', 'Mạo từ', /số ít/],
  ['future', 'I will call if I will be late.', 'I will call if I am late.', 'will be', 'Thì hiện tại', /if/],
]) {
  const { edits } = grade.review(sentence, 'fit|wording|' + answer, time)
  const found = edits.find((x) => x.before === before)
  assert.equal(found?.title, title, sentence)
  assert.match(found.reason, reason, sentence)
}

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
  'I visited đà nẵng yesterday.',
  'I like phở.',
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
for (const text of ['123', '!!!', '🎉', "''"]) {
  assert(!grade.isEnglish(text))
  assert.equal(grade.review(text, 'fit|none|' + text).kind, 'empty')
}
console.log('nano grade OK')

// The model changes names it does not know (Da Lat became "a lake"), so it is shown familiar ones.
const seen = (text) => grade.prompt('What?', 'past', text).match(/Answer: (.*)<\|im_end\|>/)[1]
assert.equal(seen('I went to da lat with Linh.'), 'I went to London with Sam.')
assert.equal(seen('I ate phở in Đà Nẵng.'), 'I ate pizza in London.')
assert.equal(seen('Linh likes pho, and I like Linh.'), 'Sam likes pizza, and I like Sam.')
assert.equal(seen('I went from Hue to Hanoi.'), 'I went from London to Paris.')
assert.equal(seen('I went from London to Hue.'), 'I went from London to Paris.')
// Ordinary English words that are also names or places stay as they are.
for (const text of ['My son can go.', 'I ran a long way.', 'I drank tea.', 'We hung a lan cable.'])
  assert.equal(seen(text), text)
const fixed = grade.review(
  'I go to Da Lat with Linh.', 'fit|tense|I went to London with Sam.', 'past')
assert.equal(fixed.answer, 'I went to Da Lat with Linh.')
assert.deepEqual(fixed.edits.map((x) => [x.before, x.after]), [['go', 'went']])
assert.equal(
  grade.review("Linh sister is nice.", "fit|wording|Sam's sister is nice.").answer,
  "Linh's sister is nice.")
assert.equal(kind('I went to Da Lat.', 'fit|none|I went to London.'), 'correct')
assert.equal(grade.review('I ate pho.', 'fit|none|I ate pizza.').kind, 'correct')
assert.equal(kind('I went to da lat.', 'fit|none|I went to London.'), 'repair')
// A reply that loses or changes a name is not shown.
assert.equal(kind('I go to da lat.', 'fit|tense|I went to a lake.'), 'unsure')
assert.equal(kind('I go to Zurich now.', 'fit|tense|I went to the library.'), 'unsure')
assert.equal(kind('I met Kowalska.', 'fit|spelling|I met Kowalski.'), 'unsure')
// Wrong capitals and verbs are still corrected.
assert.equal(kind('I ate Rice and Go home.', 'fit|tense|I ate rice and went home.'), 'repair')
assert.equal(kind('I live in Vietnam and eat Apple.', 'fit|wording|I live in Vietnam and eat apples.'), 'repair')
assert.equal(kind('On last Saturday I go home.', 'fit|tense|Last Saturday I went home.'), 'repair')
assert.equal(kind('I met him on Satuday.', 'fit|spelling|I met him on Saturday.'), 'repair')
assert.equal(kind('The view is Beatiful.', 'fit|spelling|The view is beautiful.'), 'repair')
assert.equal(kind('I live in Viet Nam.', 'fit|spelling|I live in Vietnam.'), 'repair')
assert.equal(kind('I went to Asian.', 'fit|wording|I went to Asia.'), 'repair')
