// Lesson words are stored as short text lines and unpacked once when the page opens.
// "word|ipa" starts an entry; each line below it, after a space, is one sense:
// " part|meaning|definition|example|translation".
const wordParts = {
  n: 'Danh từ',
  v: 'Động từ',
  a: 'Tính từ',
  r: 'Trạng từ',
  o: 'Đại từ',
  p: 'Giới từ',
  c: 'Liên từ',
  i: 'Thán từ',
  x: 'Trợ động từ',
  d: 'Từ hạn định',
  m: 'Số từ',
  s: 'Dạng rút gọn',
  b: 'Viết tắt',
  e: 'Tên riêng',
  h: 'Cụm từ',
  f: 'Tiền tố, hậu tố',
  u: 'Khác',
}
function unpackWords(text) {
  const entries = {}
  let entry
  for (const line of text.split('\n')) {
    if (!line) continue
    if (line[0] !== ' ') {
      const [word, ipa] = line.split('|')
      entries[word] = entry = { ipa, draft: true, senses: [] }
      continue
    }
    const [part, meaning, definition, example, translation] = line
      .slice(1)
      .split('|')
    entry.senses.push({
      part: wordParts[part],
      meaning,
      definition,
      example,
      translation,
      synonyms: [],
      antonyms: [],
    })
  }
  return entries
}
// Hand-written entries win over drafted ones.
const words = Object.assign(unpackWords(packedWords), curatedWords)
const coreWords = Object.keys(words)

// The full dictionary is split by the first two letters of a word. A script tag
// loads a part on demand, which also works when the page is opened from disk.
const wordLinks = Object.create(null)
const wordRanks = Object.create(null) // 1 is the most common word
// Full dictionary entries of words that already have a lesson entry.
const fullEntries = Object.create(null)
const wordFamilies = Object.create(null) // word → [[word, part of speech], …]
const cleanWord = (text) =>
  text.trim().toLowerCase().replaceAll('’', "'").replace(/\s+/g, ' ')
const loadedParts = new Map() // part name → { state, waiting }
const partOf = (word) =>
  word
    .slice(0, 2)
    .padEnd(2, '_')
    .replace(/[^a-z]/g, '_')
const partState = (word) => {
  if (!wordFolder || word.length < 2) return 'none'
  const part = partOf(word)
  if (!wordFiles.split(' ').includes(part)) return 'none'
  return loadedParts.get(part)?.state ?? 'new'
}
// Called by each part. Lines look like the packed ones above, plus "went=go".
// A family line looks like "negotiate:v negotiation:n negotiator:n".
function addWords(part, text, families = '') {
  for (const line of families.split('\n').filter(Boolean)) {
    const members = line.split(' ').map((x) => x.split(':'))
    for (const [word] of members) wordFamilies[word] = members
  }
  let entry
  for (const line of text.split('\n')) {
    if (line[0] !== ' ') {
      const [head, ipa = '', title, rank] = line.split('|')
      const [word, base] = head.split('=')
      entry = undefined
      if (rank) wordRanks[word] = Number(rank)
      if (base) wordLinks[word] = base
      else {
        const store = Object.hasOwn(words, word) ? fullEntries : words
        entry = store[word] = { ipa, wiki: title || word, senses: [] }
      }
      continue
    }
    if (!entry) continue
    const [code, meaning, , example = '', translation = ''] = line
      .slice(1)
      .split('|')
    const part = wordParts[code]
    const found = entry.senses.find((x) => x.part === part)
    // One tab per part of speech; its other meanings are listed below the first.
    if (found) found.more.push({ meaning, example, translation })
    else
      entry.senses.push({
        part,
        meaning,
        definition: '',
        example,
        translation,
        synonyms: [],
        antonyms: [],
        more: [],
      })
  }
}
function loadPart(word) {
  const state = partState(word)
  if (state === 'none' || state === 'ready') return Promise.resolve()
  const part = partOf(word)
  if (state === 'loading') return loadedParts.get(part).promise
  const promise = new Promise((done) => {
    const script = document.createElement('script')
    const finish = (result) => () => {
      loadedParts.get(part).state = result
      script.remove()
      done()
    }
    script.onload = finish('ready')
    script.onerror = finish('failed')
    script.src = wordFolder + part + '.js'
    loadedParts.set(part, { state: 'loading' })
    document.head.append(script)
  })
  loadedParts.get(part).promise = promise
  return promise
}
// Loads what is needed to look up a word, including the base word of a changed form.
async function loadWord(text) {
  const word = cleanWord(text)
  await loadPart(word)
  const base = wordForms[word] ?? wordLinks[word]
  if (base && !Object.hasOwn(words, base)) await loadPart(base)
}
const needsLoad = (text) => {
  const word = cleanWord(text)
  // A part still loading counts: the word being typed may be in it.
  return ['new', 'loading', 'failed'].includes(partState(word))
}

