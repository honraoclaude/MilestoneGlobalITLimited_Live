'use client'

import { site } from '@/lib/site'
import { startEnquiry } from '@/lib/enquiry'

/** Goes to the booking calendar once one is configured, otherwise to the contact form. */
export default function ConsultLink({ base = '', className, children, onClick }: {
  base?: string; className?: string; children: React.ReactNode; onClick?: () => void
}) {
  if (site.bookingUrl) return <a href={site.bookingUrl} className={className} onClick={onClick}>{children}</a>
  return (
    <a
      href={`${base}#contact`}
      className={className}
      onClick={() => { startEnquiry({ help: 'Book an AI discovery consultation' }); onClick?.() }}
    >
      {children}
    </a>
  )
}
