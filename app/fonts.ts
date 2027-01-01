import { Alegreya_Sans, Atkinson_Hyperlegible_Next, Inter } from 'next/font/google'

/** Headlines: a flared sans with the feel of letters cut by hand. */
const display = Alegreya_Sans({ subsets: ['latin'], weight: ['800', '900'], variable: '--font-display', display: 'swap' })
/** Everything you read: designed for legibility first. */
const body = Atkinson_Hyperlegible_Next({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
/** Admin area only. */
export const inter = Inter({ subsets: ['latin'], display: 'swap', preload: false })

export const fontVars = `${display.variable} ${body.variable}`
