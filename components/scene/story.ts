import type { Shape } from './shapes'

/**
 * The story of the stone, told by scroll position.
 *
 * Each keyframe is pinned to a section of the page. `at` runs from 0 (section
 * top meets the top of the screen) to 1 (section bottom meets the bottom), and
 * `off` nudges it by a fraction of the screen height. Between keyframes every
 * value is blended, so the whole scene is a pure function of scroll.
 */
export type State = {
  light: number // overall exposure of the stone
  stone: number // 1 whole, 0 dissolved
  shake: number
  crack: number
  glow: number
  burst: number
  points: number
  warm: number // share of particles that are gold
  net: number
  lattice: number
  slab: number
  split: number // stone on one side, data on the other
  road: number
  quiz: number // how far the assessment drives the stone
  x: number // fractions of half the screen
  y: number
  scale: number
}

export type Keyframe = {
  id: string
  at: number
  off?: number
  shape?: Shape
  poster: string
  set: Partial<State>
  mobile?: Partial<State>
}

const ZERO: State = {
  light: 1, stone: 0, shake: 0, crack: 0, glow: 0, burst: 0, points: 0, warm: 0,
  net: 0, lattice: 0, slab: 0, split: 0, road: 0, quiz: 0, x: 0, y: 0, scale: 1,
}

const service = (id: string, shape: Shape, scale: number): Keyframe[] =>
  [-0.22, 0.22].map((off) => ({
    id, at: 0.5, off, shape, poster: shape,
    set: { points: 1, warm: 0.16, x: 0.48, scale },
    mobile: { x: 0, y: 0.4, points: 0.8 },
  }))

export const KEYFRAMES: Keyframe[] = [
  { id: 'home', at: 0, shape: 'stone', poster: 'stone', set: { stone: 1, x: 0.46, scale: 0.92 }, mobile: { x: 0, y: 0.5, scale: 0.82 } },
  { id: 'home', at: 0.1, shape: 'stone', poster: 'stone', set: { stone: 1, x: 0.44, shake: 0.5, crack: 0.1, scale: 0.94 }, mobile: { x: 0, y: 0.42, scale: 0.86 } },
  { id: 'home', at: 0.26, shape: 'stone', poster: 'cracked', set: { stone: 1, x: 0.3, shake: 1, crack: 0.8, glow: 0.5, scale: 1.08 }, mobile: { x: 0, y: 0.12 } },
  { id: 'home', at: 0.36, shape: 'stone', poster: 'cracked', set: { x: 0.26, stone: 1, shake: 0.5, crack: 1, glow: 1, burst: 0.06, scale: 1.1 }, mobile: { x: 0, y: 0.12 } },
  { id: 'home', at: 0.5, shape: 'shards', poster: 'shards', set: { x: 0.26, stone: 1, crack: 1, glow: 1, burst: 0.62, points: 0.35, warm: 1, scale: 0.95 }, mobile: { x: 0, y: 0.12 } },
  { id: 'home', at: 0.6, shape: 'shards', poster: 'shards', set: { x: 0.26, stone: 0, crack: 1, glow: 1, burst: 0.9, points: 1, warm: 0.8 }, mobile: { x: 0, y: 0.12 } },
  { id: 'home', at: 0.7, shape: 'network', poster: 'network', set: { x: 0.26, points: 1, warm: 0.18, net: 1 }, mobile: { x: 0, y: 0.12 } },
  { id: 'home', at: 0.75, shape: 'network', poster: 'network', set: { x: 0.26, points: 1, warm: 0.14, net: 1 }, mobile: { x: 0, y: 0.12 } },
  { id: 'home', at: 0.84, shape: 'lattice', poster: 'lattice', set: { x: 0.26, points: 1, warm: 0.14, lattice: 1 }, mobile: { x: 0, y: 0.12 } },
  { id: 'home', at: 0.94, shape: 'milestone', poster: 'milestone', set: { x: 0.26, points: 0.85, warm: 0.25, slab: 1 }, mobile: { x: 0, y: 0.14 } },
  { id: 'home', at: 1, shape: 'milestone', poster: 'milestone', set: { x: 0.26, points: 0.85, warm: 0.25, slab: 1 }, mobile: { x: 0, y: 0.14 } },
  { id: 'solutions', at: 0, off: -0.15, shape: 'milestone', poster: 'milestone', set: { points: 0.6, warm: 0.2, slab: 0, x: 0.46 }, mobile: { x: 0, y: 0.3, points: 0.3 } },
  ...service('service-consulting', 'consulting', 0.76),
  ...service('service-automation', 'automation', 0.82),
  ...service('service-agents', 'agents', 0.86),
  ...service('service-experience', 'experience', 0.84),
  ...service('service-insight', 'insight', 0.86),
  { id: 'journey', at: 0, off: -0.45, shape: 'ground', poster: 'journey', set: { points: 0.5, warm: 0.1, road: 1 } },
  { id: 'journey', at: 1, off: 0.3, shape: 'ground', poster: 'journey', set: { points: 0.5, warm: 0.1, road: 1 } },
  { id: 'industries', at: 0, off: -0.25, shape: 'network', poster: 'blank', set: { points: 0.3, warm: 0.15, net: 0.2, x: 0.62, scale: 1.25 }, mobile: { points: 0.12, net: 0, x: 0 } },
  { id: 'industries', at: 1, off: 0.1, shape: 'network', poster: 'blank', set: { points: 0.3, warm: 0.15, net: 0.2, x: 0.62, scale: 1.25 }, mobile: { points: 0.12, net: 0, x: 0 } },
  { id: 'assessment', at: 0, off: -0.3, shape: 'stone', poster: 'quiz', set: { stone: 1, quiz: 1, x: 0.64, scale: 0.68 }, mobile: { x: 0, y: 0.62, light: 0.25, scale: 0.8 } },
  { id: 'assessment', at: 1, off: 0.1, shape: 'stone', poster: 'quiz', set: { stone: 1, quiz: 1, x: 0.64, scale: 0.68 }, mobile: { x: 0, y: 0.62, light: 0.25, scale: 0.8 } },
  { id: 'why', at: 0.3, off: -0.2, shape: 'lattice', poster: 'lattice', set: { points: 1, warm: 0.14, lattice: 1, x: 0.5 }, mobile: { x: 0, points: 0.25, lattice: 0.3 } },
  { id: 'why', at: 1, off: 0.1, shape: 'lattice', poster: 'lattice', set: { points: 1, warm: 0.14, lattice: 1, x: 0.5 }, mobile: { x: 0, points: 0.25, lattice: 0.3 } },
  { id: 'about', at: 0.5, off: -0.2, shape: 'stone', poster: 'split', set: { stone: 1, split: 1, points: 1, warm: 0.12, x: -0.48, crack: 0.3, glow: 0.4 }, mobile: { x: 0, y: 0.48, scale: 0.85 } },
  { id: 'about', at: 0.5, off: 0.3, shape: 'stone', poster: 'split', set: { stone: 1, split: 1, points: 1, warm: 0.12, x: -0.48, crack: 0.3, glow: 0.4 }, mobile: { x: 0, y: 0.48, scale: 0.85 } },
  { id: 'start', at: 0, off: -0.55, shape: 'milestone', poster: 'blank', set: { y: -0.6, scale: 1 } },
  { id: 'start', at: 1, off: -0.05, shape: 'milestone', poster: 'finale', set: { points: 0.9, warm: 0.3, slab: 1, y: 0.34, scale: 0.63 }, mobile: { y: 0.36 } },
  { id: 'start', at: 1, off: 0.15, shape: 'milestone', poster: 'finale', set: { points: 0.9, warm: 0.3, slab: 1, y: 0.38, scale: 0.63 }, mobile: { y: 0.4 } },
  { id: 'contact', at: 0, off: -0.1, shape: 'milestone', poster: 'blank', set: { y: 1.2, scale: 0.82 } },
]

