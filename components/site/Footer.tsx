import { links } from '@/lib/content'
import { site } from '@/lib/site'
import { Mark } from './Header'

export default function Footer({ base = '' }: { base?: string }) {
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div>
          <Mark className="h-14 w-auto" />
          <p className="h-small mt-4">{site.tagline}</p>
          <p className="mt-1">{site.name}. AI consulting and services for local UK businesses.</p>
          <p className="mt-1">{site.companyNumber ? `Company number ${site.companyNumber}` : <span className="missing">Placeholder: company number to be added</span>}</p>
        </div>
        <nav aria-label="Footer"><ul>{[...links.map(([t, h]) => [t, base + h]), ['Contact', `${base}#contact`], ['Privacy policy', '/privacy-policy'], ['Terms', '/terms']].map(([t, h]) => <li key={h}><a href={h}>{t}</a></li>)}</ul></nav>
      </div>
      <p className="wrap pb-10">© {new Date().getFullYear()} {site.name}</p>
    </footer>
  )
}
