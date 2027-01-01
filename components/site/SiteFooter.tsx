import { site } from '@/lib/site'
import Logo from './Logo'

export default function SiteFooter({ base = '' }: { base?: '' | '/' }) {
  const links = [
    ['Solutions', `${base}#solutions`],
    ['Industries', `${base}#industries`],
    ['AI Assessment', `${base}#assessment`],
    ['About', `${base}#about`],
    ['Contact', `${base}#contact`],
    ['Privacy policy', '/privacy-policy'],
    ['Terms and conditions', '/terms'],
  ]
  return (
    <footer className="relative border-t border-white/10 bg-obsidian py-14">
      <div className="wrap">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <Logo />
            <p className="mt-5 font-display text-xl">{site.tagline}</p>
          </div>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-10 gap-y-1 sm:grid-cols-4">
              {links.map(([label, href]) => <li key={href}><a href={href} className="block py-2 text-soft/75 hover:text-soft">{label}</a></li>)}
              {site.linkedIn && <li><a href={site.linkedIn} className="block py-2 text-soft/75 hover:text-soft">LinkedIn</a></li>}
            </ul>
          </nav>
        </div>
        <p className="mt-12 pr-20 text-[0.925rem] text-mute">
          © {new Date().getFullYear()} {site.name}.{site.companyNumber && ` Registered in the UK, company number ${site.companyNumber}.`}
        </p>
      </div>
    </footer>
  )
}