export type Frame = { y: number; shape: number; poster: string; state: State }

/** Where each section sits right now. Call again whenever layout changes. */
export function measure(shapeIndex: (s: Shape) => number): Frame[] {
  const vh = window.innerHeight
  const mobile = window.innerWidth < 1024
  const out: Frame[] = []
  for (const k of KEYFRAMES) {
    const el = document.getElementById(k.id)
    if (!el) continue
    const box = el.getBoundingClientRect()
    const y = box.top + window.scrollY + k.at * (box.height - vh) + (k.off ?? 0) * vh
    out.push({
      // Keep the order even when a short section would fold two keyframes together
      y: Math.max(y, out.length ? out[out.length - 1].y + 1 : 0),
      shape: shapeIndex(k.shape ?? 'stone'),
      poster: k.poster,
      state: { ...ZERO, ...k.set, ...(mobile ? k.mobile : null) },
    })
  }
  return out
}

export type Live = State & { a: number; b: number; mix: number; poster: string }

export function sample(frames: Frame[], y: number, out: Live) {
  let i = 0
  while (i < frames.length - 2 && frames[i + 1].y <= y) i++
  const f = frames[i], g = frames[i + 1]
  const t = Math.min(1, Math.max(0, (y - f.y) / (g.y - f.y)))
  const e = t * t * (3 - 2 * t)
  for (const k in ZERO) {
    const key = k as keyof State
    out[key] = f.state[key] + (g.state[key] - f.state[key]) * e
  }
  out.a = f.shape
  out.b = g.shape
  out.mix = f.shape === g.shape ? 1 : t
  out.poster = t < 0.5 ? f.poster : g.poster
  return out
}

export const newLive = (): Live => ({ ...ZERO, a: 0, b: 0, mix: 1, poster: 'stone' })

/** Small signals from the page to the scene. Mutated directly, read each frame. */
/** Journey progress that lingers at each of its four milestones. */
export function dwell(p: number) {
  const s = p * 3, i = Math.min(2, Math.floor(s)), f = s - i
  return (i + f * f * f * (f * (f * 6 - 15) + 10)) / 3
}

export const signals = { quiz: 0, quizDone: 0, pulse: 0, journey: 0 }
