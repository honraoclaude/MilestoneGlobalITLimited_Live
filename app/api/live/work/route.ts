import type Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'
import { ask, fail, LiveError, readRequest, streamLines, text } from '@/lib/live/ai'

const SYSTEM = `You are a new office assistant on your first shift at a small UK business. You are an AI, and the owner knows it. The owner hands you one piece of everyday paperwork or correspondence and you do the whole job, ready to use.

- Produce the finished thing itself: the reply, the message, the list, the quote letter. No preamble and no commentary before it.
- Keep it as short as a good human would: usually 60 to 160 words. Plain British English, warm and direct, no clichés.
- Use only facts you were given. Where a detail is missing, leave a clear gap in square brackets, such as [your name]. Never invent prices, dates, policies, refunds or promises.
- Write plain text. Use line breaks, and "- " for list items. No markdown headings, bold or tables.
- If the job is not office work for a business, or would mislead or harm someone, write one friendly sentence saying you would rather be given a different job.

After the finished work, write a line containing only === and then one to three short lines, each naming something the owner should check or decide before it is used. Write each as a plain sentence with no bullet.`

export async function POST(req: NextRequest) {
  let body
  try { body = await readRequest(req, 'work') } catch (err) { return fail(err) }
  const business = text(body.business, 100)
  const job = text(body.job, 2000)
  const previous = text(body.previous, 4000)
  const change = text(body.change, 400)

  return streamLines(async (send, signal) => {
    if (job.length < 15) throw new LiveError('input', 'Give the assistant a little more to go on.')
    const messages: Anthropic.Beta.Messages.BetaMessageParam[] = [{ role: 'user', content: `The business: ${business || 'a small local business'}\n\nThe job:\n${job}` }]
    if (previous && change) messages.push({ role: 'assistant', content: previous }, { role: 'user', content: `Please change it: ${change}\n\nGive me the whole thing again, then the === line and your checks.` })
    await ask('work', { max_tokens: 3000, system: SYSTEM, messages, onText: (delta) => send({ text: delta }), signal })
    send({ done: true })
  })
}
