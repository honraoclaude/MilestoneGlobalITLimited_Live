'use client'

import { jobs } from '@/lib/carve/trades'
import { handedHours, MAX_HOURS, setStory, totalHours, useStory } from './store'

const hrs = (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'hour' : 'hours'}`

export default function TimeQuarry() {
  const s = useStory()
  const total = totalHours(s), given = handedHours(s)
  return (
    <section id="time" data-shot="time" className="story story-split" aria-labelledby="time-title">
      <div className="slab">
        <h2 id="time-title" className="h-mid">Where does your week go?</h2>
        <p className="mt-2">Set the hours you and your team spend on each job. Every hour drops a stone on the pile. Then hand some to AI and watch them become a milestone.</p>
      </div>
      <div className="slab">
        <p className="jobs-head" aria-hidden><span>Hours a week</span><span>Hand to AI</span></p>
        <ul className="jobs">
          {jobs.map((j) => {
            const n = s.hours[j.id], idea = s.carving?.ideas.findIndex((i) => i.job === j.id) ?? -1
            const set = (v: number) => setStory({ hours: { ...s.hours, [j.id]: Math.max(0, Math.min(MAX_HOURS, v)) }, ...(v <= 0 && { handed: { ...s.handed, [j.id]: false } }) })
            return (
              <li key={j.id}>
                <p className="job-name" id={`job-${j.id}`}>{j.name}{idea >= 0 && <span className="job-idea"><span>Idea </span>{idea + 1}</span>}</p>
                <div className="stepper" role="group" aria-labelledby={`job-${j.id}`}>
                  <button type="button" aria-label="One hour less" aria-disabled={n === 0} onClick={() => set(n - 1)}>−</button>
                  <output aria-live="polite" aria-label={`${hrs(n)} a week`}>{n}</output>
                  <button type="button" aria-label="One hour more" aria-disabled={n === MAX_HOURS} onClick={() => set(n + 1)}>+</button>
                </div>
                <label className={`give ${n ? '' : 'off'}`}><input type="checkbox" checked={s.handed[j.id]} disabled={!n} aria-describedby={`job-${j.id}`} onChange={(e) => setStory({ handed: { ...s.handed, [j.id]: e.target.checked } })} /><span>Hand to AI</span></label>
              </li>
            )
          })}
        </ul>
        <div role="status" className="tally">
          {total === 0 ? <p className="h-small">No stones yet. Press + on the job you like least.</p> : <>
            <p className="h-small">{hrs(total)} a week, or {hrs(total * 52)} a year if every week looks like this one.</p>
            {given > 0 && <p className="mt-1">You have picked out {hrs(given)} a week to start with. AI won’t give back every minute, because someone still checks its work.</p>}
          </>}
        </div>
        <a href="#glass" className="btn mt-5">{given ? 'Now see if it’s safe' : 'Is it safe?'}</a>
      </div>
    </section>
  )
}
