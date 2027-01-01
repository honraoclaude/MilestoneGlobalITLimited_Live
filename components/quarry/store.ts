import { useSyncExternalStore } from 'react'
import { jobs, type Carving, type JobId } from '@/lib/carve/trades'

/** What the visitor has done so far. Kept only in this tab, never saved. */
export type Story = {
  phase: 'rock' | 'working' | 'carved'
  carving: Carving | null
  activeIdea: number
  hours: Record<JobId, number>
  handed: Record<JobId, boolean>
  glass: { hide: boolean; history: boolean; approve: boolean }
}

const zero = <T,>(v: T) => Object.fromEntries(jobs.map((j) => [j.id, v])) as Record<JobId, T>

let state: Story = { phase: 'rock', carving: null, activeIdea: -1, hours: zero(0), handed: zero(false), glass: { hide: true, history: false, approve: true } }
const initial = state
const listeners = new Set<() => void>()

export const getStory = () => state
export function setStory(change: Partial<Story>) { state = { ...state, ...change }; listeners.forEach((l) => l()) }
export function subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l) } }
export const useStory = () => useSyncExternalStore(subscribe, getStory, () => initial)

export const totalHours = (s: Story) => jobs.reduce((n, j) => n + s.hours[j.id], 0)
export const handedHours = (s: Story) => jobs.reduce((n, j) => n + (s.handed[j.id] ? s.hours[j.id] : 0), 0)
export const MAX_HOURS = 12
