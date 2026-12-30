// Finds words worth reading again from the sounds that the speech model heard.
// Only consonants are judged: the model mixes up vowels even in clear recordings.
// Sounds are the model's own symbols. In read-aloud.json, "?" marks a consonant that natural
// speech may change or drop, and "a/b" lists the accepted sounds.
const pronounce = (() => {
  const vowels = new Set('ɑ æ ə aʊ aɪ ɛ ɝ eɪ ɪ i oʊ ɔɪ ʊ u'.split(' '))
  const isBreak = (sound) => sound === '|' || sound === ' ' || /^[[<]/.test(sound)

  // Merge the model's frames into sounds. A blank between two equal frames means the
  // sound was said twice.
  function collapse(frames) {
    const heard = []
    let last = null
    for (const sound of frames) {
      if (sound !== last && !isBreak(sound)) heard.push(sound)
      last = sound
    }
    return heard
  }
  function cost(want, sound) {
    if (want.accepted.includes(sound)) return 0
    return vowels.has(want.accepted[0]) === vowels.has(sound) ? 1 : 1.9
  }
  // Pair wanted sounds with heard ones: [wanted or null, heard or null].
  function align(wanted, heard) {
    const table = Array.from({ length: wanted.length + 1 }, (_, i) =>
      Array.from({ length: heard.length + 1 }, (_, j) => (i ? i : j)),
    )
    for (let i = 1; i <= wanted.length; i++)
      for (let j = 1; j <= heard.length; j++)
        table[i][j] = Math.min(
          table[i - 1][j - 1] + cost(wanted[i - 1], heard[j - 1]),
          table[i - 1][j] + 1,
          table[i][j - 1] + 1,
        )
    const pairs = []
    let i = wanted.length
    let j = heard.length
    while (i || j) {
      if (i && j && table[i][j] === table[i - 1][j - 1] + cost(wanted[i - 1], heard[j - 1]))
        pairs.unshift([wanted[--i], heard[--j]])
      else if (i && table[i][j] === table[i - 1][j] + 1) pairs.unshift([wanted[--i], null])
      else pairs.unshift([null, heard[--j]])
    }
    return pairs
  }
  function wantedSounds(sounds) {
    return sounds.split(' ').flatMap((word, index) =>
      word.split('_').map((mark, at) => {
        const accepted = mark.replace('?', '').split('/')
        return { accepted, judged: !mark.endsWith('?') && !vowels.has(accepted[0]), word: index, at }
      }),
    )
  }
  // Words to read again, in sentence order: [{ word: index, sounds: [unclear consonants] }].
  // "s+k" means that a vowel was pushed between the two.
  // null means that this was not the sentence at all, so no single word can be named.
  function review(sounds, heard) {
    const wanted = wantedSounds(sounds)
    const pairs = align(wanted, heard)
    const matched = pairs.filter(([want, got]) => want?.accepted.includes(got)).length
    if (matched < wanted.length * 0.4) return null
    const unclear = new Map()
    const flag = (word, sound) => unclear.set(word, (unclear.get(word) ?? new Set()).add(sound))
    let previous = null
    let extra = false
    for (const [want, got] of pairs) {
      if (!want) {
        extra ||= vowels.has(got)
        continue
      }
      if (want.judged && !want.accepted.includes(got)) flag(want.word, want.accepted[0])
      // A vowel pushed between two opening consonants, as in "sờ-cun".
      if (extra && want.at === 1 && !vowels.has(want.accepted[0]) && !vowels.has(previous.accepted[0]))
        flag(want.word, previous.accepted[0] + '+' + want.accepted[0])
      extra = false
      previous = want
    }
    return [...unclear].map(([word, found]) => ({ word, sounds: [...found] }))
  }
  // The sounds that review can name in a text, in the same form: "θ", or "s+k" for a pair.
  function judged(sounds) {
    const found = new Set()
    let previous = null
    for (const want of wantedSounds(sounds)) {
      const consonant = !vowels.has(want.accepted[0])
      if (want.judged) found.add(want.accepted[0])
      if (want.at === 1 && consonant && !vowels.has(previous.accepted[0])) found.add(previous.accepted[0] + '+' + want.accepted[0])
      previous = want
    }
    return [...found]
  }
  // Which of several sentences was read: its index, or -1 when none is clearly the closest.
  function pick(sentences, heard) {
    const scores = sentences.map((sounds, index) => {
      const wanted = wantedSounds(sounds)
      const pairs = align(wanted, heard)
      const matched = pairs.filter(([want, got]) => want?.accepted.includes(got)).length
      return { index, score: matched / Math.max(wanted.length, heard.length) }
    })
    scores.sort((a, b) => b.score - a.score)
    const [first, second] = scores
    return first.score >= 0.35 && first.score - (second?.score ?? 0) >= 0.1 ? first.index : -1
  }
  return { collapse, review, judged, pick }
})()
