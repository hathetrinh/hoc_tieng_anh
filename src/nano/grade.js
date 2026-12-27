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

  // The prompt and reply format of scripts/nano/wire.py.
  const clean = (text) => text.replaceAll('|', '/').replace(/\s+/g, ' ').trim()
  function prompt(question, time, answer) {
    const user =
      'Question: ' +
      question +
      '\nTime: ' +
      time +
      '\nAnswer: ' +
      clean(normalize(clean(answer)))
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
  // edits() matches skills.py, where every question is about yesterday. Reword what
  // does not fit the time of the question that was asked.
  const HELPERS = /(?:\b(?:will|won['’]t|can|must|should|would|could|to)|\b(?:will|can) not)$/i
  const COUNTED = /\b(?:a|an|the|my|your|his|her|our|their|many|some|several|few|two|three|four|five|\d+)$/i
  function explainFor(time, sentence, change, kind) {
    const old = change.before.toLowerCase(),
      fresh = change.after.toLowerCase()
    const preceding = sentence.slice(0, change.start).trim()
    const say = (title, reason) => ({ ...change, title, reason })
    if (
      old &&
      fresh &&
      HELPERS.test(preceding) &&
      [fresh + 's', fresh + 'es', fresh + 'ing', fresh.replace(/e$/, 'ing')].includes(old)
    )
      return say(
        'Dạng động từ',
        'Sau will, can, must hoặc to, dùng động từ nguyên mẫu.',
      )
    if (change.title === 'Thì quá khứ')
      return time === 'past'
        ? say(
            change.title,
            'Câu hỏi nhắc đến chuyện đã qua. Dùng dạng quá khứ của động từ để kể việc đã xảy ra.',
          )
        : say(
            'Dạng động từ',
            'Động từ ở chỗ này cần dạng khác để khớp với thời gian và các từ đứng trước.',
          )
    if (time === 'past') return change
    if (time === 'future' && ['will', "'ll"].includes(fresh) && !old)
      return say(
        'Thì tương lai',
        'Dùng will và động từ nguyên mẫu để nói về việc sắp làm.',
      )
    if (
      change.title === 'Số nhiều' &&
      !COUNTED.test(preceding) &&
      (/\b(?:he|she|it)$/i.test(preceding) ||
        kind === 'tense' ||
        Object.hasOwn(irregular, old))
    )
      return say(
        'Chủ ngữ và động từ',
        'Với he, she, it hoặc một người, động từ ở hiện tại thêm -s hoặc -es.',
      )
    return change
  }
  // Turns one reply line into the V8 response described in docs/tutor/v8/model.md.
  function review(sentence, line, time = 'past') {
    const parts = line
      .trim()
      .split('|')
      .map((x) => x.trim())
    const [context, kind, correction] = parts
    if (
      parts.length !== 3 ||
      !CONTEXTS.includes(context) ||
      !KINDS.includes(kind) ||
      !correction
    )
      return { kind: 'unsure' }
    if (context === 'unrelated' || context === 'unsure')
      return { kind: context }
    if (!safeSuggestion(normalize(clean(sentence)), correction))
      return { kind: 'unsure' }
    const answer = normalize(correction)
    const changes = edits(sentence, answer, kind)
      .filter((x) => longForm(x.before) !== longForm(x.after))
      .map((x) => explainFor(time, sentence, x, kind))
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
  function isEnglish(text) {
    const words = text.normalize('NFC').match(/[\p{L}'’]+/gu) ?? []
    const letters = words.join('')
    if (/[^\p{Script=Latin}'’]/u.test(letters)) return false
    const marked = words.filter(
      (x) =>
        /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(x) &&
        !/^\p{Lu}/u.test(x),
    )
    const plain = words.filter((x) => VIETNAMESE.has(x.toLowerCase()))
    return !marked.length && plain.length < Math.max(2, words.length / 2)
  }
  return { normalize, safeSuggestion, edits, prompt, review, isEnglish }
})()
if (typeof module !== 'undefined') module.exports = nanoGrade
