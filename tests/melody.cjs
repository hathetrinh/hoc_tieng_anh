// The melody of a voice: pitch that is known in advance, flat and lively readings, noise and silence.
const assert = require('node:assert/strict')
const vm = require('node:vm')
const { readFileSync } = require('node:fs')
const box = vm.createContext({})
vm.runInContext(readFileSync('src/tutor/demo/melody.js', 'utf8') + ';this.melody = melody', box)
const { melody } = box

// A voice-like tone: its pitch follows tone(share) in semitones above base, with pauses and a little noise.
let seed = 7
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
function voice(base, seconds, tone, noise = 0.004) {
  let turn = 0
  const count = Math.round(seconds * 16000)
  return Float32Array.from({ length: count + 16000 }, (_, n) => {
    const hiss = (random() - 0.5) * 2 * noise
    const i = n - 8000
    if (i < 0 || i >= count) return hiss
    turn += (2 * Math.PI * base * 2 ** (tone(i / count) / 12)) / 16000
    const open = (i / count) * 5 % 1 < 0.85 ? 0.3 : 0
    return open * (Math.sin(turn) + 0.7 * Math.sin(2 * turn) + 0.5 * Math.sin(3 * turn)) + hiss
  })
}
const near = (a, b, by, name) => assert.ok(Math.abs(a - b) <= by, name + ': ' + a + ' is not ' + b)
const lively = (x) => 4 * Math.sin(x * 9)
for (const base of [95, 140, 220, 280]) {
  const flat = melody.trace(voice(base, 1.6, () => 0), 16000)
  const high = melody.trace(voice(base, 1.6, lively), 16000)
  near(melody.range(flat), 0, 0.5, 'flat ' + base)
  near(melody.range(high), 7.6, 1, 'lively ' + base)
  near(high.seconds, 1.6, 0.12, 'silence around the voice is left out')
  assert.match(melody.notes(high, flat).join(), /khá đều/)
  assert.deepEqual([...melody.notes(high, high)], [])
}
// A high and a low voice with the same melody look the same. A quiet one does too.
const sample = melody.trace(voice(220, 1.6, lively), 16000)
const low = melody.trace(voice(110, 1.6, lively).map((x) => x * 0.02), 16000)
near(melody.range(low), melody.range(sample), 1, 'other voice')
assert.deepEqual([...melody.notes(sample, low)], [])
near(melody.range(melody.trace(voice(140, 1.6, () => 0, 0.05), 16000)), 0, 1, 'noisy room')
assert.match(melody.notes(sample, melody.trace(voice(110, 3, lively), 16000)).join(), /lâu gấp 1,[89] lần/)
assert.match(melody.notes(sample, melody.trace(voice(110, 0.8, lively), 16000)).join(), /nhanh hơn/)
assert.equal(melody.trace(new Float32Array(16000), 16000), null)
assert.equal(melody.trace(Float32Array.from({ length: 32000 }, () => random() - 0.5), 16000), null)
// The drawing stays inside its box.
const numbers = melody.shapes(sample, 600, 110, melody.reach(sample)).match(/[\d.]+/g).map(Number)
assert.ok(numbers.length > 100 && numbers.every((x, i) => x >= 0 && x <= (i % 2 ? 110 : 600)))
console.log('melody: ok')
