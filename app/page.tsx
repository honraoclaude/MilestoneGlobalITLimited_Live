import type { Metadata } from 'next'
import Journey from '@/components/journey/Journey'
import Stage from '@/components/journey/Stage'
import Timeline from '@/components/journey/Timeline'
import Contact from '@/components/site/Contact'
import Footer from '@/components/site/Footer'
import Header from '@/components/site/Header'
import Industries from '@/components/site/Industries'
import Process from '@/components/site/Process'
import Quiz from '@/components/site/Quiz'
import Toolbox from '@/components/site/Toolbox'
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
      description: 'AI consulting, business automation and AI assistants for local UK businesses.',
      areaServed: { '@type': 'Country', name: 'United Kingdom' },
      ...(site.email && { email: site.email }),
      ...(site.phone && { telephone: site.phone }),
      ...(site.address && { address: site.address }),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'AI services for small businesses',
        itemListElement: services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.name, description: s.line, url: `${site.url}/#service-${s.id}`, provider: { '@id': id } } })),
      },
    },
    { '@type': 'WebSite', '@id': `${site.url}/#website`, url: site.url, name: site.name, inLanguage: 'en-GB', publisher: { '@id': id } },
  ],
}

export default function Home() {
  return (
    <div className="site">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <a href="#today" className="skip">Skip to today</a>
      <Header />
      <Stage />
      <main>
        <h1 className="sr-only">Milestone Global IT: AI consultancy and business automation for local UK businesses</h1>
        <Journey />
        <div className="relative z-10">
          <section id="today" className="bg-bone text-ink" aria-labelledby="today-title">
            <div className="wrap grid items-end gap-x-10 gap-y-8 py-24 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-12 lg:content-center">
              <div className="lg:col-span-9">
                <p className="text-lg font-semibold">{site.tagline}</p>
                <h2 id="today-title" className="display display-xl mt-4">Welcome to today. Mind the step.</h2>
              </div>
              <div className="lg:col-span-6">
                <p className="lead">We are Milestone Global IT, an AI consultancy for local UK businesses. We put AI to work on the dull bits, the enquiries, the bookings and the paperwork, so you can get on with the bit you are good at.</p>
                <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <a href="#contact" className="btn btn-lime">Book a free consultation</a>
                  <a href="#which-age" className="inline-link">Find out which age you are in</a>
                </div>
              </div>
            </div>
          </section>
          <Quiz />
          <Toolbox />
          <Industries />
          <Process />
          <section id="about" className="about" aria-labelledby="about-title">
            <div className="wrap grid gap-x-10 gap-y-8 py-20 lg:grid-cols-12 lg:py-32">
              <h2 id="about-title" className="display lg:col-span-8">Practical, honest AI. That’s the pitch.</h2>
              <div className="space-y-5 text-lg lg:col-span-6">
                <p className="lead">AI is a tool, like the wheel, only with more meetings about it. We skip most of the meetings.</p>
                <p>We start with a real problem in your business, not with a gadget looking for a home. If a simple checklist would fix it, we will suggest the checklist.</p>
              </div>
              <ul className="ticks text-lg lg:col-span-6">
                <li>We explain everything in plain English, including the limits.</li>
                <li>A person stays in charge of decisions that matter.</li>
                <li>Your customers’ information is treated with care, and we tell you where it goes.</li>
                <li>We will not promise results nobody could promise.</li>
              </ul>
            </div>
          </section>
          <Contact />
          <Footer />
        </div>
      </main>
      <Timeline />
    </div>
  )
}
