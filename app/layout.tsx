import type { Metadata, Viewport } from 'next'
import './globals.css'
import './site.css'
import CookieBanner from '@/components/CookieBanner'
import { site } from '@/lib/site'
import { alegreya } from './fonts'

const title = 'AI Consultancy for UK Small Businesses | Milestone Global IT'
const description = 'See what AI could do for your own business. Enter your website address, get three specific ideas, add up your hours, then book a free consultation.'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  keywords: ['AI consultancy UK', 'AI for small business', 'AI for local businesses', 'business automation UK', 'AI assistants for small business'],
  openGraph: {
    title, description, url: '/', siteName: site.name, locale: 'en_GB', type: 'website',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'A small café carved out of pale stone, standing in a quarry.' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.jpg'] },
  verification: { google: 'google0ce8d791806dcacc' },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = { themeColor: '#F4F6F2' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={alegreya.variable}>
      <body className="antialiased">
        {children}
        <CookieBanner />
      </body>
    </html>
  )
}
