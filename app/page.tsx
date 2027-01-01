import type { Metadata } from 'next'
import ChatWidget from '@/components/ChatWidget'
import Stage from '@/components/scene/Stage'
import Assessment from '@/components/site/Assessment'
import { About, FinalCall, Why } from '@/components/site/Closing'
import Contact from '@/components/site/Contact'
import Hero from '@/components/site/Hero'
import Industries from '@/components/site/Industries'
import Journey from '@/components/site/Journey'
import Motion from '@/components/site/Motion'
import Nav from '@/components/site/Nav'
import SiteFooter from '@/components/site/SiteFooter'
import Solutions from '@/components/site/Solutions'
import { services } from '@/lib/content'
import { site } from '@/lib/site'

export const metadata: Metadata = { alternates: { canonical: '/' } }

const id = `${site.url}/#organization`
const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ProfessionalService',
      '@id': id,
      name: site.name,
      slogan: site.tagline,
      url: site.url,
      image: `${site.url}/og.jpg`,
      description: 'AI consulting and AI-enabled business solutions for local businesses and SMEs in the UK.',
      areaServed: { '@type': 'Country', name: 'United Kingdom' },
      ...(site.email && { email: site.email }),
      ...(site.phone && { telephone: site.phone }),
      ...(site.address && { address: site.address }),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'AI services',
        itemListElement: services.map((s) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: s.title, description: s.summary, url: `${site.url}/#${s.id}`, provider: { '@id': id } },
        })),
      },
    },
    { '@type': 'WebSite', '@id': `${site.url}/#website`, url: site.url, name: site.name, inLanguage: 'en-GB', publisher: { '@id': id } },
  ],
}

export default function Home() {
  return (
    <div className="site bg-obsidian text-soft">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#solutions" className="skip fixed left-4 top-4 z-[60] -translate-y-24 bg-gold px-5 py-3 font-medium text-obsidian focus:translate-y-0">Skip to our solutions</a>
      <Stage />
      <Nav />
      <main className="relative z-10">
        <Hero />
        <Solutions />
        <Journey />
        <Industries />
        <Assessment />
        <Why />
        <About />
        <FinalCall />
        <Contact />
      </main>
      <div className="relative z-10"><SiteFooter /></div>
      <ChatWidget />
      <Motion />
    </div>
  )
}
