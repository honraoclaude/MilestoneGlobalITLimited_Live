'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTrip, type Trip } from '@/components/map/store'
import { tradeOf, trades } from '@/lib/trades'
import { site } from '@/lib/site'
import { validateEnquiry, type EnquiryFields } from '@/lib/validate'

const blank: EnquiryFields = { name: '', company: '', email: '', phone: '', industry: '', message: '' }
type Errors = Partial<Record<keyof EnquiryFields, string>>

const Missing = ({ what }: { what: string }) => <span className="missing">Placeholder: {what} to be added</span>

/** What the visitor did above, written out so they can see and edit it before it is sent. */
function summary({ place, name, trade }: Trip): Partial<EnquiryFields> {
  if (!trade) return { company: name }
  return {
    company: name,
    industry: tradeOf(trade).name,
    message: [`My area: ${place?.area ?? 'not given'}`, '', 'The first three miles I was shown:', ...tradeOf(trade).ideas.map((i, n) => `${n + 1}. ${i.title}`)].join('\n'),
  }
}

export default function Contact() {
  const trip = useTrip()
  const [typed, setTyped] = useState<Partial<EnquiryFields>>({})
  const [errors, setErrors] = useState<Errors>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [failed, setFailed] = useState('')
  const done = useRef<HTMLHeadingElement>(null)
  const f: EnquiryFields = { ...blank, ...summary(trip), ...typed }

  useEffect(() => { if (state === 'sent') done.current?.focus() }, [state])

  const set = (k: keyof EnquiryFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setTyped({ ...typed, [k]: e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: undefined })
  }
  const show = (e: Errors) => {
    setErrors(e)
    const first = (Object.keys(blank) as (keyof EnquiryFields)[]).find((k) => e[k])
    if (first) document.getElementById(`f-${first}`)?.focus()
    return !!first
  }
  async function send(e: React.FormEvent) {
    e.preventDefault()
    setFailed('')
    if (show(validateEnquiry(f))) return
    setState('sending')
    try {
      const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setState('idle')
        if (!data.errors || !show(data.errors)) setFailed(data.error || 'Your message did not send. Please try again.')
        return
      }
      setState('sent')
      setTyped({})
    } catch {
      setState('idle')
      setFailed('Your message did not send. Check your connection and try again. Nothing you typed has been lost.')
    }
  }
  const field = (k: keyof EnquiryFields, label: string, control: (p: { id: string; name: string; value: string; onChange: ReturnType<typeof set>; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode, wide = false) => (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={`f-${k}`}>{label}</label>
      {control({ id: `f-${k}`, name: k, value: f[k], onChange: set(k), 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `e-${k}` : undefined })}
      {errors[k] && <p id={`e-${k}`} className="field-error">{errors[k]}</p>}
    </div>
  )

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="wrap">
        {state === 'sent' ? (
          <div>
            <h2 ref={done} tabIndex={-1} className="h-big">Message sent</h2>
            <p className="lead mt-3">Thank you. A person will read it and reply to you.</p>
            <button type="button" className="text-btn mt-5" onClick={() => setState('idle')}>Send another message</button>
          </div>
        ) : (
          <div className="contact-grid">
            <div>
              <h2 id="contact-title" className="h-big">Book a free consultation</h2>
              <p className="mt-3">Tell us what is eating your week. We will tell you whether AI can help, and say so if it can’t.</p>
              <dl className="mt-6">
                <div><dt>Email</dt><dd>{site.email ? <a href={`mailto:${site.email}`}>{site.email}</a> : <Missing what="email address" />}</dd></div>
                <div><dt>Phone</dt><dd>{site.phone ? <a href={`tel:${site.phone.replace(/\s/g, '')}`}>{site.phone}</a> : <Missing what="phone number" />}</dd></div>
                <div><dt>Address</dt><dd>{site.address ?? <Missing what="business address" />}</dd></div>
              </dl>
            </div>
            <form onSubmit={send} noValidate className="form">
              {field('name', 'Your name', (p) => <input {...p} autoComplete="name" required maxLength={120} />)}
              {field('company', 'Business name', (p) => <input {...p} autoComplete="organization" required maxLength={160} />)}
              {field('email', 'Email', (p) => <input {...p} type="email" autoComplete="email" required maxLength={200} />)}
              {field('phone', 'Phone (optional)', (p) => <input {...p} type="tel" autoComplete="tel" maxLength={40} />)}
              {field('industry', 'Trade', (p) => <select {...p} required><option value="">Choose the closest</option>{trades.map((t) => <option key={t.id}>{t.name}</option>)}</select>, true)}
              {field('message', 'What would you like help with?', (p) => <textarea {...p} rows={6} required maxLength={5000} />, true)}
              <div className="sm:col-span-2">
                <p>We use these details only to reply to you and arrange your consultation. Read the <a href="/privacy-policy">privacy policy</a>.</p>
                <button type="submit" className="btn mt-4" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send my request'}</button>
                <p role="alert" className="field-error mt-3">{failed}</p>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  )
}
