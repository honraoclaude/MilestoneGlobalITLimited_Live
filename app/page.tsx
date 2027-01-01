import Carve from '@/components/rooms/Carve'
import Hire from '@/components/rooms/Hire'
import Ring from '@/components/rooms/Ring'
import Contact from '@/components/site/Contact'
import Footer from '@/components/site/Footer'
import Header from '@/components/site/Header'
import { site } from '@/lib/site'

const services = [
  ['AI consulting', 'You saw three ideas from one web page. We do it properly: sit with you, see how the week runs, and say which ideas are worth the money and which are not.'],
  ['AI assistants', 'The receptionist and the office assistant, trained on your business, your prices and your way of speaking. They know when to fetch a person.'],
  ['Business automation', 'The note left for the owner can go straight into your diary, your invoices or your customer list, so nobody types it twice.'],
  ['Customer experience', 'Quicker replies, out-of-hours answers and follow-ups that actually happen, in a voice that still sounds like you.'],
  ['Data insights', 'Plain answers from the records you already keep: what sells, what is slipping and who has not been back.'],
]
const steps = [
  ['Discover', 'We listen, look at how the work gets done, and find the jobs that eat your week.'],
  ['Plan', 'You get a short plan in plain English: what to do first, what it involves and what to leave alone.'],
  ['Build', 'We set it up with the tools you already use, and test it on real work before customers see it.'],
  ['Grow', 'We check that it is helping, fix what is not, and only then suggest the next step.'],
]
const careful = [
  ['It is always labelled', 'Customers are told they are talking to AI. Ours says so in its first sentence.'],
  ['People make the decisions', 'The assistants here take requests and write drafts. They never confirm, refund or send anything.'],
  ['It sees only what it needs', 'We strip email addresses and phone numbers from your web page before AI reads it, and we do not save what you try here.'],
]

const jsonLd = {
  '@context': 'https://schema.org', '@type': 'ProfessionalService', '@id': `${site.url}/#organization`,
  name: site.name, url: site.url, slogan: site.tagline, areaServed: 'GB', ...(site.email && { email: site.email }),
  description: 'AI consulting, business automation and AI assistants for local UK businesses.',
  makesOffer: services.map(([name, description]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, description } })),
}

export default function Home() {
  return (
    <div className="site">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header />
      <main id="main">
        <Carve />
        <Hire />
        <Ring />
        <section id="services" className="plain" aria-labelledby="services-title">
          <div className="wrap py-20 lg:py-28">
            <h2 id="services-title" className="display display-m max-w-[16ch]">You have just tried what we do</h2>
            <dl className="services">{services.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          </div>
        </section>
        <section className="honey" aria-labelledby="process-title">
          <div className="wrap py-20 lg:py-24">
            <h2 id="process-title" className="display display-m">How we work</h2>
            <ol className="steps">{steps.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ol>
          </div>
        </section>
        <section id="about" className="plain" aria-labelledby="about-title">
          <div className="wrap grid gap-x-16 gap-y-10 py-20 lg:grid-cols-2 lg:py-28">
            <div>
              <h2 id="about-title" className="display display-m">Practical AI, honestly explained</h2>
              <p className="lead">{site.name} helps local businesses use AI for the ordinary jobs that fill a week. If AI is not the right answer, we will tell you.</p>
            </div>
            <dl className="careful">{careful.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl>
          </div>
        </section>
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
