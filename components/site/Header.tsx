'use client'

import { useEffect, useRef, useState } from 'react'
import { links } from '@/lib/content'

export const Mark = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 30 36" className={className} aria-hidden><path d="M1 35V14.500a14 14 0 0 1 28 0V35Z" fill="#00573A" /><path d="M7 29V14.500l4-4 4 4.500 4-4.500 4 4V29h-4.500V19L15 22.800 11.500 19v10Z" fill="#FFFFFF" /></svg>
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
      <a href={base ? '/' : '#milestone'} className="brand"><Mark className="h-9 w-auto" /><span>Milestone Global IT</span></a>
      <nav aria-label="Main" className="nav-wide"><ul>{links.map(([t, h]) => <li key={h}><a href={base + h}>{t}</a></li>)}</ul></nav>
      <a href={`${base}#contact`} className="btn btn-small"><span className="sm:hidden">Book a call</span><span className="hidden sm:inline">Book a free consultation</span></a>
      <button ref={btn} type="button" className="menu-btn" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden><path d={open ? 'M5 5l14 14M19 5 5 19' : 'M3 7h18M3 12h18M3 17h18'} stroke="currentColor" strokeWidth="2.400" /></svg>
      </button>
      <nav id="menu" aria-label="Menu" className="menu" hidden={!open}><ul>{links.map(([t, h]) => <li key={h}><a href={base + h} onClick={() => setOpen(false)}>{t}</a></li>)}</ul></nav>
    </header>
  )
}
