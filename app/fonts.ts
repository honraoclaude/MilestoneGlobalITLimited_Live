import { Alegreya_Sans, Inter } from 'next/font/google'

/** One family throughout. Its flared strokes look cut with a chisel, and the 3D lettering uses it too. */
export const alegreya = Alegreya_Sans({ subsets: ['latin'], weight: ['400', '500', '700', '800', '900'], variable: '--font-site', display: 'swap' })
/** Admin area only. */
export const inter = Inter({ subsets: ['latin'], display: 'swap', preload: false })
