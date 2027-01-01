export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { getStones } from '@/lib/db'
import { approve, hide, remove } from './actions'

export default function StonesPage() {
  const stones = getStones()
  const waiting = stones.filter((s) => s.status === 'pending').length
  return (
    <main className="px-6 py-10">
      <div className="max-w-5xl mx-auto">
        <Link href="/admin" className="text-sm text-slate-400 hover:text-[#00d4ff]">← Leads dashboard</Link>
        <h1 className="text-white font-black text-xl mt-4">Stones on the public map</h1>
        <p className="text-slate-400 text-sm mt-1">{waiting} waiting for approval. Check each one is a real business, and that the email or website belongs to it, before you approve it.</p>
        {stones.length === 0 ? <p className="glass-card p-8 mt-8 text-slate-400 text-sm">Nobody has asked to join the map yet.</p> : (
          <ul className="mt-8 grid gap-3">
            {stones.map((s) => (
              <li key={s.id} className="glass-card p-5 flex flex-wrap items-center gap-4">
                <div className="grow">
                  <p className="text-white font-semibold">{s.business} <span className="text-slate-400 font-normal text-sm">{[s.town, s.area].filter(Boolean).join(', ')}</span></p>
                  <p className="text-slate-400 text-sm">{s.email}{s.website && `, ${s.website}`}</p>
                  <p className="text-slate-400 text-sm">{s.status === 'approved' ? 'Showing on the map' : 'Waiting for approval'}. Permission given {new Date(`${s.consent_at}Z`).toLocaleDateString('en-GB')}</p>
                </div>
                <form className="flex gap-4 text-sm">
                  {s.status === 'pending'
                    ? <button formAction={approve.bind(null, s.id)} className="btn-primary">Approve</button>
                    : <button formAction={hide.bind(null, s.id)} className="btn-ghost">Hide</button>}
                  <button formAction={remove.bind(null, s.id)} className="text-slate-300 underline">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
