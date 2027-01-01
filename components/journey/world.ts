/** Live state shared by the page (writes) and the 3D canvas (reads every frame). */
export const world = {
  /** Journey position: 0 flint, 1 wheel … 5 milestone, 6 through the door. */
  p: 0,
  /** Pointer in -1…1 screen space. */
  px: 0,
  py: 0,
  strikes: 0,
  spark: 0,
  spin: 0,
  spinV: 0,
  flour: 0,
  flourWord: 0,
  press: 0,
  circuits: [0, 0, 0, 0],
  tool: 0,
  toolRx: 0,
  toolRy: 0,
  step: 0,
}

export type WorldEvent = 'strike' | 'flour' | 'mode' | 'enquiry'
const bus = typeof window === 'undefined' ? null : new EventTarget()
export const emit = (e: WorldEvent, detail?: unknown) => bus?.dispatchEvent(new CustomEvent(e, { detail }))
export function on<T = unknown>(e: WorldEvent, fn: (detail: T) => void) {
  const h = (ev: Event) => fn((ev as CustomEvent<T>).detail)
  bus?.addEventListener(e, h)
  return () => bus?.removeEventListener(e, h)
}

/** Share of each scene that is held still before the stone starts to change. */
export const HOLD = 0.5
export const FLOUR_WORDS = ['Less grind', 'More tea', 'Home by six']

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
