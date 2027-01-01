import { NextRequest, NextResponse } from 'next/server'
import { parseAddress, readSite } from '@/lib/carve/read-site'
import { suggest } from '@/lib/carve/suggest'
import type { Carving } from '@/lib/carve/trades'
import { checkRateLimit, getIp } from '@/lib/rate-limit'
import { checkBodySize } from '@/lib/validate'

/** Most websites the AI will read in a day, for everyone together. This is what limits the bill. */
const DAILY_LIMIT = Number(process.env.CARVE_DAILY_LIMIT ?? 60)

/** One JSON object per line: `site` once the page is read, then `done` or `manual`. */
export type CarveEvent =
  | { type: 'site'; name: string }
  | { type: 'done'; carving: Carving }
  | { type: 'manual'; reason: 'unreadable' | 'unsuitable' | 'busy'; name?: string }

export async function POST(req: NextRequest) {
  if (!checkBodySize(req, 2000)) return NextResponse.json({ error: 'That address is too long.' }, { status: 413 })
  const body = await req.json().catch(() => null)
  const url = typeof body?.address === 'string' ? parseAddress(body.address) : null
  if (!url) return NextResponse.json({ error: 'Enter a website address, such as yourbusiness.co.uk.' }, { status: 400 })
  if (!checkRateLimit(`carve:${getIp(req)}`, 6, 600).allowed)
    return NextResponse.json({ error: 'You have carved several websites in a short time. Wait ten minutes, or tell us your trade instead.' }, { status: 429 })

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (e: CarveEvent) => { try { controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`)) } catch { /* visitor has left */ } }
      let name: string | undefined
      try {
        const site = await readSite(url, req.signal)
        if (site.text.length < 120) send({ type: 'manual', reason: 'unreadable', name: site.name })
        else {
          name = site.name
          send({ type: 'site', name })
          if (!process.env.ANTHROPIC_API_KEY || !checkRateLimit('carve:everyone', DAILY_LIMIT, 86_400).allowed) send({ type: 'manual', reason: 'busy', name })
          else {
            const carving = await suggest(site, req.signal)
            send(carving ? { type: 'done', carving } : { type: 'manual', reason: 'unsuitable' })
          }
        }
      } catch (err) {
        // The address itself is not logged: the site tells visitors we don't keep it.
        console.error('Carve failed', name ? 'while asking the AI' : 'while reading the site', err instanceof Error ? err.name : '')
        send({ type: 'manual', reason: name ? 'busy' : 'unreadable', name })
      }
      try { controller.close() } catch { /* already closed */ }
    },
  })
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } })
}
