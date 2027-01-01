import { Archivo, Chango, Finger_Paint, IM_Fell_Great_Primer, Inter, Jersey_10, Ultra } from 'next/font/google'

/** One clean sans for everything you read; one display face per era for headlines. */
const body = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-body', display: 'swap' })
const flint = Finger_Paint({ subsets: ['latin'], weight: '400', variable: '--font-flint', display: 'swap' })
const wheel = Chango({ subsets: ['latin'], weight: '400', variable: '--font-wheel', display: 'swap', preload: false })
const mill = IM_Fell_Great_Primer({ subsets: ['latin'], weight: '400', variable: '--font-mill', display: 'swap', preload: false })
const print = Ultra({ subsets: ['latin'], weight: '400', variable: '--font-print', display: 'swap', preload: false })
const chip = Jersey_10({ subsets: ['latin'], weight: '400', variable: '--font-chip', display: 'swap', preload: false })
/** Admin area only. */
export const inter = Inter({ subsets: ['latin'], display: 'swap', preload: false })

export const fontVars = [body, flint, wheel, mill, print, chip].map((f) => f.variable).join(' ')
