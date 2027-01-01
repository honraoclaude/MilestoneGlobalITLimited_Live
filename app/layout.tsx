import type { Metadata, Viewport } from 'next'
import './globals.css'
import './site.css'
import CookieBanner from '@/components/CookieBanner'
import { site } from '@/lib/site'
import { cabin, caslon } from './fonts'

const title = 'AI Consultancy for UK Small Businesses | Milestone Global IT'
const description = 'Put your business on the map. Find the old milestone nearest you, carve your own beside it and see the first three ways AI could help.'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  keywords: ['AI consultancy UK', 'AI for small business', 'AI for local businesses', 'business automation UK', 'AI assistants for small business'],
  openGraph: {
    title, description, url: '/', siteName: site.name, locale: 'en_GB', type: 'website',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'The United Kingdom at night, drawn in thousands of lights, one for each old waymarker.' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.jpg'] },
  verification: { google: 'google0ce8d791806dcacc' },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = { themeColor: '#FFFFFF' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${cabin.variable} ${caslon.variable}`}>
      <body className="antialiased">
        {children}
        <CookieBanner />
      </body>
    </html>
  )
}
