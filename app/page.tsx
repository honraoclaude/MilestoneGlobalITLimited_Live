import type { Metadata } from 'next'
import Carve from '@/components/quarry/Carve'
import GlassStone from '@/components/quarry/GlassStone'
import Scene from '@/components/quarry/Scene'
import TimeQuarry from '@/components/quarry/TimeQuarry'
import Contact from '@/components/site/Contact'
import Footer from '@/components/site/Footer'
import Header from '@/components/site/Header'
import { services, steps } from '@/lib/content'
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
      <Scene />
      <main>
        <Carve />
        <TimeQuarry />
        <GlassStone />
        <section id="services" className="solid services" aria-labelledby="services-title">
          <div className="wrap">
            <h2 id="services-title" className="h-big">What we do for local businesses</h2>
            <ul>{services.map((s) => <li key={s.id}><h3>{s.name}</h3><p>{s.line}</p></li>)}</ul>
          </div>
        </section>
        <section id="about" className="solid about" aria-labelledby="about-title">
          <div className="wrap">
            <h2 id="about-title" className="h-big">{site.tagline}</h2>
            <p className="lead">The stones are the jobs that weigh your week down. We start with one of them, not with a gadget looking for a home. If a simple checklist would fix it, we will suggest the checklist.</p>
            <ol>{steps.map((s, i) => <li key={s.name}><span className="numeral" aria-hidden>{['I', 'II', 'III', 'IV'][i]}</span><h3 className="h-small">{s.name}</h3><p>{s.line}</p></li>)}</ol>
          </div>
        </section>
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
