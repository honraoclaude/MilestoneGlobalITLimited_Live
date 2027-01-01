import Nav from './Nav'
import SiteFooter from './SiteFooter'

export default function LegalPage({ title, updated, intro, sections }: {
  title: string; updated: string; intro: string; sections: { title: string; content: string }[]
}) {
  return (
    <div className="min-h-screen bg-obsidian font-sans text-soft">
      <Nav base="/" />
      <main id="main" className="wrap page-enter pb-24 pt-36">
        <h1 className="h-section">{title}</h1>
        <p className="mt-6 text-mute">Last updated: {updated}</p>
        <p className="mt-4 max-w-[42rem] text-lg leading-relaxed text-soft/80">{intro}</p>
        <div className="mt-14 max-w-[46rem]">
          {sections.map((s) => (
            <section key={s.title} className="border-t border-white/15 py-8">
              <h2 className="font-display text-xl font-medium">{s.title}</h2>
              <div className="mt-4 whitespace-pre-line leading-relaxed text-soft/75">{s.content}</div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter base="/" />
    </div>
  )
}
