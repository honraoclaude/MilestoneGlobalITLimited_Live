'use client'

import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import Logo from './Logo'
import ConsultLink from './ConsultLink'

const links = [
  ['Home', 'home'],
  ['About', 'about'],
  ['Solutions', 'solutions'],
  ['Industries', 'industries'],
  ['AI Assessment', 'assessment'],
  ['Contact', 'contact'],
] as const

export default function Nav({ base = '' }: { base?: '' | '/' }) {
  const [solid, setSolid] = useState(base !== '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const scroll = () => {
      setSolid(base !== '' || window.scrollY > 40)
      if (base) return
      const middle = window.innerHeight * 0.4
      let now = 'home'
      // Sections are in page order, which differs from menu order
      for (const s of document.querySelectorAll<HTMLElement>('main > section[id]'))
        if (s.getBoundingClientRect().top <= middle) now = s.id
      setActive(now)
    }
    scroll()
    window.addEventListener('scroll', scroll, { passive: true })
    return () => window.removeEventListener('scroll', scroll)
  }, [base])

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open])

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500 ${
        open ? 'border-white/10 bg-obsidian' : solid ? 'border-white/10 bg-obsidian/75 backdrop-blur-md' : 'border-transparent'
      }`}
    >
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <a href={`${base}#home`} aria-label="Milestone Global IT Limited, home" className="rounded-sm"><Logo /></a>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7 text-[0.925rem]">
            {links.map(([label, id]) => (
              <li key={id}>
                <a
                  href={`${base}#${id}`}
                  aria-current={active === id ? 'true' : undefined}
                  className="relative block py-2 text-soft/75 transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300 hover:text-soft hover:after:scale-x-100 aria-[current]:text-soft aria-[current]:after:scale-x-100"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ConsultLink base={base} className="btn-gold hidden !min-h-0 !px-5 !py-2.5 !text-[0.925rem] sm:inline-flex">Book a Consultation</ConsultLink>
          <button
            ref={toggle}
            type="button"
            className="grid h-11 w-11 place-items-center rounded-sm text-soft lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            className="overflow-hidden lg:hidden"
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <ul className="wrap max-h-[calc(100svh-4.5rem)] overflow-y-auto pb-8 pt-2">
              {links.map(([label, id]) => (
                <li key={id}>
                  <a href={`${base}#${id}`} onClick={() => setOpen(false)} className="block border-b border-white/10 py-4 font-display text-2xl">{label}</a>
                </li>
              ))}
              <li className="pt-6">
                <ConsultLink base={base} onClick={() => setOpen(false)} className="btn-gold w-full">Book a Consultation</ConsultLink>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
