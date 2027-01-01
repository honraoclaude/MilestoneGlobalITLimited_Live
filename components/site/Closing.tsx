import { reasons } from '@/lib/content'
import { site } from '@/lib/site'
import ConsultLink from './ConsultLink'

export function Why() {
  return (
    <section id="why" aria-labelledby="why-title" className="relative py-[16vh]">
      <div className="wrap">
        <h2 id="why-title" data-rise className="h-section max-w-[15ch]">Technology Is Only Powerful When It Creates Real Business Value.</h2>
        <p className="mt-7 max-w-[34rem] text-lg leading-relaxed text-soft/80">
          AI is worth adopting when it solves a genuine problem. Being fashionable is not a good enough reason to put it in your business.
        </p>
        <dl data-stagger className="mt-16 max-w-[38rem] lg:mt-24">
          {reasons.map(([title, text]) => (
            <div key={title} className="border-t border-white/15 py-8">
              <dt className="font-display text-2xl font-medium tracking-[-0.02em] lg:text-3xl">{title}</dt>
              <dd className="mt-3 max-w-[32rem] text-lg leading-relaxed text-soft/75">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="relative flex min-h-[125vh] items-end pb-[14vh] pt-[52vh] motion-reduce:min-h-0 lg:items-center lg:py-[16vh]">
      <div className="wrap w-full">
        <div className="panel-scrim relative lg:ml-auto lg:w-[52%]">
          <h2 id="about-title" data-rise className="h-section">Built on Vision. Driven by Intelligence.</h2>
          <p className="mt-9 max-w-[36rem] font-display text-xl leading-snug lg:text-2xl">
            {site.name} believes every business has the potential to achieve more.
          </p>
          <div className="mt-6 max-w-[36rem] space-y-5 text-lg leading-relaxed text-soft/80">
            <p>We help local businesses bridge the gap between traditional operations and intelligent technology through practical AI consulting, automation and AI-enabled solutions.</p>
            <p>Our philosophy is simple: understand the challenge, identify the opportunity and turn technology into measurable business value.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function FinalCall() {
  return (
    <section id="start" aria-labelledby="start-title" className="relative flex min-h-[150vh] items-end pb-[9vh] motion-reduce:min-h-screen">
      <div className="wrap w-full text-center">
        <h2 id="start-title" data-rise className="h-section mx-auto max-w-[17ch] !text-[clamp(2.1rem,min(7.6vw,7.2vh),4.5rem)]">Your Next Business Milestone Starts Here.</h2>
        <p className="mx-auto mt-5 max-w-[38rem] text-lg leading-relaxed text-soft/85">
          Your business doesn’t need to become a technology company to benefit from AI. It needs the right technology partner.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href="#contact" className="btn-gold">Let’s Transform Your Business</a>
          <ConsultLink className="btn-line">Book an AI Discovery Consultation</ConsultLink>
        </div>
      </div>
    </section>
  )
}
