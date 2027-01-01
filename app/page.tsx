import type { Metadata } from 'next'
import Journey from '@/components/map/Journey'
import NewStones from '@/components/map/NewStones'
import Contact from '@/components/site/Contact'
import Footer from '@/components/site/Footer'
import Header from '@/components/site/Header'
import Strips from '@/components/site/Strips'
import { services } from '@/lib/content'
import marks from '@/lib/geo/waymarkers.json'
import { site } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const id = `${site.url}/#organization`
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfessionalService', '@id': id, name: site.name, slogan: site.tagline, url: site.url, image: `${site.url}/og.jpg`,
      description: 'AI consulting, business automation and AI assistants for local UK businesses.',
      areaServed: { '@type': 'Country', name: 'United Kingdom' },
      ...(site.email && { email: site.email }),
      ...(site.phone && { telephone: site.phone }),
      ...(site.address && { address: site.address }),
      hasOfferCatalog: {
        '@type': 'OfferCatalog', name: 'AI services for small businesses',
        itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, description: s.line, provider: { '@id': id } } })),
      },
    },
    { '@type': 'WebSite', '@id': `${site.url}/#website`, url: site.url, name: site.name, inLanguage: 'en-GB', publisher: { '@id': id } },
  ],
}

export default function Home() {
  return (
    <div className="site">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#services" className="skip">Skip to services</a>
      <Header />
      <main>
        <Journey total={marks.length} />
        <section id="stones" className="new-stones" aria-labelledby="stones-title">
          <div className="wrap">
            <h2 id="stones-title" className="h-big">New stones on the map</h2>
            <NewStones />
          </div>
        </section>
        <section id="services" className="services" aria-labelledby="services-title">
          <div className="wrap sign">
            <h2 id="services-title" className="h-big">AI for local businesses</h2>
            <ul>{services.map((s) => <li key={s.id}><h3>{s.name}</h3><p>{s.line}</p></li>)}</ul>
          </div>
        </section>
        <section id="work" className="work" aria-labelledby="work-title">
          <div className="wrap">
            <h2 id="work-title" className="h-big">{site.tagline}</h2>
            <p className="lead">The stones are the jobs that weigh your week down. We start with one of them, not with a gadget looking for a home. If a simple checklist would fix it, we will suggest the checklist.</p>
            <Strips />
          </div>
        </section>
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
