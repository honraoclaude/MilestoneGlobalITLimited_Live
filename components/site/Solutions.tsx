'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { services } from '@/lib/content'
import { signals } from '@/components/scene/story'
import { startEnquiry } from '@/lib/enquiry'

function Service({ index }: { index: number }) {
  const s = services[index]
  const [open, setOpen] = useState(0)

  return (
    <article id={s.id} aria-labelledby={`${s.id}-title`} className="flex min-h-[135vh] flex-col justify-end pb-[12vh] pt-[52vh] motion-reduce:min-h-0 lg:min-h-[125vh] lg:justify-center lg:py-[12vh]">
      <div className="panel-scrim relative max-w-[35rem]">
        <p className="font-display text-base tabular-nums text-gold"><span className="sr-only">Service </span>0{index + 1}</p>
        <h3 id={`${s.id}-title`} className="mt-3 text-balance font-display text-[clamp(1.9rem,7vw,2.5rem)] font-medium leading-[1.04] tracking-[-0.025em] lg:text-[clamp(2.4rem,3.6vw,3.5rem)]">{s.title}</h3>
        <p className="mt-4 max-w-[30rem] text-lg leading-relaxed text-soft/80">{s.summary}</p>
        <ul className="mt-8 border-t border-white/15">
          {s.offers.map(([name, detail], i) => {
            const on = open === i
            return (
              <li key={name} className="border-b border-white/15" onPointerEnter={(e) => { if (e.pointerType === 'mouse') signals.pulse = 1 }}>
                <h4>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`${s.id}-${i}`}
                    onClick={() => { setOpen(on ? -1 : i); signals.pulse = 1 }}
                    className={`group flex min-h-[3.25rem] w-full items-center justify-between gap-4 py-3 text-left font-display text-lg transition-colors ${on ? 'text-digital' : 'text-soft hover:text-digital'}`}
                  >
                    {name}
                    <Plus size={18} aria-hidden="true" className={`shrink-0 text-mute transition-transform duration-300 group-hover:text-digital ${on ? 'rotate-45' : ''}`} />
                  </button>
                </h4>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      id={`${s.id}-${i}`}
                      className="overflow-hidden"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                    >
                      <p className="max-w-[30rem] pb-5 leading-relaxed text-soft/75">{detail}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
        <a href="#contact" onClick={() => startEnquiry({ help: s.title })} className="btn-line mt-8">
          Ask about {s.title}
        </a>
      </div>
    </article>
  )
}

export default function Solutions() {
  return (
    <section id="solutions" aria-labelledby="solutions-title" className="relative">
      <div className="wrap">
        <div className="flex min-h-[70vh] items-center pt-[14vh]">
          <h2 id="solutions-title" data-rise className="h-section max-w-[13ch]">Intelligence That Moves Your Business Forward.</h2>
        </div>
        {services.map((s, i) => <Service key={s.id} index={i} />)}
      </div>
    </section>
  )
}
