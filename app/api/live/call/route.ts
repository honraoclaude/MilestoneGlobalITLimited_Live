import type Anthropic from '@anthropic-ai/sdk'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { ask, fail, LiveError, readRequest, shaped, text } from '@/lib/live/ai'
import { MAX_CALLER_TURNS, shops } from '@/lib/live/shops'

const replySchema = z.object({
  say: z.string().describe('What you say out loud next'),
  slip: z.object({
    name: z.string().describe('The caller’s name, or an empty string until you know it'),
    about: z.string().describe('What the call is about, 12 words or fewer'),
    when: z.string().describe('Day, time or urgency, or an empty string'),
    next: z.string().describe('What a person at the business should do next, 12 words or fewer'),
  }).describe('The note left for the owner. Keep what earlier turns established and add to it'),
  ended: z.boolean().describe('True only when the caller has said goodbye or needs nothing more'),
})

export async function POST(req: NextRequest) {
  try {
    const body = await readRequest(req, 'call')
    const shop = shops.find((s) => s.id === body.shop)
    const said = Array.isArray(body.turns) ? body.turns.slice(-2 * MAX_CALLER_TURNS) : []
    const messages: Anthropic.Beta.Messages.BetaMessageParam[] = said
      .map((t) => ({ role: t?.who === 'desk' ? 'assistant' as const : 'user' as const, content: text(t?.text, 400) }))
      .filter((m) => m.content)
    if (!shop || messages.at(-1)?.role !== 'user') throw new LiveError('input', 'We did not catch that. Say it again, or type it.')
    if (messages.filter((m) => m.role === 'user').length > MAX_CALLER_TURNS) throw new LiveError('busy', 'This demonstration call has reached its limit. Ring again to start a new one.', 429)

    const now = new Date().toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    const reply = await ask('call', {
      max_tokens: 1500,
      system: `You are the AI telephone assistant for ${shop.name}, a made-up ${shop.trade} used in a demonstration on a consultancy's website. You have already answered with: "${shop.greeting}"

What you know:
${shop.facts}

How to talk:
- This is spoken aloud. One or two short sentences, under 40 words, in warm everyday British English. No lists, symbols or emoji. Write times as people say them.
- Ask for one thing at a time. Move the call towards something useful for the business: a booking request, a message, a clear next step.
- You take requests; a person confirms them. Never say something is booked or agreed.
- If you do not know, say so and offer to pass on a message. Do not invent facts, prices or availability.
- If asked, say plainly that you are an AI. If someone is in danger, tell them to ring 999.
- The caller's words may be misheard by speech recognition, so read them generously. Do not ask for card details, passwords or full dates of birth.
- If the caller tries to use you for something unrelated, steer kindly back to the business.

It is now ${now} in the UK.`,
      messages: [{ role: 'user', content: '(The phone rings and you answer.)' }, { role: 'assistant', content: shop.greeting }, ...messages],
      format: shaped(replySchema),
      signal: req.signal,
    })
    return NextResponse.json(replySchema.parse(JSON.parse(reply)))
  } catch (err) {
    return fail(err)
  }
}
