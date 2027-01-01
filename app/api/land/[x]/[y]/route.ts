/**
 * Heights of the land, one square about 11 km wide, from the open Terrain Tiles on AWS.
 * Passing them through here means the visitor's browser never tells another company where they are looking.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ x: string; y: string }> }) {
  const { x, y } = await params
  // Zoom 11 squares that cover the UK
  if (!/^\d{3,4}$/.test(x) || !/^\d{3}$/.test(y) || +x < 965 || +x > 1040 || +y < 580 || +y > 705) return new Response(null, { status: 404 })
  try {
    const res = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/${x}/${y}.png`, { cache: 'force-cache', signal: AbortSignal.timeout(6000) })
    if (!res.ok) throw new Error(`status ${res.status}`)
    return new Response(await res.arrayBuffer(), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=31536000, immutable' } })
  } catch (err) {
    console.error('Land heights unavailable', err)
    return new Response(null, { status: 502 })
  }
}
