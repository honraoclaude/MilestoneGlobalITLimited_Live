const links = [['Carve your business', '#carve'], ['Hire an assistant', '#hire'], ['Ring a shop', '#ring'], ['What we do', '#services'], ['About', '#about']]

export function Mark({ className }: { className?: string }) {
  return <svg viewBox="0 0 30 34" className={className} aria-hidden="true"><path d="M1 33V15a14 14 0 0 1 28 0v18Z" fill="#E3CB95" /><path d="M7 28V15l8 8 8-8v13" fill="none" stroke="#1D2B33" strokeWidth="3.6" /></svg>
}

export default function Header({ base = '' }: { base?: string }) {
  return (
    <header className="bar">
      <a href="#main" className="skip">Skip to content</a>
      <div className="wrap flex items-center gap-6">
        <a href={base || '/'} className="brand"><Mark className="h-8 w-auto" /><span>Milestone<br />Global IT</span></a>
        <nav aria-label="Main" className="ml-auto hidden lg:block"><ul className="flex gap-6">{links.map(([t, h]) => <li key={h}><a href={base + h}>{t}</a></li>)}</ul></nav>
        <details className="menu ml-auto lg:hidden">
          <summary>Menu</summary>
          <nav aria-label="Main"><ul>{links.map(([t, h]) => <li key={h}><a href={base + h}>{t}</a></li>)}</ul></nav>
        </details>
        <a href={`${base}#contact`} className="btn btn-small"><span className="hidden sm:inline">Book a free consultation</span><span className="sm:hidden">Book a chat</span></a>
      </div>
    </header>
  )
}
