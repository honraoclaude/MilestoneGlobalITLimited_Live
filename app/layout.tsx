import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import CookieBanner from '@/components/CookieBanner'
import { site } from '@/lib/site'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const space = Space_Grotesk({ subsets: ['latin'], variable: '--font-space', display: 'swap' })

const title = 'AI Consultancy for UK Small Businesses | Milestone Global IT'
const description =
  'AI consulting, business process automation and AI chatbot development for local UK businesses. Find out where AI can help yours with Milestone Global IT Limited.'

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title,
  description,
  keywords: [
    'AI consultancy', 'AI consulting for small businesses', 'AI automation services', 'AI solutions for local businesses',
    'business process automation', 'AI chatbot development', 'AI implementation consultancy',
  ],
  openGraph: {
    title, description, url: '/', siteName: site.name, locale: 'en_GB', type: 'website',
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'A dark stone splitting open with golden light. Milestone Global IT Limited: Converting Stone Into Milestone.' }],
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.jpg'] },
  verification: { google: 'google0ce8d791806dcacc' },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = { themeColor: '#08090D', colorScheme: 'dark' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${inter.variable} ${space.variable}`}>
      <body className="bg-mgil-bg text-slate-200 font-sans antialiased">
        {children}
        <CookieBanner />
      </body>
    </html>
  )
}
