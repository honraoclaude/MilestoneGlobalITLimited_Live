import Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { adjustSpend, reserveSpend } from '@/lib/db'
import { checkRateLimit } from '@/lib/rate-limit'

/** The model behind all three live demos, with its price in US dollars per million tokens. */
const MODEL = { id: 'claude-opus-5-6', input: 4, output: 20 }

/** Most the live demos may spend in one day, across all visitors. Change it with LIVE_AI_DAILY_USD. */
const DAILY_BUDGET_USD = Number(process.env.LIVE_AI_DAILY_USD) || 5

const HOUR = 3600
const LIMITS = {
  carve: { perHour: 6, perDay: 15, reserveUsd: 0.09 },
  work: { perHour: 12, perDay: 30, reserveUsd: 0.07 },
  call: { perHour: 60, perDay: 120, reserveUsd: 0.04 },
}
export type Demo = keyof typeof LIMITS

/** `code` tells the page what to offer next; `message` is shown to the visitor as it is. */
export class LiveError extends Error {
  constructor(public code: 'resting' | 'busy' | 'input' | 'site' | 'failed', message: string, public status = 400) {
    super(message)
  }
}

/** The address added by our own server's proxy. Earlier entries can be typed in by the visitor. */
const visitor = (req: Request) => req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || req.headers.get('x-real-ip') || 'unknown'

/** Runs before any live request: same-site only, then per-visitor limits. */
export async function readRequest(req: NextRequest, demo: Demo): Promise<Record<string, unknown>> {
  const from = req.headers.get('sec-fetch-site')
  if (from && from !== 'same-origin') throw new LiveError('input', 'This only works from our own website.', 403)
  const raw = await req.text()
  if (raw.length > 20_000) throw new LiveError('input', 'That is too long. Shorten it and try again.', 413)
  let body: unknown
  try { body = JSON.parse(raw) } catch { body = null }
  if (!body || typeof body !== 'object') throw new LiveError('input', 'Something was missing. Please try again.')
  if (!process.env.ANTHROPIC_API_KEY) throw new LiveError('resting', 'The live demo is switched off at the moment.', 503)
  const { perHour, perDay } = LIMITS[demo]
  const who = `live:${demo}:${visitor(req)}`
  if (!checkRateLimit(`${who}:h`, perHour, HOUR).allowed || !checkRateLimit(`${who}:d`, perDay, 24 * HOUR).allowed)
    throw new LiveError('busy', 'You have used your free turns for now. Try again later, or book a consultation and we will show you properly.', 429)
  return body as Record<string, unknown>
}

export const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\u0000/g, '').trim().slice(0, max) : '')

/** Asks for JSON in this shape. The SDK's own Zod helper turns allowed values into mere hints, so the schema goes as it is. */
export const shaped = (schema: z.ZodType): Anthropic.Beta.Messages.BetaJSONOutputFormat => {
  const { $schema: _, ...plain } = z.toJSONSchema(schema)
  return { type: 'json_schema', schema: plain }
}

type Ask = Pick<Anthropic.Beta.Messages.MessageCreateParams, 'system' | 'messages' | 'max_tokens'> & {
  format?: Anthropic.Beta.Messages.BetaJSONOutputFormat
  onText?: (delta: string) => void
  signal?: AbortSignal
}

/** One budgeted request to the model. Returns the finished text. */
export async function ask(demo: Demo, { format, onText, signal, ...params }: Ask): Promise<string> {
  const reserved = LIMITS[demo].reserveUsd
  if (!reserveSpend(reserved, DAILY_BUDGET_USD))
    throw new LiveError('resting', 'The live demo has reached its limit for today. It starts again tomorrow.', 503)
  try {
    const client = new Anthropic({ timeout: 45_000, maxRetries: 1 })
    const stream = client.beta.messages.stream({
      ...params,
      model: MODEL.id,
      output_config: { effort: 'low', ...(format && { format }) },
      // If a safety check declines a request, a second model gets to answer it
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    }, { signal })
    if (onText) stream.on('text', onText)
    const message = await stream.finalMessage()
    adjustSpend((message.usage.input_tokens * MODEL.input + message.usage.output_tokens * MODEL.output) / 1e6 - reserved)
    if (message.stop_reason === 'refusal') throw new LiveError('input', 'The assistant would rather not do that one. Try a different request.', 422)
    if (message.stop_reason !== 'end_turn') throw new Error(`Unusable reply: ${message.stop_reason}`)
    return message.content.map((b) => (b.type === 'text' ? b.text : '')).join('')
  } catch (err) {
    if (err instanceof LiveError) throw err
    // A request that was turned away costs nothing. Anything else keeps its reservation, to be safe.
    if (err instanceof Anthropic.APIError && err.status) adjustSpend(-reserved)
    console.error(`Live demo "${demo}" failed`, err)
    throw new LiveError('failed', 'The live demo did not answer this time. Please try again.', 502)
  }
}

const asLiveError = (err: unknown) => {
  if (err instanceof LiveError) return err
  console.error('Live demo failed', err)
  return new LiveError('failed', 'The live demo did not answer this time. Please try again.', 500)
}

export function fail(err: unknown) {
  const e = asLiveError(err)
  return NextResponse.json({ error: e.message, code: e.code }, { status: e.status })
}

/** Sends progress to the page as it happens, one JSON object per line. */
export function streamLines(run: (send: (line: object) => void, signal: AbortSignal) => Promise<void>) {
  const gone = new AbortController()
  const encoder = new TextEncoder()
  return new Response(new ReadableStream({
    async start(out) {
      const send = (line: object) => { if (!gone.signal.aborted) out.enqueue(encoder.encode(JSON.stringify(line) + '\n')) }
      try {
        await run(send, gone.signal)
      } catch (err) {
        if (!gone.signal.aborted) { const e = asLiveError(err); send({ error: e.message, code: e.code }) }
      }
      if (!gone.signal.aborted) out.close()
    },
    cancel() { gone.abort() },
  }), { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' } })
}
