import { Cabin, Inter, Libre_Caslon_Text } from 'next/font/google'

/** British signwriting: Cabin follows Johnston and Gill, the letters of old Ordnance Survey maps and railway signs. */
export const cabin = Cabin({ subsets: ['latin'], axes: ['wdth'], variable: '--font-site', display: 'swap' })
/** Only for words cut in stone. */
export const caslon = Libre_Caslon_Text({ subsets: ['latin'], weight: ['700'], variable: '--font-stone', display: 'swap' })
/** Admin area only. */
export const inter = Inter({ subsets: ['latin'], display: 'swap', preload: false })
