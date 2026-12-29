// Trial words and phoneme comparison. Sounds use the recognizer's own symbols:
// no length marks, "ə" also stands for /ʌ/, "ɑ" for /ɔː/, and there is no /ʒ/.
export const words = [
  // word, sounds, index of the sound on trial, suggested wrong reading
  ['think', 'θ ɪ ŋ k', 0, 'tink'],
  ['three', 'θ ɹ i', 0, 'tree'],
  ['mouth', 'm aʊ θ', 2, 'mao (bỏ âm cuối)'],
  ['they', 'ð eɪ', 0, 'day'],
  ['mother', 'm ə ð ɝ', 2, 'mo-đơ'],
  ['ship', 'ʃ ɪ p', 0, 'sip'],
  ['fish', 'f ɪ ʃ', 2, 'fít'],
  ['she', 'ʃ i', 0, 'see'],
  ['cheap', 'ʧ i p', 0, 'sheep'],
  ['job', 'ʤ ɑ b', 0, 'dóp'],
  ['bus', 'b ə s', 2, 'bớt'],
  ['rice', 'ɹ aɪ s', 2, 'rai (bỏ âm cuối)'],
  ['cats', 'k æ t s', 3, 'cat (bỏ s)'],
  ['light', 'l aɪ t', 2, 'lai (bỏ âm cuối)'],
  ['back', 'b æ k', 2, 'bát'],
  ['bed', 'b ɛ d', 2, 'bét'],
  ['leave', 'l i v', 2, 'leaf'],
  ['full', 'f ʊ l', 2, 'phun'],
  ['zoo', 'z u', 0, 'sue'],
  ['school', 's k u l', 0, 'cun (bỏ s đầu)'],
].map(([word, sounds, focus, wrong]) => ({ word, sounds: sounds.split(' '), focus, wrong }))

const vowels = new Set('ɑ æ ə aʊ aɪ ɛ ɝ eɪ ɪ i oʊ ɔɪ ʊ u'.split(' '))
const isBreak = (sound) => sound === '|' || sound === ' ' || /^[[<]/.test(sound)

// Merge the model's frames (one label each) into sounds. A blank between two
// equal labels means the sound was said twice.
export function collapse(frames) {
  const heard = []
  let last = null
  for (const frame of frames) {
    if (frame.sound === last) {
      const sound = heard.at(-1)
      if (!isBreak(last) && frame.score > sound.score) Object.assign(sound, frame)
    } else if (!isBreak(frame.sound)) heard.push({ ...frame })
    last = frame.sound
  }
  return heard
}

function cost(wanted, heard) {
  if (wanted === heard) return 0
  return vowels.has(wanted) === vowels.has(heard) ? 1 : 1.9
}

// Pair wanted sounds with heard ones: [wanted or null, heard or null].
export function align(wanted, heard) {
  const table = Array.from({ length: wanted.length + 1 }, (_, i) =>
    Array.from({ length: heard.length + 1 }, (_, j) => (i ? i : j)),
  )
  for (let i = 1; i <= wanted.length; i++)
    for (let j = 1; j <= heard.length; j++)
      table[i][j] = Math.min(
        table[i - 1][j - 1] + cost(wanted[i - 1], heard[j - 1].sound),
        table[i - 1][j] + 1,
        table[i][j - 1] + 1,
      )
  const pairs = []
  let i = wanted.length
  let j = heard.length
  while (i || j) {
    if (i && j && table[i][j] === table[i - 1][j - 1] + cost(wanted[i - 1], heard[j - 1].sound))
      pairs.unshift([wanted[--i], heard[--j]])
    else if (i && table[i][j] === table[i - 1][j] + 1) pairs.unshift([wanted[--i], null])
    else pairs.unshift([null, heard[--j]])
  }
  return pairs
}

// "silent" is kept apart from a missing sound: an empty recording proves nothing.
export function judge(item, heard) {
  const pairs = align(item.sounds, heard)
  if (!heard.length) return { result: 'silent', pairs, focus: null }
  const focus = pairs.filter(([wanted]) => wanted)[item.focus][1]
  return { result: focus?.sound === item.sounds[item.focus] ? 'match' : 'differs', pairs, focus }
}
