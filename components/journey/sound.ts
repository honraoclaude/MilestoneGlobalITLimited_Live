/** Small synthesised soundscapes, one per era. Nothing plays until the visitor switches sound on. */
let ctx: AudioContext | null = null
let out: GainNode | null = null
let noiseBuf: AudioBuffer | null = null
let stopEra: (() => void) | null = null
let current = -1
let timer: ReturnType<typeof setInterval> | undefined

function noise(type: BiquadFilterType, freq: number, gain: number, q = 1) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain()
  s.buffer = noiseBuf
  s.loop = true
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  g.gain.value = gain
  s.connect(f).connect(g).connect(out!)
  s.start()
  return { s, f, g }
}

function blip(freq: number, len: number, gain: number, type: OscillatorType = 'sine', at = 0) {
  const t = ctx!.currentTime + at, o = ctx!.createOscillator(), g = ctx!.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(out!)
  o.start(t)
  o.stop(t + len + 0.05)
}

function click(freq: number, len: number, gain: number) {
  const n = noise('bandpass', freq, gain, 2), t = ctx!.currentTime
  n.g.gain.setValueAtTime(gain, t)
  n.g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  n.s.stop(t + len + 0.02)
}

const scapes: (() => { nodes: AudioScheduledSourceNode[]; every: number; tick: (n: number) => void })[] = [
  // firelight
  () => ({ nodes: [noise('lowpass', 320, 0.16).s], every: 130, tick: () => Math.random() < 0.55 && click(1800 + Math.random() * 3000, 0.03 + Math.random() * 0.05, 0.1 + Math.random() * 0.22) }),
  // a wheel on a stony track
  () => ({ nodes: [noise('lowpass', 150, 0.5).s], every: 420, tick: (n) => blip(n % 3 ? 74 : 62, 0.14, 0.22, 'triangle') }),
  // water and a creaking sail
  () => ({ nodes: [noise('bandpass', 900, 0.12, 0.5).s, noise('lowpass', 420, 0.16).s], every: 1700, tick: (n) => { blip(n % 2 ? 190 : 170, 0.5, 0.025, 'sawtooth'); blip(82, 0.3, 0.16, 'sine', 0.25) } }),
  // the press: thump, hiss, repeat
  () => ({ nodes: [], every: 480, tick: (n) => (n % 2 ? click(3200, 0.14, 0.12) : (blip(66, 0.2, 0.5), click(500, 0.07, 0.3))) }),
  // a home computer, thinking hard
  () => ({ nodes: [], every: 170, tick: (n) => { const tune = [262, 330, 392, 523, 392, 330, 294, 349]; if (n % 2 === 0) blip(tune[(n / 2) % 8], 0.1, 0.045, 'square') } }),
  // open air
  () => ({ nodes: [], every: 2600, tick: (n) => [[262, 392, 494], [220, 330, 523], [175, 349, 440], [196, 392, 587]][n % 4].forEach((f, i) => blip(f, 3.2, 0.09, 'sine', i * 0.12)) }),
]

export function playEra(i: number) {
  if (!ctx || i === current) return
  stopEra?.()
  clearInterval(timer)
  current = i
  if (i < 0) { stopEra = null; return }
  const { nodes, every, tick } = scapes[i]()
  let n = 0
  timer = setInterval(() => ctx?.state === 'running' && tick(n++), every)
  stopEra = () => nodes.forEach((s) => s.stop())
}

export function startSound(era: number) {
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.5
    out.connect(ctx.destination)
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  ctx.resume()
  playEra(era)
}

export function stopSound() {
  playEra(-1)
  current = -1
  ctx?.suspend()
}
