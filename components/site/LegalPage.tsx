import Footer from './Footer'
import Header from './Header'

export default function LegalPage({ title, updated, intro, sections }: {
  title: string; updated: string; intro: string; sections: { title: string; content: string }[]
}) {
  return (
    <div className="site">
      <Header base="/" />
      <main className="wrap pb-24 pt-32">
        <h1 className="display">{title}</h1>
        <p className="mt-6 text-sm">Last updated: {updated}</p>
        <p className="lead mt-4">{intro}</p>
        <div className="mt-12 max-w-[72ch]">
          {sections.map((s) => (
            <section key={s.title} className="py-6">
              <h2 className="h-small">{s.title}</h2>
              <div className="mt-3 whitespace-pre-line leading-relaxed">{s.content}</div>
            </section>
          ))}
        </div>
      </main>
      <Footer base="/" />
    </div>
  )
}
