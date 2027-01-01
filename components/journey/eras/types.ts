/** Where the stone sits on screen, in art pixels. */
export type Anchor = { x: number; y: number; r: number }

export type Era = {
  /**
   * Height map, drawn in stone units with the origin in the middle and y down.
   * Red: height (128 is level). Green: group number for parts that light up. Blue: inked area.
   */
  height: (c: CanvasRenderingContext2D) => void
  /** Scenery channels read by `bg`. Each era gives the channels its own meaning. */
  art: (c: CanvasRenderingContext2D, w: number, h: number, a: Anchor) => void
  /** GLSL: vec3 NAME_bg(vec2 uv, vec2 p, sampler2D art) */
  bg: string
  /** GLSL: vec3 NAME_st(vec3 n, vec3 o, vec4 h, float front) */
  st: string
  /** How strongly the height map bends the light. */
  bump: number
}

export const hm = (height: number, group = 0, ink = 0) => `rgb(${height},${Math.round(group * 30)},${ink * 255})`

/** Small repeatable random generator, so the scenery is the same on every visit. */
export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

export const cssFont = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || 'serif'
