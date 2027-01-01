'use client'

import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Plus } from 'lucide-react'
import { industries } from '@/lib/content'

export default function Industries() {
  const [open, setOpen] = useState(0)

  return (
    <section id="industries" aria-labelledby="industries-title" className="relative py-[16vh]">
      <div className="wrap">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="industries-title" data-rise className="h-section max-w-[12ch]">AI That Understands Your Business.</h2>
          <p className="max-w-[26rem] leading-relaxed text-soft/75">
            Choose your sector to see realistic ways AI could help. These are examples of what is possible, not client case studies.
          </p>
        </div>
        <ul className="mt-14 border-t border-white/15 lg:mt-20">
          {industries.map((s, i) => {
            const on = open === i
            return (
              <li key={s.name} className="border-b border-white/15">
                <h3>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`industry-${i}`}
                    onClick={() => setOpen(on ? -1 : i)}
                    className={`group flex w-full items-center justify-between gap-6 py-5 text-left font-display text-[clamp(1.35rem,5.4vw,1.75rem)] leading-tight tracking-[-0.02em] transition-[color,padding] duration-300 hover:text-soft lg:py-6 lg:text-[clamp(1.9rem,2.9vw,2.9rem)] lg:hover:pl-4 ${on ? 'text-soft' : 'text-soft/60'}`}
                  >
                    {s.name}
                    <Plus aria-hidden="true" className={`shrink-0 transition-transform duration-300 ${on ? 'rotate-45 text-gold' : 'text-mute'}`} />
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      id={`industry-${i}`}
                      className="overflow-hidden"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
                    >
                      <div className="grid gap-8 pb-10 pt-2 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:pb-14">
                        <p className="max-w-[30rem] text-lg leading-relaxed text-soft/80">{s.pressure}</p>
                        <div>
                          <h4 className="text-mute">How AI could help</h4>
                          <ul className="mt-3 space-y-2.5 text-lg">
                            {s.help.map((h) => (
                              <li key={h} className="relative pl-6 before:absolute before:left-0 before:top-[0.62em] before:h-1.5 before:w-3 before:bg-digital">{h}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