// Finds the entry for a changed form: "bought" → buy, "friends" → friend.
function baseWord(text) {
  const word = cleanWord(text)
  const known = (x) => Object.hasOwn(words, x)
  if (known(word) && !words[word].wiki) return word
  if (Object.hasOwn(wordForms, word) && known(wordForms[word]))
    return wordForms[word]
  // Check the link first: "undefined" is itself a word in the dictionary.
  if (wordLinks[word] && known(wordLinks[word])) return wordLinks[word]
  if (known(word)) return word
  const is = (code) => (x) =>
    known(x) &&
    words[x].senses.some((s) => code.includes(s.part.split(' · ')[0]))
  const noun = is(['Danh từ', 'Động từ'])
  const verb = is(['Động từ'])
  const adjective = is(['Tính từ', 'Trạng từ'])
  const tries = [
    [/'s$/, [''], is(['Danh từ'])],
    [/ies$/, ['y'], noun],
    [/es$/, ['', 'e'], noun],
    [/s$/, [''], noun],
    [/ied$/, ['y'], verb],
    // Not after e, so "seed" is not read as a form of see.
    [/([^e])ed$/, ['$1', '$1e'], verb],
    [/([^aeiou])\1ed$/, ['$1'], verb],
    [/ing$/, ['', 'e'], verb],
    [/([^aeiou])\1ing$/, ['$1'], verb],
    [/ier$|iest$/, ['y'], adjective],
    [/er$|est$/, ['', 'e'], adjective],
    [/([^aeiou])\1(?:er|est)$/, ['$1'], adjective],
  ]
  for (const [ending, stems, fits] of tries)
    if (ending.test(word))
      for (const stem of stems) {
        const base = word.replace(ending, stem)
        // Two letters are too few to guess from: "bees" is not "be".
        if (base.length > 2 && fits(base)) return base
      }
}

// Common words first; lesson words the list lacks count as fairly common.
const rankOf = (word) =>
  wordRanks[word] ?? (coreWords.includes(word) ? 1000 : Infinity)
const byUse = (a, b) =>
  (rankOf(a) === rankOf(b) ? 0 : rankOf(a) - rankOf(b)) ||
  a.length - b.length ||
  (a < b ? -1 : 1)

// Counts edits between two words; swapping neighbouring letters is one edit.
function editDistance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let before = []
  let last = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(
        last[j] + 1,
        row[j - 1] + 1,
        last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], before[j - 2] + 1)
    }
    if (Math.min(...row) > limit) return limit + 1
    before = last
    last = row
  }
  return last[b.length]
}
// Up to three words the learner may have meant, from the parts loaded so far.
function closeWords(text) {
  const word = cleanWord(text)
  if (word.length < 3 || /[^a-z' -]/.test(word)) return []
  const limit = word.length < 5 ? 1 : 2
  return Object.keys(words)
    .filter((x) => rankOf(x) < Infinity)
    .map((x) => [x, editDistance(word, x, limit)])
    .filter(([, distance]) => distance <= limit)
    .sort((a, b) => a[1] - b[1] || byUse(a[0], b[0]))
    .slice(0, 3)
    .map(([x]) => x)
}
