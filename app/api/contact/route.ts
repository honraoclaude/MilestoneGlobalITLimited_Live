import { Resend } from 'resend'
import { NextRequest, NextResponse } from 'next/server'
import { insertLead } from '@/lib/db'
import { checkRateLimit, getIp } from '@/lib/rate-limit'
import { checkBodySize, validateEnquiry, type EnquiryFields } from '@/lib/validate'

const TO_EMAIL = process.env.CONTACT_TO_EMAIL ?? 'honraoclaude@gmail.com'
const FROM_EMAIL = process.env.CONTACT_FROM_EMAIL ?? 'MGIL Website <onboarding@resend.dev>'

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

export async function POST(req: NextRequest) {
  if (!checkRateLimit(getIp(req), 10, 60).allowed)
    return NextResponse.json({ error: 'You have sent several messages in a short time. Wait a minute, then try again.' }, { status: 429 })
  if (!checkBodySize(req))
    return NextResponse.json({ error: 'Your message is too long. Shorten it and try again.' }, { status: 413 })

  const body = await req.json().catch(() => null)
  const text = (k: keyof EnquiryFields, max: number) => (typeof body?.[k] === 'string' ? body[k].trim().slice(0, max) : '')
  const f: EnquiryFields = {
    name: text('name', 120), company: text('company', 160), email: text('email', 200).toLowerCase(), phone: text('phone', 40),
    industry: text('industry', 120), help: text('help', 120), message: text('message', 5000),
  }
  const errors = validateEnquiry(f)
  const first = Object.values(errors)[0]
  if (first) return NextResponse.json({ error: first, errors }, { status: 400 })

  let saved = false
  try {
    insertLead({ name: f.name, email: f.email, phone: f.phone || null, company: f.company, service: f.help, message: `Industry: ${f.industry}\n\n${f.message}` })
    saved = true
  } catch (err) {
    console.error('Enquiry could not be saved', err)
  }

  let emailed = false
  if (process.env.RESEND_API_KEY) {
    const rows = [
      ['Name', f.name], ['Business', f.company], ['Email', f.email], ['Phone', f.phone],
      ['Industry', f.industry], ['Help with', f.help], ['Message', f.message],
    ].filter(([, v]) => v)
    try {
      // Resend reports delivery problems in the result instead of throwing
      const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
        from: FROM_EMAIL,
        to: TO_EMAIL,
        replyTo: f.email,
        subject: `New enquiry: ${f.name.replace(/\s+/g, ' ')}, ${f.help}`,
        html: `<h2 style="font-family:sans-serif">New website enquiry</h2><table style="font-family:sans-serif;font-size:14px">${rows
          .map(([k, v]) => `<tr><td style="padding:8px 12px;font-weight:600;vertical-align:top">${k}</td><td style="padding:8px 12px;white-space:pre-wrap">${escape(v)}</td></tr>`)
          .join('')}</table>`,
      })
      if (error) console.error('Enquiry email failed', error)
      emailed = !error
    } catch (err) {
      console.error('Enquiry email failed', err)
    }
  }

  // Saved enquiries appear in the admin dashboard, so either route counts as received.
  if (!saved && !emailed)
    return NextResponse.json({ error: 'Your message could not be delivered. Please try again shortly.' }, { status: 502 })
  return NextResponse.json({ success: true }, { status: 201 })
}
