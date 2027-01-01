import { ages } from '@/lib/quiz'
import { site } from '@/lib/site'
import { eraInfo } from '@/components/journey/eraInfo'

const K = '#16161A', B = '#F1E8D8', O = '#C9822B', L = '#C6FF3D'
/** ground, shape, lettering */
const looks = [[K, O, B], [O, B, K], [K, B, B], [B, O, K], ['#d8c9a8', K, K], [L, K, K]]

/** Draws the 1080 by 1350 picture people can save and share. */
export async function drawResult(i: number): Promise<Blob> {
  const age = ages[i], [ground, shape, ink] = looks[i]
  const css = getComputedStyle(document.documentElement)
  const body = css.getPropertyValue('--font-body').trim() || 'sans-serif'
  const head = age.era === 'milestone' ? body : css.getPropertyValue(`--font-${age.era}`).trim()
  const weight = age.era === 'milestone' ? '800 ' : ''
  await Promise.all([document.fonts.load(`${weight}100px ${head}`), document.fonts.load(`600 40px ${body}`)]).catch(() => null)
  const el = document.createElement('canvas')
  el.width = 1080
  el.height = 1350
  const c = el.getContext('2d')!
  c.fillStyle = ground
  c.fillRect(0, 0, 1080, 1350)
  c.save()
  c.translate(540, 455)
  c.rotate(-0.07)
  c.scale(25, 25)
  c.translate(-12, -12)
  c.fillStyle = shape
  c.fill(new Path2D(eraInfo[i].icon), 'evenodd')
  c.restore()
  c.textAlign = 'center'
  c.fillStyle = ink
  c.font = `600 40px ${body}`
  c.fillText('Our business is in the', 540, 880)
  let size = 150
  do { c.font = `${weight}${(size -= 4)}px ${head}` } while (c.measureText(age.title).width > 960)
  c.fillText(age.title, 540, 1010)
  c.font = `500 36px ${body}`
  const rows = ['']
  for (const w of age.line.split(' ')) {
    const t = `${rows[rows.length - 1]} ${w}`.trim()
    if (c.measureText(t).width > 860) rows.push(w)
    else rows[rows.length - 1] = t
  }
  rows.forEach((r, k) => c.fillText(r, 540, 1085 + k * 48))
  c.font = `600 32px ${body}`
  c.fillText(`Which age is yours? ${new URL(site.url).host}`, 540, 1262)
  c.font = `500 24px ${body}`
  c.fillText('A light-hearted guide, not a professional assessment.', 540, 1304)
  return new Promise((ok, no) => el.toBlob((b) => (b ? ok(b) : no(new Error('no image'))), 'image/png'))
}
