import type { Era } from './types'

/** Each era's art and shaders download on their own, just before they are needed. */
export const loadEra: (() => Promise<Era>)[] = [
  () => import('./flint').then((m) => m.era),
  () => import('./wheel').then((m) => m.era),
  () => import('./mill').then((m) => m.era),
  () => import('./print').then((m) => m.era),
  () => import('./chip').then((m) => m.era),
  () => import('./milestone').then((m) => m.era),
]
export const eraKeys = ['flint', 'wheel', 'mill', 'print', 'chip', 'milestone'] as const
