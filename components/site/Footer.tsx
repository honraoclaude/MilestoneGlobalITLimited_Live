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
      <div className="wrap credits">
        <p>Waymarkers, obtained 1 January 2027 under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence v3.0</a>: © Historic England 2027, whose latest data is at HistoricEngland.org.uk. © Historic Environment Scotland. Designated Historic Asset GIS Data, The Welsh Historic Environment Service (Cadw). Department for Communities, Northern Ireland. Contains Ordnance Survey data © Crown copyright and database right 2027.</p>
        <p>Postcode areas: Office for National Statistics, Open Government Licence v3.0. Contains OS data © Crown copyright and database right 2026 and Royal Mail data © Royal Mail copyright and database right 2026.</p>
        <p>Land heights: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> by Mapzen, from the US Geological Survey, the Copernicus EU-DEM and © Environment Agency data. Coast: Natural Earth.</p>
      </div>
      <p className="wrap pb-10">© {new Date().getFullYear()} {site.name}</p>
    </footer>
  )
}
