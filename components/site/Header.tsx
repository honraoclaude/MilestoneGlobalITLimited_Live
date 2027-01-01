'use client'

import { useEffect, useRef, useState } from 'react'

const links = [['Services', '#services'], ['Industries', '#industries'], ['Which Age', '#which-age'], ['About', '#about'], ['Contact', '#contact']]

export const Mark = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 30 36" className={className} aria-hidden><path d="M1 35V14.500a14 14 0 0 1 28 0V35Z" fill="#F1E8D8" /><path d="M7 29V14.500l4-4 4 4.500 4-4.500 4 4V29h-4.500V19L15 22.800 11.500 19v10Z" fill="#16161A" /></svg>
)

export default function Header({ base = '' }: { base?: string }) {
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [open])
  return (
    <header className="site-header">
      <a href={base ? '/' : '#flint'} className="flex items-center gap-2.5" aria-label="Milestone Global IT, start of the journey">
        <Mark className="h-8 w-auto" />
        <span className="hidden font-semibold leading-tight sm:block">Milestone<br />Global IT</span>
      </a>
      <nav aria-label="Main" className="ml-auto hidden lg:block">
        <ul className="flex gap-7">
          {links.map(([t, h]) => <li key={h}><a href={base + h} className="nav-link">{t}</a></li>)}
        </ul>
      </nav>
      <div className="ml-auto flex items-center gap-2 sm:gap-4 lg:ml-6">
        <a href={`${base}#today`} className="nav-link whitespace-nowrap">Skip to today</a>
        <a href={`${base}#contact`} className="book-btn">Book a free consultation</a>
        <button ref={btn} type="button" className="menu-btn lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d={open ? 'M5 5l14 14M19 5 5 19' : 'M3 7h18M3 13h18M3 19h12'} stroke="currentColor" strokeWidth="2.500" /></svg>
        </button>
      </div>
      <nav id="menu" aria-label="Menu" className="menu lg:hidden" hidden={!open}>
        <ul>{links.map(([t, h]) => <li key={h}><a href={base + h} onClick={() => setOpen(false)}>{t}</a></li>)}</ul>
      </nav>
    </header>
  )
}
