import type { Metadata, Viewport } from 'next'
import './globals.css'
import './site.css'
import CookieBanner from '@/components/CookieBanner'
import { site } from '@/lib/site'
import { fontVars } from './fonts'

const title = 'AI Consultancy for UK Small Businesses | Milestone Global IT'
const description =
  'AI consulting, business automation and AI assistants for local UK businesses. Plain English, no jargon. Find out which age your business is in, then book a free consultation.'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  keywords: ['AI consultancy UK', 'UK AI consultant', 'AI for small business', 'AI for local businesses', 'business automation UK', 'AI assistants for small business'],
  openGraph: {
    title, description, url: '/', siteName: site.name, locale: 'en_GB', type: 'website',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'A bone-coloured milestone on bright lime, with the words: Now, it’s your turn.' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.jpg'] },
  verification: { google: 'google0ce8d791806dcacc' },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = { themeColor: '#16161A' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={fontVars}>
      <body className="antialiased">
        {children}
        <CookieBanner />
      </body>
    </html>
  )
}
