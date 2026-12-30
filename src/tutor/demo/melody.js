// The rise and fall of the voice in a recording, and how it differs from the sample.
// Everything is worked out on this machine. Nothing here is right or wrong: one sentence can be
// said with several melodies, so the notes only name differences that are large.
const melody = (() => {
  const step = 0.01 // Seconds from one frame to the next.
  const size = 640 // 40 ms at 16 kHz: two waves of the lowest voice.
  const quantile = (list, share) => [...list].sort((a, b) => a - b)[Math.round((list.length - 1) * share)]
  const middle = (list) => quantile(list, 0.5)
  const mean = (list) => list.reduce((sum, x) => sum + x, 0) / list.length

  // Possible pitches of one frame as [Hz, how badly the wave repeats itself], from the YIN method.
  function pitchesAt(samples, from, rate) {
    const least = Math.floor(rate / 400)
    const most = Math.ceil(rate / 70)
    if (from + size + most >= samples.length) return []
    const apart = new Float32Array(most + 1)
    let sum = 0
    for (let shift = 1; shift <= most; shift++) {
      let total = 0
      for (let i = from; i < from + size; i += 2) total += (samples[i] - samples[i + shift]) ** 2
      sum += total
      apart[shift] = sum ? (total * shift) / sum : 1
    }
    const found = []
    for (let shift = least; shift < most; shift++) {
      const [a, b, c] = [apart[shift - 1], apart[shift], apart[shift + 1]]
      if (b > 0.6 || b > a || b >= c) continue
      const bend = a - 2 * b + c
      found.push([rate / (shift + (bend ? (a - c) / (2 * bend) : 0)), b])
    }
    return found.sort((x, y) => x[1] - y[1]).slice(0, 5)
  }
  // One pitch or none for every frame. A voice moves smoothly, so the whole line is chosen at once:
  // a clear wave costs little, a jump costs more the wider it is, and no voice has a fixed price.
  function follow(frames) {
    const none = 0.45
    let rows = [{ hertz: null, last: null, cost: 0, before: null }]
    for (const found of frames) {
      const next = [[null, none], ...found].map(([hertz, unclear]) => {
        let best = null
        for (const row of rows) {
          // The jump is measured from the last voiced frame, and matters less after a pause.
          const jump = hertz && row.last ? Math.abs(12 * Math.log2(hertz / row.last)) : 0
          const change = Boolean(hertz) !== Boolean(row.hertz) ? 0.1 : 0
          const cost = row.cost + unclear + change + (row.hertz ? 0.12 : 0.03) * jump
          if (!best || cost < best.cost) best = { hertz, last: hertz ?? row.last, cost, before: row }
        }
        // Lower pitches fit a wave as well as the true one does.
        if (hertz) best.cost += 0.02 * Math.log2(400 / hertz)
        return best
      })
      rows = next
    }
    const line = []
    for (let row = rows.reduce((a, b) => (b.cost < a.cost ? b : a)); row.before; row = row.before) line.unshift(row.hertz)
    return line
  }

  // { pitch: semitones around this voice's own middle or null, level: 0 to 1, seconds }, from the
  // first to the last sound. null when there is too little voice to draw.
  function trace(samples, rate) {
    const hop = Math.round(rate * step)
    const loud = []
    for (let i = 0; i + size <= samples.length; i += hop) {
      let sum = 0
      for (let j = i; j < i + size; j++) sum += samples[j] ** 2
      loud.push(Math.sqrt(sum / size))
    }
    const top = loud.reduce((a, b) => Math.max(a, b), 0)
    if (!top) return null
    const heard = loud.map((x) => x > top * 0.06)
    const first = heard.indexOf(true)
    const last = heard.lastIndexOf(true)
    const frames = []
    for (let i = first; i <= last; i++) frames.push(heard[i] ? pitchesAt(samples, i * hop, rate) : [])
    const hertz = follow(frames)
    const voiced = hertz.filter(Boolean)
    if (voiced.length < 20) return null
    const base = middle(voiced)
    let pitch = hertz.map((x) => (x ? 12 * Math.log2(x / base) : null))
    pitch = pitch.map((x, i) => {
      if (x === null) return null
      const near = pitch.slice(Math.max(0, i - 2), i + 3).filter((y) => y !== null)
      return near.length < 3 ? null : middle(near)
    })
    if (pitch.filter((x) => x !== null).length < 20) return null
    return { pitch, level: loud.slice(first, last + 1).map((x) => x / top), seconds: (last - first + 1) * step }
  }

  const tones = (line) => line.pitch.filter((x) => x !== null)
  // Semitones between the high and the low parts.
  const range = (line) => quantile(tones(line), 0.9) - quantile(tones(line), 0.1)
  // The differences worth naming, in Vietnamese. The limits come from 90 sentences in four voices:
  // natural readings of one sentence reach 0.41 to 2.4 times each other's range and 0.69 to 1.46 times
  // the length. How a sentence ends is not judged, because good readings often disagree about it.
  function notes(sample, own) {
    const found = []
    const share = range(own) / range(sample)
    if (share < 0.45 && range(own) < 4) found.push('Giọng bạn khá đều, chỉ lên xuống bằng khoảng ' + Math.max(10, Math.round(share * 10) * 10) + '% mẫu. Thử nhấn cao và rõ hơn ở từ mang ý chính.')
    const pace = own.seconds / sample.seconds
    if (pace > 1.6) found.push('Bạn đọc lâu gấp ' + pace.toFixed(1).replace('.', ',') + ' lần mẫu. Thử đọc liền các từ ngắn.')
    if (pace < 0.6) found.push('Bạn đọc nhanh hơn mẫu nhiều. Thử chậm lại cho rõ từng từ.')
    return found
  }
  // One shape for each stretch of voice: as high as the pitch, as thick as the voice is loud.
  // The line fills the width, so two readings of different lengths can be compared.
  function shapes(line, width, height, reach) {
    const paths = []
    let run = []
    const x = (i) => ((i / (line.pitch.length - 1)) * width).toFixed(1)
    const y = (tone, by) => Math.min(height, Math.max(0, height / 2 - (tone / reach) * (height / 2 - 10) + by)).toFixed(1)
    const close = () => {
      if (run.length > 3) {
        const thick = (i) => 1.5 + line.level[i] * 5
        const over = run.map((i) => x(i) + ' ' + y(line.pitch[i], -thick(i)))
        const under = run.map((i) => x(i) + ' ' + y(line.pitch[i], thick(i))).reverse()
        paths.push('M' + [...over, ...under].join('L') + 'Z')
      }
      run = []
    }
    line.pitch.forEach((tone, i) => (tone === null ? close() : run.push(i)))
    close()
    return paths.join('')
  }
  const reach = (...lines) => Math.max(5, ...lines.flatMap(tones).map(Math.abs))
  return { trace, range, notes, shapes, reach }
})()
