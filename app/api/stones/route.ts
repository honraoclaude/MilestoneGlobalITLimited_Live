import { NextRequest, NextResponse } from 'next/server'
import { getPublicStones, hasStone, insertStone } from '@/lib/db'
import { findArea } from '@/lib/geo/place'
import { checkRateLimit, getIp } from '@/lib/rate-limit'
import { checkBodySize, validateStone } from '@/lib/validate'

export const dynamic = 'force-dynamic'

export function GET() {
  return NextResponse.json(getPublicStones())
}

export async function POST(req: NextRequest) {
  if (!checkRateLimit(`stone:${getIp(req)}`, 5, 600).allowed)
    return NextResponse.json({ error: 'You have sent several stones in a short time. Wait ten minutes, then try again.' }, { status: 429 })
  if (!checkBodySize(req, 5000)) return NextResponse.json({ error: 'That is too long. Shorten it and try again.' }, { status: 413 })

  const body = await req.json().catch(() => null)
  const text = (k: string, max: number) => (typeof body?.[k] === 'string' ? body[k].replace(/\s+/g, ' ').trim().slice(0, max) : '')
  const f = { business: text('business', 40), email: text('email', 200).toLowerCase(), website: text('website', 200), consent: body?.consent === true }
  const errors = validateStone(f)
  const first = Object.values(errors)[0]
  if (first) return NextResponse.json({ error: first, errors }, { status: 400 })
  const area = findArea(text('area', 12))
  if (!area) return NextResponse.json({ error: 'We could not find that postcode.' }, { status: 400 })

  try {
    if (!hasStone(f.business, f.email)) insertStone({ business: f.business, email: f.email, website: f.website || null, area: area.area, town: area.town, x: area.x, y: area.y })
  } catch (err) {
    console.error('Stone could not be saved', err)
    return NextResponse.json({ error: 'Your stone could not be saved. Please try again shortly.' }, { status: 502 })
  }
  return NextResponse.json({ success: true }, { status: 201 })
}
