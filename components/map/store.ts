'use client'

import { useSyncExternalStore } from 'react'
import type { PublicStone } from '@/lib/db'
import type { Place } from '@/lib/geo/place'
import type { TradeId } from '@/lib/trades'

/** What the visitor has told the page so far, which stays in their browser until they send a form, and the approved stones. */
export type Trip = { place: Place | null; name: string; trade: TradeId | ''; stones: PublicStone[] }

const empty: Trip = { place: null, name: '', trade: '', stones: [] }
let trip = empty
const subs = new Set<() => void>()
export const setTrip = (t: Partial<Trip>) => { trip = { ...trip, ...t }; subs.forEach((f) => f()) }
export const useTrip = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => trip, () => empty)
