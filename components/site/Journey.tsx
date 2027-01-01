import { journey } from '@/lib/content'

export default function Journey() {
  return (
    <section id="journey" aria-labelledby="journey-title" className="relative">
      <div id="journey-run" className="h-[420vh] motion-reduce:h-auto">
        <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden motion-reduce:static motion-reduce:h-auto">
          <div className="wrap pt-[max(6rem,13vh)]">
            <h2 id="journey-title" data-rise className="h-section max-w-[18ch] !text-[clamp(2rem,min(7.4vw,6.6vh),4rem)]">Every Business Has a Milestone Waiting to Happen.</h2>
          </div>
          <ol data-track className="mt-auto flex w-[400vw] pb-[max(3rem,9vh)] motion-reduce:mt-16 motion-reduce:w-auto motion-reduce:flex-col motion-reduce:gap-14">
            {journey.map(([name, text], i) => (
              <li key={name} className="w-screen shrink-0 motion-reduce:w-auto">
                <div className="wrap">
                  <div className="motion-reduce:w-fit motion-reduce:bg-obsidian/85 motion-reduce:py-3">
                    <p className="font-display text-base tabular-nums text-gold">0{i + 1}</p>
                    <h3 className="mt-2 font-display text-[clamp(2.25rem,9vw,3rem)] font-medium tracking-[-0.03em] lg:text-[clamp(3rem,5vw,5rem)]">{name}</h3>
                    <p className="mt-3 max-w-[24rem] text-lg leading-relaxed text-soft/80">{text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
