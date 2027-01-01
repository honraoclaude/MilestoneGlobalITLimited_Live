import Footer from './Footer'
import Header from './Header'

export default function LegalPage({ title, updated, intro, sections }: {
  title: string; updated: string; intro: string; sections: { title: string; content: string }[]
}) {
  return (
    <div className="site">
      <Header base="/" />
      <main id="main" className="wrap pb-24 pt-32">
        <h1 className="display display-m">{title}</h1>
        <p className="mt-5">Last updated: {updated}</p>
        <p className="lead">{intro}</p>
        <div className="mt-8 max-w-[72ch]">
          {sections.map((s) => (
            <section key={s.title} className="py-5">
              <h2 className="h-small">{s.title}</h2>
              <div className="mt-2 whitespace-pre-line">{s.content}</div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
