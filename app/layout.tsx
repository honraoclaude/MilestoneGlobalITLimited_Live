import type { Metadata, Viewport } from 'next'
import './globals.css'
import './site.css'
import CookieBanner from '@/components/CookieBanner'
import { site } from '@/lib/site'
import { fontVars } from './fonts'

const title = 'AI for Small Businesses, Shown Live | Milestone Global IT'
const description =
  'Try AI on your own business before you talk to us. See three ideas for your business, give an AI assistant a real job and ring an AI receptionist. UK AI consultancy for local businesses.'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  keywords: ['AI consultancy UK', 'AI for small business', 'AI receptionist', 'AI assistant for small business', 'business automation UK'],
  openGraph: {
    title, description, url: '/', siteName: site.name, locale: 'en_GB', type: 'website',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'A small café carved out of honey-coloured stone.' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.jpg'] },
  verification: { google: 'google0ce8d791806dcacc' },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = { themeColor: '#C5D6DD' }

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
