// "Dạng từ" in the dictionary: verb forms, word families and where each part of speech goes.
const irregularVerbs = verbData.irregular
const doublingVerbs = new Set(verbData.double.split(' '))
const irregularPast = new Set(
  Object.values(irregularVerbs)
    .flat()
    .flatMap((x) => x.split(' / ')),
)
// The usual place in a sentence, one short line per part of speech.
const wordPlaces = {
  v: 'đứng sau chủ ngữ, hoặc sau to, can, will',
  n: 'đứng sau a, the, my hoặc sau tính từ',
  a: 'đứng trước danh từ, hoặc sau be',
  r: 'bổ nghĩa cho động từ, tính từ hoặc cả câu',
}
const partLetter = (part) =>
  Object.keys(wordPlaces).find((x) => wordParts[x] === part.split(' · ')[0])
// An entry such as "past form of go" is no verb of its own.
const formOnly = (sense) =>
  /^(\([^)]*\) )?(quá khứ|phân từ|động tính từ|dạng|hiện tại|ngôi thứ|số nhiều)/i.test(
    sense.meaning,
  )

// Returns null when the spelling is not certain, so the page never shows a guess.
function verbForms(verb) {
  if (!/^[a-z]{2,}$/.test(verb)) return null
  // Modal verbs have no V3 or -ing form.
  if (/^(can|could|may|might|must|shall|should|will|would|ought)$/.test(verb))
    return null
  const irregular = Object.hasOwn(irregularVerbs, verb) && irregularVerbs[verb]
  // "bought", "learning" and "agreed" are forms already, unlike "bring", "need" and "embed".
  if (!irregular && irregularPast.has(verb)) return null
  if (!irregular && verb !== 'embed' && /[aeiouy].*([^e]ed|ing)$|(agr|fr|guarant|refer|decr)eed$/.test(verb))
    return null
  const vowels = verb.replace(/^y/, '').match(/[aeiou]+|y/g)?.length ?? 0
  const short = /(^|[^aeiou]|qu)[aeiou][bdfgklmnprstvz]$/.test(verb)
  const known = wordRanks[verb] < 25000 || coreWords.includes(verb)
  if (short && vowels > 1 && !doublingVerbs.has(verb) && !irregular && !known)
    return null
  const double = short && (vowels === 1 || doublingVerbs.has(verb))
  const last = verb.at(-1)
  let stem = verb
  let past = verb + 'ed'
  if (double) {
    stem = verb + last
    past = stem + 'ed'
  } else if (/ic$/.test(verb)) {
    stem = verb + 'k'
    past = stem + 'ed'
  } else if (/ie$/.test(verb)) {
    stem = verb.slice(0, -2) + 'y'
    past = verb + 'd'
  } else if (last === 'e') {
    stem = /([eoy]e|^be|[st]inge)$/.test(verb) ? verb : verb.slice(0, -1)
    past = verb + 'd'
  } else if (/[^aeiou]y$/.test(verb)) past = verb.slice(0, -1) + 'ied'
  let ing = stem + 'ing'
  // American English writes "canceled", British English "cancelled".
  if (!double && /[^aeiou][aeiou]l$/.test(verb) && vowels > 1 && verb !== 'parallel') {
    past += ' / ' + verb + 'led'
    ing += ' / ' + verb + 'ling'
  }
  return irregular ? [...irregular, ing] : [past, past, ing]
}

// The dictionary's own example for a word in one part of speech. Whole sentences come first.
function partExample(word, part) {
  const found = []
  for (const entry of [words[word], fullEntries[word]])
    for (const sense of entry?.senses ?? [])
      if (partLetter(sense.part) === part)
        for (const item of [sense, ...(sense.more ?? [])])
          if (item.example && item.example.length <= 90) found.push(item)
  return found.find((x) => /^[A-Z].*[.!?]$/.test(x.example)) ?? found[0]
}

// Groups the word and its family by part of speech: { v: ['confirm'], n: ['confirmation'] }.
function formGroups(word) {
  const groups = {}
  const put = (part, item) => {
    if (part in wordPlaces && !(groups[part] ??= []).includes(item))
      groups[part].push(item)
  }
  for (const sense of words[word].senses)
    if (!formOnly(sense)) put(partLetter(sense.part), word)
  for (const [member, part] of (wordFamilies[word] ?? [])
    .filter(([x]) => x !== word)
    .slice(0, 6))
    put(part, member)
  return groups
}

// Comes right after the first meaning, so a long list of meanings cannot push it out of view.
function showVerbForms(panel, word) {
  const forms = formGroups(word).v?.includes(word) && verbForms(word)
  if (!forms) return
  const row = add(panel, 'p', '', 'verbForms')
  ;[word, ...forms].forEach((text, i) => {
    const item = add(row, 'span')
    add(item, 'small', ['V1', 'V2', 'V3', 'V-ing'][i])
    add(item, 'b', text).lang = 'en'
  })
}

function showForms(panel, word, shown) {
  const groups = formGroups(word)
  const parts = Object.keys(wordPlaces).filter((x) => groups[x])
  if (!parts.length) return
  const box = add(panel, 'section', '', 'forms')
  add(box, 'h3', 'Dạng từ')
  for (const part of parts) {
    const row = add(box, 'div', '', 'relations family')
    add(row, 'b', wordParts[part])
    const body = add(row, 'div')
    for (const member of groups[part])
      (member === word
        ? add(body, 'strong', member)
        : action(body, member, () => follow(member), 'related')
      ).lang = 'en'
    add(body, 'small', wordPlaces[part], 'muted')
    // The example above already shows the open meaning, so it is not repeated here.
    const sample = groups[part]
      .map((x) => partExample(x, part))
      .find((x) => x && x.example !== shown)
    if (!sample) continue
    const line = add(body, 'p', '', 'formExample')
    add(line, 'span', sample.example).lang = 'en'
    if (sample.translation) add(line, 'span', ' · ' + sample.translation, 'muted')
  }
}
