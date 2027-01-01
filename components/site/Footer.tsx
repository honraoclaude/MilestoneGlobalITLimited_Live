import { site } from '@/lib/site'
import { Mark } from './Header'

export default function Footer() {
  return (
    <footer className="foot">
      <div className="wrap grid gap-8 py-12 sm:grid-cols-[1fr_auto]">
        <div>
          <Mark className="h-11 w-auto" />
          <p className="mt-4 text-2xl font-display">{site.tagline}</p>
          <p className="mt-1">{site.name}. AI consulting and services for local UK businesses.</p>
          {site.companyNumber ? <p className="mt-1">Company number {site.companyNumber}</p> : <p className="mt-2"><span className="missing">Placeholder: company number to be added</span></p>}
        </div>
        <ul className="space-y-1">
          <li><a href="/privacy-policy">Privacy policy</a></li><li><a href="/terms">Terms</a></li>
          {site.linkedIn && <li><a href={site.linkedIn}>LinkedIn</a></li>}
          <li className="pt-3">© {new Date().getFullYear()} {site.name}</li>
        </ul>
      </div>
    </footer>
  )
}
