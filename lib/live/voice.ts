/** Speaking, listening and ringing, using only what the browser already has. */
type Recogniser = {
  lang: string; interimResults: boolean; maxAlternatives: number
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null
  start(): void; abort(): void; stop(): void
}
const Recognition = () => {
  const w = window as unknown as Record<string, (new () => Recogniser) | undefined>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}
export const canListen = () => typeof window !== 'undefined' && !!Recognition()

function britishVoice() {
  const voices = speechSynthesis.getVoices()
  const british = voices.filter((v) => /^en[-_]GB/i.test(v.lang))
  return british.find((v) => /natural|premium|enhanced|google/i.test(v.name)) ?? british[0] ?? voices.find((v) => /^en/i.test(v.lang)) ?? null
}

/** Resolves when the sentence has been spoken, or after a reading pause if there is no voice. */
export function speak(words: string, signal: AbortSignal): Promise<void> {
  const readingTime = 600 + words.length * 62
  return new Promise((resolve) => {
    let timer = 0
    const end = () => { clearTimeout(timer); signal.removeEventListener('abort', stop); resolve() }
    const stop = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); end() }
    if (signal.aborted) return resolve()
    signal.addEventListener('abort', stop)
    const voice = 'speechSynthesis' in window ? britishVoice() : null
    if (!voice) { timer = window.setTimeout(end, readingTime); return }
    speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(words)
    u.voice = voice; u.lang = voice.lang; u.rate = 1.03
    u.onend = u.onerror = end
    // Some browsers never report the end, so never wait for ever
    timer = window.setTimeout(end, readingTime * 2 + 3000)
    speechSynthesis.speak(u)
  })
}

export type Heard = { text: string } | { problem: 'blocked' | 'silence' }
export function listen(signal: AbortSignal, onPartial: (t: string) => void): Promise<Heard> {
  return new Promise((resolve) => {
    const r = new (Recognition()!)()
    let text = '', problem: 'blocked' | 'silence' = 'silence'
    r.lang = 'en-GB'; r.interimResults = true; r.maxAlternatives = 1
    r.onresult = (e) => { text = Array.from(e.results).map((x) => x[0].transcript).join(' ').trim(); onPartial(text) }
    r.onerror = (e) => { if (/not-allowed|service|audio-capture/.test(e.error)) problem = 'blocked' }
    r.onend = () => { signal.removeEventListener('abort', stop); resolve(text && !signal.aborted ? { text } : { problem }) }
    const stop = () => r.abort()
    signal.addEventListener('abort', stop)
    try { r.start() } catch { signal.removeEventListener('abort', stop); resolve({ problem: 'blocked' }) }
  })
}

/** The British ringing tone: 400 and 450 hertz, two bursts and a pause. */
export async function ringTone(times: number, signal: AbortSignal) {
  let ctx: AudioContext | null = null
  try {
    ctx = new AudioContext()
    const gain = ctx.createGain()
    gain.gain.value = 0
    gain.connect(ctx.destination)
    for (const hz of [400, 450]) { const o = ctx.createOscillator(); o.frequency.value = hz; o.connect(gain); o.start() }
    for (let i = 0; i < times; i++) for (const at of [0, 0.6]) {
      const t = ctx.currentTime + i * 2.4 + at
      gain.gain.setTargetAtTime(0.045, t, 0.01); gain.gain.setTargetAtTime(0, t + 0.4, 0.01)
    }
  } catch { /* no sound available: the phone still rings on screen */ }
  await pause(times * 2400 - 900, signal)
  ctx?.close().catch(() => {})
}

export const pause = (ms: number, signal: AbortSignal) => new Promise<void>((resolve) => {
  if (signal.aborted) return resolve()
  const t = setTimeout(resolve, ms)
  signal.addEventListener('abort', () => { clearTimeout(t); resolve() }, { once: true })
})
