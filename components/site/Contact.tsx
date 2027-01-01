'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { site } from '@/lib/site'
import { validateEnquiry, type EnquiryFields } from '@/lib/validate'

const industries = ['Shop or online retail', 'Café, restaurant or pub', 'Trades and home services', 'Estate or letting agent', 'Health, dental or wellbeing', 'Accountancy or finance', 'Legal or professional services', 'Something else']
const blank: EnquiryFields = { name: '', company: '', email: '', phone: '', industry: '', message: '' }
type Errors = Partial<Record<keyof EnquiryFields, string>>

const Missing = ({ what }: { what: string }) => <span className="missing">Placeholder: {what} to be added</span>

export default function Contact() {
  const [f, setF] = useState(blank)
  const [errors, setErrors] = useState<Errors>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [failed, setFailed] = useState('')
  const done = useRef<HTMLHeadingElement>(null)

  // The live demos hand over what the visitor just made
  useEffect(() => {
    const fill = (e: Event) => {
      const { message, company } = (e as CustomEvent<{ message: string; company: string }>).detail
      setState('idle')
      setF((v) => ({ ...v, message: v.message || message, company: v.company || company }))
    }
    addEventListener('enquiry', fill)
    return () => removeEventListener('enquiry', fill)
  }, [])
  useEffect(() => { if (state === 'sent') done.current?.focus() }, [state])

  const set = (k: keyof EnquiryFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value })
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
      setF(blank)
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
    <section id="contact" className="plain" aria-labelledby="contact-title">
      <div className="wrap grid gap-x-10 gap-y-12 py-20 lg:grid-cols-12 lg:py-28">
        <div className="lg:col-span-5">
          <h2 id="contact-title" className="display display-m">Book a free consultation</h2>
          <p className="lead mt-5">Tell us what is eating your week. We will tell you whether AI can help, and we will say so if it can’t.</p>
          <dl className="mt-10 space-y-4">
            <div><dt>Email</dt><dd>{site.email ? <a className="inline-link" href={`mailto:${site.email}`}>{site.email}</a> : <Missing what="email address" />}</dd></div>
            <div><dt>Phone</dt><dd>{site.phone ? <a className="inline-link" href={`tel:${site.phone.replace(/\s/g, '')}`}>{site.phone}</a> : <Missing what="phone number" />}</dd></div>
            <div><dt>Address</dt><dd>{site.address ?? <Missing what="business address" />}</dd></div>
          </dl>
        </div>
        <div className="lg:col-span-7">
          {state === 'sent' ? (
            <div className="sheet">
              <h3 ref={done} tabIndex={-1} className="h-small">Message sent</h3>
              <p className="lead mt-3">Thank you. It has arrived safely and a person will read it.</p>
              <button type="button" className="btn btn-plain mt-6" onClick={() => setState('idle')}>Send another message</button>
            </div>
          ) : (
            <form onSubmit={send} noValidate className="sheet grid gap-x-5 gap-y-5 sm:grid-cols-2">
              {field('name', 'Your name', (p) => <input {...p} autoComplete="name" required maxLength={120} />)}
              {field('company', 'Business name', (p) => <input {...p} autoComplete="organization" required maxLength={160} />)}
              {field('email', 'Email', (p) => <input {...p} type="email" autoComplete="email" required maxLength={200} />)}
              {field('phone', 'Phone (optional)', (p) => <input {...p} type="tel" autoComplete="tel" maxLength={40} />)}
              {field('industry', 'Industry', (p) => <select {...p} required><option value="">Choose the closest</option>{industries.map((o) => <option key={o}>{o}</option>)}</select>, true)}
              {field('message', 'What would you like help with?', (p) => <textarea {...p} rows={5} required maxLength={5000} />, true)}
              <div className="sm:col-span-2">
                <p className="max-w-[60ch] text-sm">We use these details only to reply to you and arrange your consultation. We do not sell them or add you to a mailing list. Read the <a href="/privacy-policy" className="inline-link">privacy policy</a>.</p>
                <button type="submit" className="btn mt-5" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send my request'}</button>
                <p role="alert" className="trouble">{failed}</p>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
