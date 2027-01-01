/** A milestone, half rough stone and half finished edge. */
export function Mark({ className = 'h-8 w-auto' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 36" className={className} aria-hidden="true">
      <path d="M14 1.5 9.6 2.9 5.2 6.1 2.4 10.4 1.6 16l.9 6.2L1.4 28l.8 6.5H14Z" fill="#D8A34A" />
      <path d="m14 1.5-4.4 1.4 1.2 7.3-5.6-4.1m5.6 4.1L1.6 16m9.2-5.8L14 20 2.5 22.2M14 20l-4.6 14.5" stroke="#08090D" strokeWidth="1" fill="none" />
      <path d="M15.6 2.3A11.2 11.2 0 0 1 26 13.4v20.3H15.6Z" fill="none" stroke="#45E5FF" strokeWidth="1.6" />
      <path d="M18.6 14h4.6M18.6 19h3M18.6 24h4.6" stroke="#45E5FF" strokeWidth="1.6" />
    </svg>
  )
}

export default function Logo() {
  return (
    <span className="flex items-center gap-3">
      <Mark />
      <span className="font-display text-[0.95rem] font-medium leading-[1.1] text-soft">
        Milestone Global
        <span className="block text-[0.8rem] font-normal text-mute">IT Limited</span>
      </span>
    </span>
  )
}
