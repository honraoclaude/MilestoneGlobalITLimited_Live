import { NextRequest, NextResponse } from 'next/server'
import { findPlace } from '@/lib/geo/place'

export function GET(req: NextRequest) {
  const place = findPlace(req.nextUrl.searchParams.get('area') ?? '')
  if (!place) return NextResponse.json({ error: 'We could not find that postcode. Check it, or try just the first half, such as CB2.' }, { status: 404 })
  return NextResponse.json(place)
}
