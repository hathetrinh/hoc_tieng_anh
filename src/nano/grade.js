// Browser version of the comparison in src/tutor/skills.py. tests/nano/edits.json covers both.
// Needs a global "irregular", the verbs in assets/tutor/irregular.json.
const nanoGrade = (() => {
  const REASONS = {
    tense:
      'Câu hỏi nhắc đến hôm qua. Dùng dạng quá khứ của động từ để kể việc đã xảy ra.',
    negative: 'Sau didn’t hoặc did not, dùng động từ nguyên mẫu.',
    order: 'Trong câu kể, cụm chỉ thời gian thường đứng đầu hoặc cuối câu.',
    spelling: 'Kiểm tra cách viết của từ được đánh dấu.',
    preposition: 'Cụm từ này cần giới từ phù hợp với động từ hoặc địa điểm.',
    agreement: 'Chọn dạng động từ phù hợp với chủ ngữ.',
    wording:
      'Đây là gợi ý diễn đạt. Hãy kiểm tra xem câu mới có giữ đúng ý bạn không.',
  }
  const KINDS = [...Object.keys(REASONS), 'article', 'none']
  const CONTEXTS = ['fit', 'time', 'unrelated', 'unsure']

  // The parts of Python's difflib.SequenceMatcher that skills.py uses.
  function matchingBlocks(a, b, autojunk = false) {
    const places = new Map()
    b.forEach((x, j) => places.set(x, [...(places.get(x) ?? []), j]))
    if (autojunk && b.length >= 200) {
      const limit = Math.floor(b.length / 100) + 1
      for (const [x, list] of places) if (list.length > limit) places.delete(x)
    }
    function longest(alo, ahi, blo, bhi) {
      let i = alo,
        j = blo,
        size = 0,
        lengths = new Map()
      for (let x = alo; x < ahi; x++) {
        const next = new Map()
        for (const y of places.get(a[x]) ?? []) {
          if (y < blo) continue
          if (y >= bhi) break
          const k = (lengths.get(y - 1) ?? 0) + 1
          next.set(y, k)
          if (k > size) [i, j, size] = [x - k + 1, y - k + 1, k]
        }
        lengths = next
      }
      while (i > alo && j > blo && a[i - 1] === b[j - 1]) {
        i--
        j--
        size++
      }
      while (i + size < ahi && j + size < bhi && a[i + size] === b[j + size])
        size++
      return [i, j, size]
    }
    const blocks = []
    const queue = [[0, a.length, 0, b.length]]
    while (queue.length) {
      const [alo, ahi, blo, bhi] = queue.pop()
      const [i, j, size] = longest(alo, ahi, blo, bhi)
      if (!size) continue
      blocks.push([i, j, size])
      queue.push([alo, i, blo, j], [i + size, ahi, j + size, bhi])
    }
    return blocks.sort((x, y) => x[0] - y[0] || x[1] - y[1])
  }
  function ratio(a, b) {
    const [x, y] = [[...a], [...b]]
    if (!x.length && !y.length) return 1
    const same = matchingBlocks(x, y, true).reduce((n, m) => n + m[2], 0)
    return (2 * same) / (x.length + y.length)
  }
  function changedParts(a, b) {
    const parts = []
    let i = 0,
      j = 0
    for (const [x, y, size] of [
      ...matchingBlocks(a, b),
      [a.length, b.length, 0],
    ]) {
      if (i < x || j < y) parts.push([i, x, j, y])
      i = x + size
      j = y + size
    }
    return parts
  }

  const word = '[\\p{L}\\p{N}_]'
  const alone = (text) =>
    new RegExp('(?<!' + word + ')' + text + '(?!' + word + ')', 'gu')
  function normalize(text) {
    text = text.replace(alone('i'), 'I').replace(alone('english'), 'English')
    text = text.slice(0, 1).toUpperCase() + text.slice(1)
    return /[.?!]$/.test(text) ? text : text + '.'
  }
  function safeSuggestion(source, proposal) {
    if (!proposal.trim() || /[/\n<>]|(.{10,})\1/i.test(proposal)) return false
    const negative = /\b(?:not|never|nothing|no)\b|n['’]t\b/i
    if (negative.test(source) !== negative.test(proposal)) return false
    const numbers = (x) => (x.match(/\d+/g) ?? []).join()
    if (numbers(source) !== numbers(proposal)) return false
    for (const [, plural] of source
      .toLowerCase()
      .matchAll(/\b(?:two|many|several|some|\d+) (\w+s)\b/g))
      if (!new RegExp('\\b' + plural + '\\b').test(proposal.toLowerCase()))
        return false
    const [a, b] = [source, proposal].map((x) => x.toLowerCase())
    const words = (x) => x.split(/\s+/).filter(Boolean).sort()
    const [left, right] = [words(a), words(b)]
    const same = matchingBlocks(left, right, true).reduce((n, m) => n + m[2], 0)
    return (
      (2 * same) / (left.length + right.length) >= 0.35 || ratio(a, b) >= 0.62
    )
  }

  const GROUPS = [
    ['a', 'an', 'the'],
    ['am', 'is', 'are', 'was', 'were'],
    ['to', 'on', 'at', 'in', 'for', 'with', 'from', 'by', 'of'],
  ]
  const FEELING = 'am is are was were feel felt very so really too'.split(' ')
  const PAST = new Set(['was', 'were', ...Object.values(irregular)])
  function related(old, fresh) {
    old = old.toLowerCase()
    fresh = fresh.toLowerCase()
    return (
      old === fresh ||
      (Object.hasOwn(irregular, old) && irregular[old] === fresh) ||
      GROUPS.some((x) => x.includes(old) && x.includes(fresh)) ||
      ratio(old, fresh) >= 0.6
    )
  }
  function explain(before, after, kind, preceding) {
    const old = before.toLowerCase(),
      fresh = after.toLowerCase()
    preceding = preceding.toLowerCase()
    if (before && old === fresh)
      return old === 'i'
        ? ['Viết hoa', 'Đại từ I luôn viết hoa, kể cả ở giữa câu.']
        : ['Viết hoa', 'Viết hoa đầu câu, tên riêng và tên ngôn ngữ.']
    if (['.', '!', '?'].includes(after) && !before)
      return ['Dấu câu', 'Thêm dấu kết thúc để câu trọn vẹn.']
    if (after === ',' && !before)
      return ['Dấu câu', 'Dấu phẩy giúp tách các phần của câu.']
    const last = preceding.split(/\s+/).at(-1)
    if (GROUPS[2].includes(old) && !fresh)
      return ['Giới từ', 'Cụm từ này không cần giới từ.']
    if (
      old.endsWith('ing') &&
      fresh === old.slice(0, -3) + 'ed' &&
      FEELING.includes(last)
    )
      return [
        'Dạng từ',
        'Đuôi -ed nói về cảm xúc của người, đuôi -ing nói về thứ gây ra cảm xúc đó.',
      ]
    if (GROUPS[0].includes(old) && !fresh)
      return ['Mạo từ', 'Bỏ mạo từ nếu cụm này được dùng với nghĩa chung.']
    if (GROUPS[0].includes(fresh))
      return [
        'Mạo từ',
        fresh === 'the'
          ? 'Dùng the khi người nghe biết bạn đang nhắc tới đối tượng nào.'
          : 'Dùng a trước âm phụ âm, an trước âm nguyên âm khi nói về một đối tượng chưa xác định.',
      ]
    if (
      /(?:didn['’]t|did not)$/.test(preceding) ||
      /did not|didn't/.test(fresh)
    )
      return ['Phủ định', REASONS.negative]
    if ([old, fresh].sort().join() === 'was,were')
      return ['Chủ ngữ và động từ', REASONS.agreement]
    if (fresh === 'yesterday' && old) return ['Chính tả', REASONS.spelling]
    if (PAST.has(fresh) || (fresh.endsWith('ed') && !old.endsWith('ed')))
      return ['Thì quá khứ', REASONS.tense]
    if (fresh && old === fresh + 's')
      return [
        'Số ít',
        'Gợi ý này dùng số ít. Giữ số nhiều nếu bạn muốn nói đến nhiều đối tượng.',
      ]
    if (
      old &&
      [old + 's', old + 'es', old.slice(0, -1) + 'ies'].includes(fresh)
    )
      return kind === 'agreement'
        ? ['Chủ ngữ và động từ', REASONS.agreement]
        : [
            'Số nhiều',
            'Thêm -s hoặc -es khi nói đến từ hai người hay vật trở lên.',
          ]
    if (kind === 'spelling' && old && fresh && ratio(old, fresh) > 0.65)
      return ['Chính tả', REASONS.spelling]
    if (
      kind === 'preposition' &&
      ['to', 'on', 'at', 'in', 'for', 'with', 'from'].includes(fresh)
    )
      return ['Giới từ', REASONS.preposition]
    return ['Cách diễn đạt', REASONS.wording]
  }
  // Offsets count UTF-16 units, like selectionStart. Python counts code points.
  function edits(source, target, kind) {
    const tokens = (text) => [
      ...text.matchAll(
        new RegExp(word + "+(?:['’]" + word + '+)*|[^\\p{L}\\p{N}_\\s]', 'gu'),
      ),
    ]
    const left = tokens(source),
      right = tokens(target)
    const span = (text, parts, i, j) => {
      const start = parts[i]?.index ?? text.length
      return [
        start,
        i < j ? parts[j - 1].index + parts[j - 1][0].length : start,
      ]
    }
    const changes = []
    for (let [i, j, k, l] of changedParts(
      left.map((x) => x[0]),
      right.map((x) => x[0]),
    )) {
      const chunks = [],
        tail = []
      if (k < l && /^[.?!]$/.test(right[l - 1][0]) && !/[.?!]$/.test(source))
        tail.push([j, j, l - 1, l--])
      while (i < j && k < l && related(left[i][0], right[k][0]))
        chunks.push([i, ++i, k, ++k])
      while (i < j && k < l && related(left[j - 1][0], right[l - 1][0]))
        tail.unshift([j - 1, j--, l - 1, l--])
      if (i < j || k < l) chunks.push([i, j, k, l])
      for (const [a, b, c, d] of [...chunks, ...tail]) {
        const [start, end] = span(source, left, a, b)
        const before = source.slice(start, end)
        const after = target.slice(...span(target, right, c, d))
        if (before === after) continue
        const preceding = source.slice(0, start).trim()
        const next = left[b]?.[0].toLowerCase()
        const repeated =
          before && !after && next === left[b - 1][0].toLowerCase()
        const [title, reason] = repeated
          ? ['Từ lặp', 'Từ này xuất hiện hai lần liền nhau.']
          : explain(before, after, kind, preceding)
        changes.push({ start, end, before, after, title, reason })
      }
    }
    // A moved word stays two changes here: remove it, then add it where it belongs.
    for (const item of changes) {
      if (!item.before || item.after) continue
      const old = item.before.toLowerCase()
      const move = changes.find(
        (x) => !x.before && x.after.toLowerCase() === old,
      )
      if (!move) continue
      const reason =
        old === 'yesterday'
          ? REASONS.order
          : 'Đổi vị trí cụm từ theo câu gợi ý.'
      for (const x of [item, move])
        Object.assign(x, { title: 'Trật tự từ', reason })
    }
    return changes
  }

  // The model rewrites names it has not seen: Da Lat became "a lake". It gets familiar
  // names instead, and review() puts the learner's own words back.
  const NAMES = [
    [['London', 'Paris', 'Tokyo', 'Rome', 'Berlin'],
      `ho chi minh city|ho chi minh|buon ma thuot|ha long bay|da lat|dalat|ha noi|hanoi|da nang|danang|sai gon|saigon
      |hoi an|nha trang|vung tau|phu quoc|sa pa|sapa|ha long|hai phong|can tho|quy nhon|ninh binh|mui ne|phan thiet
      |con dao|bien hoa|binh duong|dong nai|thanh hoa|nghe an|ha giang|bac ninh|quang ninh|quang nam|tay ninh|ben tre
      |ca mau|cao bang|lang son|moc chau|tam dao|ba vi|phong nha|hue`],
    [['pizza', 'pasta', 'sushi', 'curry'],
      `bun bo hue|bun bo|bun cha|bun rieu|banh mi|banh xeo|banh chung|banh cuon|banh trang|com tam|goi cuon|cha gio
      |mi quang|cao lau|hu tieu|nuoc mam|tra sua|pho`],
    [['Sam', 'Alex', 'Chris', 'Robin', 'Kim'],
      `linh|huong|nguyen|trang|phuong|quang|tuan|minh|hoang|khanh|ngoc|thuy|hanh|duc|thanh|trung|cuong|quynh|khoa
      |phuc|nhung|hieu|thu ha|thao|vy|nhi|chau|loc|tien`],
    // These are also English or ordinary words, so only a capital letter shows a name.
    [['Sam', 'Alex', 'Chris', 'Robin', 'Kim'], 'Lan|Mai|(?<!Viet )Nam|Hoa|Hai|Bao|Tam|Tran|Nga|Dat|Son|Vinh|Lam|Dung|Tu', true],
  ].map(([standIns, names, capital]) => [
    standIns,
    new RegExp('(?<!' + word + ')(?:' + names.replace(/\s*\n\s*/g, '') + ')(?!' + word + ')', capital ? 'gu' : 'giu'),
  ])
  // One letter stays one letter, so positions match the learner's text.
  const withoutMarks = (text) =>
    [...text].map((x) => (/đ/i.test(x) ? (x === 'đ' ? 'd' : 'D') : x.normalize('NFD')[0])).join('')
  function hideNames(text) {
    text = text.normalize('NFC')
    const hidden = new Map()
    const used = new Set((text.match(/[A-Za-z]+/g) ?? []).map((x) => x.toLowerCase()))
    for (const [standIns, pattern] of NAMES) {
      const plain = withoutMarks(text)
      let result = '',
        from = 0
      for (const { 0: name, index } of plain.matchAll(pattern)) {
        const key = name.toLowerCase()
        if (!hidden.has(key)) {
          const free = standIns.find((x) => !used.has(x.toLowerCase()))
          if (!free) continue
          used.add(free.toLowerCase())
          const own = text.slice(index, index + name.length)
          // Dishes are ordinary nouns. People and places need capitals.
          hidden.set(key, [free, free === free.toLowerCase() ? own : own.replace(/(?<=^| )\p{Ll}/gu, (x) => x.toUpperCase())])
        }
        result += text.slice(from, index) + hidden.get(key)[0]
        from = index + name.length
      }
      text = result + text.slice(from)
    }
    return { text, hidden: [...hidden.values()] }
  }
  // Returns nothing when the reply lost a name.
  function showNames(text, hidden) {
    for (const [standIn, name] of hidden) {
      const pattern = new RegExp('\\b' + standIn + '\\b', 'gi')
      if (text.search(pattern) < 0) return
      text = text.replace(pattern, () => name)
    }
    return text
  }
  // Names outside the list. A word with a capital inside the sentence must survive,
  // unless it is a verb or belongs to the same word: Apple and apples, Go and went.
  function keepsNames(source, proposal) {
    const words = proposal.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
    const common = proposal.match(/(?<![\p{L}\p{N}])(?:\p{Ll}+|[A-Z][a-z]+day|January|February|August|September|October|November|December|English|Vietnam|Vietnamese)(?![\p{L}\p{N}])/gu) ?? []
    return [...source.matchAll(/(?<=[\p{L}\p{N},;] )\p{Lu}\p{L}+/gu)].every(([name]) => {
      const low = name.toLowerCase()
      return (
        words.includes(low) ||
        low in irregular ||
        common.some((x) => low.length > 3 && ratio(low, x.toLowerCase()) >= 0.75) ||
        words.some((x) => x.startsWith(low) || (x.length > 3 && low.startsWith(x)) || x === 'viet' + low) ||
        /^(?:The|An?|In|On|At|To|And|But|So|Is|Are|Was|Were|Am|Me|He|She|It|We|They|My|His|Her)$/.test(name)
      )
    })
  }

  // The prompt and reply format of scripts/nano/wire.py.
  const clean = (text) => text.replaceAll('|', '/').replace(/\s+/g, ' ').trim()
  function prompt(question, time, answer) {
    const user =
      'Question: ' +
      question +
      '\nTime: ' +
      time +
      '\nAnswer: ' +
      clean(normalize(clean(hideNames(answer).text)))
    return (
      '<|im_start|>system\nCorrect the English answer.<|im_end|>\n<|im_start|>user\n' +
      // clean() removed every |, so the learner cannot open or close a chat turn.
      user +
      '<|im_end|>\n<|im_start|>assistant\n'
    )
  }
  // "I am" and "I'm" are both right, so swapping them is not a correction.
  const longForm = (text) =>
    text
      .replaceAll('’', "'")
      .replace(/\b(can't|cannot)\b/gi, 'can not')
      .replace(/\bwon't\b/gi, 'will not')
      .replace(/n't\b/g, ' not')
      .replace(/'m\b/g, ' am')
      .replace(/'re\b/g, ' are')
      .replace(/'ll\b/g, ' will')
      .replace(/'ve\b/g, ' have')
      .replace(/\b(he|she|it|that|there)'s\b/gi, '$1 is')
  // edits() matches skills.py, where every question is about yesterday. These rules
  // look at the words around each change and at the time of the question instead.
  const list = (text) => new Set(text.split(' '))
  const HELPERS = /\b(?:will|won['’]t|can|can['’]t|must|should|would|could|to|(?:will|can) not)$/i
  const COUNTED = /\b(?:a|an|the|my|your|his|her|our|their|many|some|several|few|more|two|three|four|five|of|\d+)$/i
  const BE = list('am is are was were')
  const PREPOSITIONS = list('to on at in for with from by of about into')
  const PRONOUNS = list('i you he she it we they me him her us them')
  const RELATIVE = list('which who that whom what where when')
  const DETERMINERS = list('a an the my your his her our their this that these those')
  const UNCOUNTED = list(
    'homework housework information advice furniture luggage money hair music traffic work bread rice water news knowledge equipment weather',
  )
  const PLURALS = {
    child: 'children', man: 'men', woman: 'women', person: 'people', foot: 'feet',
    tooth: 'teeth', leaf: 'leaves', knife: 'knives', wife: 'wives', life: 'lives', mouse: 'mice',
  }
  const FEELINGS = /^(?:bor|interest|excit|tir|surpris|amaz|disappoint|confus|relax|annoy|frighten|shock|embarrass|worr)/
  const VERBS = new Set([
    ...Object.keys(irregular),
    ...'want need like live love work play cook clean watch wash help look walk talk stay start stop study learn listen enjoy open close call ask answer visit travel hang cost rain teach turn use try hate finish'.split(' '),
  ])
  const third = (word) => [word + 's', word + 'es', word.replace(/y$/, 'ies')]
  const gerund = (verb) => [
    verb + 'ing', verb.replace(/e$/, 'ing'), verb.replace(/(\w)$/, '$1$1ing'),
  ]
  const pastForm = (word) => PAST.has(word) || word.endsWith('ed')

  const has = (text, part) =>
    alone(part.toLowerCase().replace(/[^\p{L}\p{N}'’ ]/gu, '')).test(text.toLowerCase())
  const MODAL = /\b(?:will|won['’]t|can|can['’]t|must|should|shouldn['’]t|would|could)(?: not)?$/i
  const AFTER_BE = /(?:\b(?:am|is|are|was|were|be|feel|felt|very|so|too|really)|['’](?:m|re))(?: (?:not|always|usually|often|very|so|too|really|quite))*$/i
  const FREQUENCY = list('always usually often sometimes never rarely also')
  const PLACE_OR_TIME = list('in on at to for with from near next last every yesterday today tomorrow tonight now')
  // Words that kept their form but moved.
  function orderReason(text) {
    const first = text.split(' ')[0]
    if (text === 'very much' || text === 'a lot' || text === 'well')
      return 'Cụm này đứng sau động từ và tân ngữ.'
    if (FREQUENCY.has(text))
      return 'Từ chỉ mức độ thường xuyên đứng trước động từ thường và sau to be.'
    if (PLACE_OR_TIME.has(first))
      return 'Cụm chỉ thời gian hoặc nơi chốn thường đứng đầu hoặc cuối câu.'
    if (!PRONOUNS.has(first) && !BE.has(first) && !VERBS.has(first))
      return 'Trong tiếng Anh, từ miêu tả đứng trước danh từ chính, ví dụ a red car.'
    return 'Câu kể đi theo thứ tự chủ ngữ, động từ, tân ngữ.'
  }

  // "made" is the corrected sentence up to this change, "rest" what follows it.
  function reasonFor(time, sentence, answer, made, rest, change, kind) {
    const old = change.before.toLowerCase(),
      fresh = change.after.toLowerCase()
    const { before, after } = change
    const last = made.toLowerCase().match(/[\p{L}'’]+$/u)?.[0] ?? ''
    const next = rest.toLowerCase().match(/^[\p{L}'’]+/u)?.[0] ?? ''
    const past = time === 'past'
    if (before && old === fresh && /^\p{Lu}/u.test(before) && /^\p{Ll}/u.test(after))
      return ['Viết hoa', 'Từ này không đứng đầu câu và không phải tên riêng nên viết thường.']
    if (/^(?:don|doesn)['’]t$/.test(old) && /^didn['’]t$/.test(fresh))
      return ['Thì quá khứ', 'Kể chuyện đã qua thì phủ định bằng didn’t, không dùng don’t hoặc doesn’t.']
    if (/^(?:don|doesn)['’]t$/.test(old) && /^(?:don|doesn)['’]t$/.test(fresh))
      return ['Chủ ngữ và động từ', 'He, she, it hoặc một người đi với doesn’t. I, you, we, they đi với don’t.']
    if (change.title === 'Trật tự từ') return [change.title, orderReason(old || fresh)]
    if (['Viết hoa', 'Dấu câu', 'Từ lặp', 'Phủ định'].includes(change.title))
      return
    // "I very like tea": the most common way to misplace "very".
    const verylike = sentence.toLowerCase().match(/\bvery (\p{L}+)/u)?.[1] ?? ''
    if (VERBS.has(verylike) && (/^very\b/.test(old) || /^(?:very much|a lot|really)$/.test(fresh)))
      return [
        has(answer, 'very much') ? 'Trật tự từ' : 'Chọn từ',
        'Very không đứng trước động từ. Hãy nói really like hoặc like … very much.',
      ]
    if (/^there (?:is|are|was|were)\b/.test(fresh))
      return ['There is, there are', 'Muốn nói ở đâu có cái gì, dùng there is hoặc there are.']
    if ((old && !fresh && has(answer, old) && old.length > 2 && !DETERMINERS.has(old) && !PRONOUNS.has(old)) ||
        (fresh && !old && has(sentence, fresh) && fresh.length > 2 && !DETERMINERS.has(fresh) && !PRONOUNS.has(fresh) && !PREPOSITIONS.has(fresh) && !BE.has(fresh))) {
      const text = old || fresh
      // The word may simply be used twice; only a drop in one place and a gain in another is a move.
      const count = (whole) => whole.toLowerCase().match(alone(text.replace(/[^\p{L}\p{N}'’ ]/gu, '')))?.length ?? 0
      if (count(sentence) === count(answer)) return ['Trật tự từ', orderReason(text)]
    }
    if ((old === 'more' && !fresh && /er$/.test(next)) || (last === 'more' && old && /er$/.test(old) && !/er$/.test(fresh)))
      return ['So sánh hơn', 'Chỉ dùng một dấu hiệu so sánh: more hoặc đuôi -er, không dùng cả hai.']
    if (/^will\b/.test(old) && !/^will\b/.test(fresh) && /\b(?:if|when|before|after|until)\b[^,]*$/i.test(made))
      return ['Thì hiện tại', 'Sau if, when, before, after, nói về tương lai vẫn dùng thì hiện tại.']
    if (old === 'must' && fresh === 'have to' && /n['’]t$/.test(last))
      return ['Chọn từ', 'Must không đứng sau don’t. Không bắt buộc phải làm thì nói don’t have to.']
    if (old === 'everyday' || (last === 'every' && fresh === 'day' && !old))
      return [
        'Viết tách từ',
        'Every day viết tách nghĩa là mỗi ngày. Everyday viết liền là tính từ, đứng trước danh từ.',
      ]
    if (last === 'there' && ['have', 'has', 'had'].includes(old) && BE.has(fresh))
      return ['There is, there are', 'Nói ở đâu có cái gì thì dùng there is hoặc there are, không dùng there have.']
    if (old === 'lately' && fresh === 'late')
      return ['Chọn từ', 'Lately nghĩa là gần đây. Muốn nói muộn thì dùng late.']
    if (old === 'to' && !fresh && /\b(?:make|makes|made|making|let|lets) [\p{L}'’]+(?: [\p{L}'’]+)?$/iu.test(made))
      return ['Dạng động từ', 'Sau make hoặc let và người, dùng động từ nguyên mẫu, không có to.']
    if (AFTER_BE.test(made) && /(?:ness|ity)$/.test(old) && old.slice(0, 3) === fresh.slice(0, 3))
      return ['Dạng từ', 'Sau to be cần một tính từ: ' + after + '.']
    // Forms of "be" and "have".
    const gainedBe =
      (!old && BE.has(fresh)) ||
      (PRONOUNS.has(old) && /['’](?:m|re|s)$/.test(fresh) && fresh.startsWith(old))
    if (gainedBe)
      return [
        'Động từ to be',
        past
          ? 'Trước tính từ, danh từ, nơi chốn hoặc động từ thêm -ing cần có to be. Kể chuyện đã qua thì dùng was hoặc were.'
          : 'Trước tính từ, danh từ, nơi chốn hoặc động từ thêm -ing cần có am, is hoặc are.',
      ]
    if (
      (BE.has(old) && !fresh) ||
      (PRONOUNS.has(fresh) && /['’](?:m|re|s)$/.test(old) && old.startsWith(fresh))
    )
      return ['Thừa to be', 'Ở đây đã có động từ chính nên không cần thêm to be.']
    if (['is', 'was', 'has'].includes(old) && ['are', 'were', 'have'].includes(fresh) && /\b(?:people|children|men|women)\b/i.test(made))
      return ['Chủ ngữ và động từ', 'People, children, men, women là số nhiều nên đi với ' + after + '.']
    const present = list('am is are have has do does')
    if (
      (present.has(old) && present.has(fresh) && BE.has(old) === BE.has(fresh)) ||
      (['was', 'were'].includes(old) && ['was', 'were'].includes(fresh))
    )
      return ['Chủ ngữ và động từ', 'Chọn dạng động từ phù hợp với chủ ngữ.']
    // Verb forms.
    if (old.endsWith('ed') && fresh && irregular[old.replace(/e?d$/, '')] === fresh)
      return [
        'Thì quá khứ',
        'Động từ này có dạng quá khứ riêng: ' + after + '. Không thêm -ed.',
      ]
    if (old && fresh && HELPERS.test(made) && [...third(fresh), ...gerund(fresh)].includes(old))
      return ['Dạng động từ', 'Sau will, can, must hoặc to, dùng động từ nguyên mẫu.']
    if (
      FEELINGS.test(old) &&
      FEELINGS.test(fresh) &&
      (FEELING.includes(last) || /['’](?:m|re|s)$/.test(last)) &&
      /(?:ed|ing)$/.test(old) &&
      /(?:ed|ing)$/.test(fresh)
    )
      return [
        'Dạng từ',
        'Đuôi -ed nói về cảm xúc của người, đuôi -ing nói về thứ gây ra cảm xúc đó.',
      ]
    if (/^\p{L}+ing$/u.test(fresh) && old && !gerund(fresh).includes(old) && ratio(old, fresh) >= 0.5) {
      if (BE.has(last) || /['’](?:m|re|s)$/.test(last))
        return ['Dạng -ing', 'Ở đây sau to be dùng động từ thêm -ing, không dùng động từ nguyên mẫu.']
      if (PREPOSITIONS.has(last))
        return ['Dạng -ing', 'Sau giới từ như by, at, for, động từ thêm -ing.']
      return [
        'Dạng -ing',
        'Ở vị trí này động từ cần đuôi -ing, vì nó gọi tên một hoạt động hoặc nối tiếp việc đang diễn ra.',
      ]
    }
    if (fresh === old + 'ed' || fresh === old + 'd' || fresh === old + 'y' || fresh === old.replace(/e$/, 'y')) {
      if (old !== fresh && AFTER_BE.test(made))
        return ['Dạng từ', 'Sau to be hoặc very, so, too cần một tính từ: ' + after + '.']
    }
    if (old && pastForm(fresh) && !pastForm(old))
      return past
        ? [
            'Thì quá khứ',
            'Câu hỏi nhắc đến chuyện đã qua. Dùng dạng quá khứ của động từ để kể việc đã xảy ra.',
          ]
        : [
            'Dạng động từ',
            'Động từ ở chỗ này cần dạng khác để khớp với thời gian và các từ đứng trước.',
          ]
    if (gerund(fresh).includes(old) && fresh)
      return [
        'Dạng động từ',
        ['and', 'or'].includes(last)
          ? 'Hai động từ nối bằng and hoặc or phải cùng dạng.'
          : time === 'habit'
            ? 'Việc thường làm dùng thì hiện tại đơn, động từ không thêm -ing.'
            : 'Ở vị trí này động từ không thêm -ing.',
      ]
    if (!old && ['will', "'ll"].includes(fresh))
      return ['Thì tương lai', 'Dùng will và động từ nguyên mẫu để nói về việc sắp làm.']
    const verb = VERBS.has(old) || PRONOUNS.has(last) || RELATIVE.has(last) || kind === 'tense'
    const noun = COUNTED.test(made) || (PREPOSITIONS.has(last) && last !== 'to')
    if (old && !noun && verb && !past && third(old).includes(fresh))
      return [
        'Chủ ngữ và động từ',
        'Với he, she, it hoặc một người, động từ ở hiện tại thêm -s hoặc -es.',
      ]
    if (fresh && !noun && !past && third(fresh).includes(old) && (VERBS.has(fresh) || PRONOUNS.has(last)))
      return [
        'Chủ ngữ và động từ',
        'Với I, you, we, they hoặc nhiều người, động từ ở hiện tại không thêm -s.',
      ]
    // Nouns.
    if (old && [old + "'s", old + '’s'].includes(fresh))
      return ['Sở hữu', "Thêm 's sau tên hoặc người để nói vật thuộc về người đó."]
    if (Object.values(PLURALS).includes(fresh) && ratio(old, fresh) >= 0.4)
      return ['Số nhiều', 'Danh từ này có dạng số nhiều riêng: ' + after + '. Không thêm -s như thường lệ.']
    if (UNCOUNTED.has(fresh) && old === fresh + 's')
      return ['Danh từ không đếm được', 'Danh từ ' + after + ' không đếm được nên không thêm -s.']
    if (last === 'every' && third(fresh).includes(old))
      return ['Số ít', 'Sau every dùng danh từ số ít.']
    if (old && third(old).includes(fresh))
      return ['Số nhiều', 'Thêm -s hoặc -es khi nói đến từ hai người hay vật trở lên, hoặc nói chung về cả loại.']
    // Small words.
    if (change.title === 'Mạo từ') {
      if (!old && ['a', 'an'].includes(fresh))
        return ['Mạo từ', 'Danh từ đếm được số ít cần a hoặc an khi nhắc tới lần đầu. Dùng an trước âm nguyên âm.']
      if (fresh === 'the' && !old && last === 'in' && /^(?:morning|afternoon|evening)$/.test(next))
        return ['Mạo từ', 'Cụm cố định: in the morning, in the afternoon, in the evening.']
      if (!fresh && /^\p{Lu}/u.test(rest))
        return ['Mạo từ', 'Phần lớn tên người, thành phố và quốc gia không đi với the.']
      return
    }
    if (['a', 'an'].includes(old) && ['some', 'any'].includes(fresh))
      return ['Mạo từ', 'Không dùng a hoặc an với danh từ không đếm được hoặc số nhiều.']
    if (old === 'for' && fresh === 'to' && !DETERMINERS.has(next) && !PRONOUNS.has(next))
      return ['Mục đích', 'Nói mục đích thì dùng to và động từ nguyên mẫu, không dùng for.']
    if (!old && fresh === 'to')
      return DETERMINERS.has(next) || PRONOUNS.has(next) || /^\p{Lu}/u.test(rest)
        ? ['Thiếu to', 'Sau từ đứng trước cần to để nối với người, vật hoặc nơi đến.']
        : ['Thiếu to', 'Cần to để nối từ đứng trước với động từ nguyên mẫu hoặc danh từ theo sau.']
    if (fresh === 'for' && old !== 'since' && /^(?:an?|one|two|three|four|five|six|ten|many|several|\d+) (?:minute|hour|day|week|month|year)s?\b/i.test(rest))
      return ['Giới từ', 'Dùng for trước một khoảng thời gian, ví dụ for two weeks.']
    if (old === 'since' && fresh === 'for')
      return ['Giới từ', 'For đi với khoảng thời gian, since đi với mốc bắt đầu.']
    if (old === 'not' && /^(?:don|doesn|didn)['’]t$/.test(fresh))
      return ['Phủ định', 'Động từ thường cần don’t, doesn’t hoặc didn’t để tạo câu phủ định.']
    if (PREPOSITIONS.has(fresh) && (!old || PREPOSITIONS.has(old)))
      return [
        'Giới từ',
        old
          ? 'Ở đây dùng ' + after + ', không dùng ' + before + '. Giới từ thường đi cố định với từ bên cạnh.'
          : 'Thiếu giới từ ' + after + ' để nối với phần theo sau.',
      ]
    if (old === 'to' && !fresh && MODAL.test(made))
      return ['Dạng động từ', 'Sau can, must, should, will dùng động từ nguyên mẫu, không có to.']
    if (old === 'to' && !fresh && /^(?:go|goes|going|went)$/.test(last) && /ing$/.test(next))
      return ['Dạng -ing', 'Nói về hoạt động thì dùng go và động từ thêm -ing, không có to: go swimming.']
    if (old === 'to' && !fresh && ['abroad', 'home', 'here', 'there'].includes(next))
      return ['Giới từ', 'Abroad, home, here, there đã chỉ nơi đến nên không cần to.']
    if (old === 'of' && !fresh && last === 'because')
      return ['Từ nối', 'Trước một câu có chủ ngữ và động từ thì dùng because, không dùng because of.']
    if (PREPOSITIONS.has(old) && !fresh && ['last', 'next', 'every', 'this'].includes(next))
      return ['Giới từ', 'Trước last, next, every, this không dùng giới từ chỉ thời gian.']
    if (PREPOSITIONS.has(old) && !fresh) return
    if (made && PRONOUNS.has(old) && !fresh)
      return ['Thừa chủ ngữ', 'Phần này đã có chủ ngữ, không nhắc lại bằng đại từ ' + before + '.']
    if (['but', 'so'].includes(old) && ['', ','].includes(fresh))
      return ['Từ nối', 'Đã có although hoặc because thì không dùng thêm but hoặc so.']
    if ((PRONOUNS.has(old) && PRONOUNS.has(fresh)) || (RELATIVE.has(old) && RELATIVE.has(fresh)))
      return RELATIVE.has(old)
        ? ['Đại từ', 'Dùng who cho người, which cho vật.']
        : ['Đại từ', 'I, he, she, we, they làm chủ ngữ. Me, him, her, us, them đứng sau động từ hoặc giới từ.']
    if (/^there (?:is|are|was|were)$/.test(fresh))
      return ['There is, there are', 'Muốn nói ở đâu có cái gì, dùng there is hoặc there are.']
    // Whole words.
    if (old && [old + 'ly', old.replace(/y$/, 'ily'), old.replace(/le$/, 'ly')].includes(fresh) && fresh.endsWith('ly'))
      return ['Trạng từ', 'Từ này nói rõ cách làm một việc nên cần dạng trạng từ, thường có đuôi -ly.']
    const single = /^[\p{L}'’]+$/u
    if (single.test(old) && single.test(fresh)) {
      const close = ratio(old, fresh)
      const grown = old.startsWith(fresh) || fresh.startsWith(old)
      const added = grown ? (fresh.length > old.length ? fresh.slice(old.length) : old.slice(fresh.length)) : ''
      if (close >= 0.75 && (!grown || (added.length === 1 && !'sydnr'.includes(added))) && Math.abs(old.length - fresh.length) <= 1 && old[0] === fresh[0])
        return ['Chính tả', 'Từ đúng ở đây viết là ' + after + '.']
      if (close >= 0.6 && old.slice(0, 3) === fresh.slice(0, 3))
        return ['Dạng từ', 'Hai từ cùng gốc, nhưng ở vị trí này cần dạng ' + after + '.']
    }
    if (old && fresh)
      return ['Chọn từ', 'Để diễn đạt ý này, tiếng Anh dùng “' + after + '”, không dùng “' + before + '”.']
    if (fresh) return ['Thiếu từ', 'Câu cần thêm “' + after + '” ở đây để trọn ý.']
    return ['Thừa từ', 'Câu không cần “' + before + '” ở đây.']
  }
  function explainAll(time, sentence, answer, changes, kind) {
    let made = '',
      from = 0
    return changes.map((change) => {
      made += sentence.slice(from, change.start)
      from = change.end
      const rest = sentence.slice(change.end).trim()
      const [title, reason] = reasonFor(time, sentence, answer, made.trim(), rest, change, kind) ?? [
        change.title,
        change.reason,
      ]
      made = made.trimEnd() + ' ' + change.after + ' '
      return { ...change, title, reason }
    })
  }
  // Turns one reply line into the V8 response described in docs/tutor/v8/model.md.
  function review(sentence, line, time = 'past') {
    if (!hasLetters(sentence)) return { kind: 'empty' }
    const parts = line
      .trim()
      .split('|')
      .map((x) => x.trim())
    const [context, kind] = parts
    let correction = parts[2]
    if (
      parts.length !== 3 ||
      !CONTEXTS.includes(context) ||
      !KINDS.includes(kind) ||
      !correction
    )
      return { kind: 'unsure' }
    if (context === 'unrelated' || context === 'unsure')
      return { kind: context }
    correction = showNames(correction, hideNames(sentence).hidden)
    if (
      !correction ||
      !keepsNames(sentence, correction) ||
      !safeSuggestion(normalize(clean(sentence)), correction)
    )
      return { kind: 'unsure' }
    const answer = normalize(correction)
    const changes = explainAll(
      time,
      sentence,
      answer,
      edits(sentence, answer, kind),
      kind,
    ).filter((x) => longForm(x.before) !== longForm(x.after))
    if (context === 'time') return { kind: 'time', answer, edits: changes }
    if (changes.length) return { kind: 'repair', answer, edits: changes }
    return { kind: 'correct', answer: normalize(clean(sentence)), edits: [] }
  }

  // Leans towards letting text through, so a misspelled English word is not blocked.
  const VIETNAMESE = new Set(
    'toi minh hom qua nay cua khong duoc nguoi nhung va la voi roi choi ngu lam hoc truong anh em chi ban nha ngay sang chieu toi'.split(
      ' ',
    ),
  )
  const hasLetters = (text) => /\p{L}/u.test(text)
  function isEnglish(text) {
    if (!hasLetters(text)) return false
    const words = text.normalize('NFC').match(/[\p{L}'’]+/gu) ?? []
    const letters = words.join('')
    if (/[^\p{Script=Latin}'’]/u.test(letters)) return false
    // Ignore the same local names and dishes that the prompt replaces.
    const masked = hideNames(text).text.match(/[\p{L}'’]+/gu) ?? []
    const marked = masked.filter(
      (x) =>
        /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(x) &&
        !/^\p{Lu}/u.test(x),
    )
    const plain = words.filter((x) => VIETNAMESE.has(x.toLowerCase()))
    return !marked.length && plain.length < Math.max(2, words.length / 2)
  }
  return { hasLetters, normalize, safeSuggestion, edits, prompt, review, isEnglish }
})()
if (typeof module !== 'undefined') module.exports = nanoGrade
