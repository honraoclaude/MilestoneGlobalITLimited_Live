'use client'

import { setStory, useStory, type Story } from './store'

const switches: { id: keyof Story['glass']; label: string; on: string; off: string }[] = [
  { id: 'hide', label: 'Hide names and numbers', on: 'They are swapped out before the message reaches the AI.', off: 'The AI now sees who wrote this and how to reach them. It rarely needs to.' },
  { id: 'history', label: 'Let AI see past orders', on: 'Replies can be more helpful, but more personal information is shared. Only worth it if the job needs it.', off: 'Past orders stay in your own system.' },
  { id: 'approve', label: 'A person approves every reply', on: 'The reply waits for you. Nothing goes out on its own.', off: 'Faster, but a mistake would reach your customer. Best kept for simple questions, such as opening hours.' },
]

export default function GlassStone() {
  const { glass, carving } = useStory()
  const seen = carving?.seen
  return (
    <section id="glass" data-shot="glass" className="story story-split" aria-labelledby="glass-title">
      <div className="slab">
        <h2 id="glass-title" className="h-mid">Would it be safe? Look inside</h2>
        <p className="mt-2">A customer sends you a message. You decide what the AI sees and who has the last word.</p>
        <div className="message"><p>Hi, it’s Priya Shah, 07700 900142. Can I move Thursday’s booking to Friday?</p></div>
      </div>
      <div className="slab">
        <ul className="switches">
          {switches.map((w) => (
            <li key={w.id}>
              <label><input type="checkbox" role="switch" checked={glass[w.id]} onChange={(e) => setStory({ glass: { ...glass, [w.id]: e.target.checked } })} aria-describedby={`sw-${w.id}`} />{w.label}</label>
              <p id={`sw-${w.id}`}>{glass[w.id] ? w.on : w.off}</p>
            </li>
          ))}
        </ul>
        <div className="sees" role="status">
          <h3>What the AI sees</h3>
          <p>Hi, it’s {glass.hide ? <mark>Customer A</mark> : 'Priya Shah'}, {glass.hide ? <mark>number hidden</mark> : '07700 900142'}. Can I move Thursday’s booking to Friday?{glass.history && ' Past orders: 3 bookings since March.'}</p>
        </div>
        <p className="note">An example with a made-up customer. In a real project we agree these choices with you, in writing, before anything is switched on.</p>
        {seen && (
          <details className="sent">
            <summary>See exactly what we sent the AI about {seen.host}</summary>
            <p>{seen.removed === 0 ? 'We found no email addresses or phone numbers to remove.' : `We removed ${seen.removed} email ${seen.removed === 1 ? 'address or phone number' : 'addresses and phone numbers'} first.`} This is the rest:</p>
            <pre tabIndex={0} aria-label="Text sent to the AI">{seen.text}</pre>
          </details>
        )}
        <a href="#contact" className="btn mt-5">Book a free consultation</a>
      </div>
    </section>
  )
}
