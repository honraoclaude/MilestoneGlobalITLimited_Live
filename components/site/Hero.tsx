const beats = [
  'Every business starts with a foundation.',
  'Inside it is potential that everyday work keeps locked away.',
  'AI connects what you know with what you do.',
  'We turn that foundation into a milestone.',
]

export default function Hero() {
  return (
    <section id="home" aria-label="Introduction" className="relative h-[460vh] motion-reduce:h-auto lg:h-[560vh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden motion-reduce:relative">
        <div className="wrap relative h-full">
          <div data-hero-copy className="absolute inset-x-5 bottom-[max(2rem,5vh)] sm:inset-x-8 lg:inset-x-12 lg:bottom-auto lg:top-1/2 lg:-translate-y-[46%]">
            <h1 className="max-w-[12ch] text-balance font-display text-[clamp(2.35rem,10.4vw,3.6rem)] font-medium leading-[0.98] tracking-[-0.035em] lg:max-w-[11ch] lg:text-[clamp(3.4rem,min(6.2vw,10.5vh),6.4rem)]">
              Turning Business Challenges Into Digital Milestones.
            </h1>
            <p className="mt-5 max-w-[34rem] text-lg text-soft lg:mt-7 lg:text-xl">Your business has potential. We help unlock it with AI.</p>
            <p className="mt-3 max-w-[32rem] text-[0.95rem] leading-relaxed text-soft/70 lg:text-base">
              From intelligent automation to AI-powered business solutions, Milestone Global helps local businesses work smarter, operate faster and grow confidently.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 lg:mt-9">
              <a href="#contact" className="btn-gold">Transform Your Business</a>
              <a href="#solutions" className="btn-line">Explore Our Solutions</a>
            </div>
          </div>
          <div className="motion-reduce:hidden">
            {beats.map((b) => (
              <p
                key={b}
                data-beat
                className="panel-scrim invisible absolute inset-x-5 bottom-[11vh] font-display text-[clamp(1.9rem,8vw,2.75rem)] font-medium leading-[1.05] tracking-[-0.03em] sm:inset-x-8 lg:inset-x-12 lg:right-auto lg:text-[clamp(2.5rem,4.2vw,4.25rem)]"
              >
                <span className="block max-w-[15ch] text-balance">{b}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
      <p className="wrap hidden pb-24 font-display text-3xl motion-reduce:block">
        Every business starts with a foundation. We turn that foundation into a milestone.
      </p>
    </section>
  )
}
