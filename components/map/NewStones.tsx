'use client'

import { useTrip } from './store'

export default function NewStones() {
  const { stones } = useTrip()
  if (!stones.length) return <p className="lead">No new stones yet. Yours could be the first. <a href="#milestone">Set a stone</a></p>
  return (
    <ul className="stones">
      {stones.map((s) => <li key={s.id}><b>{s.business}</b><span>{[s.town, s.area].filter(Boolean).join(', ')}</span></li>)}
    </ul>
  )
}
