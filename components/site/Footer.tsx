import { site } from '@/lib/site'
import { eraInfo } from '@/components/journey/eraInfo'
import { Mark } from './Header'

export default function Footer({ base = '' }: { base?: string }) {
  return (
    <footer className="bg-ink text-bone">
      <div className="wrap grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Mark className="h-12 w-auto" />
          <p className="mt-5 text-2xl font-bold">{site.tagline}</p>
          <p className="mt-2 max-w-[44ch]">{site.name}. AI consulting and services for local UK businesses.</p>
          <p className="mt-2 text-sm">{site.companyNumber ? `Company number ${site.companyNumber}` : <span className="missing missing-dark">Placeholder: company number to be added</span>}</p>
        </div>
        <nav aria-label="Footer" className="lg:col-span-3">
          <ul className="space-y-1">
            {[['Services', '#services'], ['Industries', '#industries'], ['Which Age', '#which-age'], ['About', '#about'], ['Contact', '#contact']].map(([t, h]) => <li key={h}><a className="foot-link" href={base + h}>{t}</a></li>)}
          </ul>
        </nav>
        <nav aria-label="Travel back in time" className="lg:col-span-3">
          <p className="font-semibold">Travel back to</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{eraInfo.map((e) => <li key={e.id}><a className="foot-link" href={`${base}#${e.id}`}>{e.name}</a></li>)}</ul>
          <ul className="mt-5 flex flex-wrap gap-x-5 text-sm"><li><a className="foot-link" href="/privacy-policy">Privacy policy</a></li><li><a className="foot-link" href="/terms">Terms</a></li></ul>
        </nav>
        <p className="text-sm sm:col-span-2 lg:col-span-12">© {new Date().getFullYear()} {site.name}</p>
      </div>
    </footer>
  )
}
