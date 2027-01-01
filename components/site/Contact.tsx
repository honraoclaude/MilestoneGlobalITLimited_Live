'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { site } from '@/lib/site'
import { helpOptions, industryOptions } from '@/lib/content'
import { onEnquiry } from '@/lib/enquiry'
import { validateEnquiry, type EnquiryFields } from '@/lib/validate'

const EMPTY: EnquiryFields = { name: '', company: '', email: '', phone: '', industry: '', help: '', message: '' }
type Key = keyof EnquiryFields

export default function Contact() {
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const [problem, setProblem] = useState('')
  const sent = useRef<HTMLHeadingElement>(null)

  useEffect(() => onEnquiry((e) => {
    setStatus((s) => (s === 'sent' ? 'idle' : s))
    setForm((f) => ({
      ...f,
      help: e.help ?? f.help,
      industry: e.industry ?? f.industry,
      // Never overwrite something the visitor has written
      message: f.message || e.message || '',
    }))
  }), [])

  useEffect(() => { if (status === 'sent') sent.current?.focus() }, [status])

  const set = (k: Key) => (e: { target: { value: string } }) => {
    const next = { ...form, [k]: e.target.value }
    setForm(next)
    if (errors[k]) setErrors({ ...errors, [k]: validateEnquiry(next)[k] })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (status === 'sending') return
    const found = validateEnquiry(form)
    setErrors(found)
    const first = (Object.keys(EMPTY) as Key[]).find((k) => found[k])
    if (first) { document.getElementById(`f-${first}`)?.focus(); return }
    setStatus('sending')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error)
      setStatus('sent')
      setForm(EMPTY)
    } catch (err) {
      setProblem((err instanceof Error && err.message !== 'Failed to fetch' && err.message) || 'Your message could not be sent. Check your connection and try again.')
      setStatus('failed')
    }
  }

  const field = (k: Key) => ({
    id: `f-${k}`, name: k, value: form[k], onChange: set(k),
    'aria-invalid': errors[k] ? true : undefined,
    'aria-describedby': errors[k] ? `e-${k}` : undefined,
    className: 'field',
  })
  const label = (k: Key, text: string, optional = false) => (
    <label htmlFor={`f-${k}`} className="mb-2 block font-medium">
      {text}{optional && <span className="font-normal text-mute"> (optional)</span>}
    </label>
  )
  const error = (k: Key) => errors[k] && <p id={`e-${k}`} className="mt-2 text-[0.95rem] text-[#FFB4A6]">{errors[k]}</p>

  const details = [
    ['Email', site.email, `mailto:${site.email}`],
    ['Phone', site.phone, `tel:${site.phone?.replace(/\s/g, '')}`],
    ['Address', site.address, null],
  ].filter((d) => d[1]) as [string, string, string | null][]

  return (
    <section id="contact" aria-labelledby="contact-title" className="relative bg-charcoal py-[14vh]">
      <div className="wrap grid gap-14 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div>
          <h2 id="contact-title" data-rise className="h-section lg:!text-[clamp(2.75rem,4.1vw,4rem)]">Start Your Transformation.</h2>
          <p className="mt-6 max-w-[26rem] text-lg leading-relaxed text-soft/80">
            Tell us what you would like to improve. You don’t need to know anything about AI to begin.
          </p>
          {details.length > 0 && (
            <dl className="mt-10 space-y-5">
              {details.map(([k, v, href]) => (
                <div key={k}>
                  <dt className="text-mute">{k}</dt>
                  <dd className="mt-1 break-words text-lg">{href ? <a href={href} className="underline decoration-white/30 underline-offset-4 hover:decoration-gold">{v}</a> : v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {status === 'sent' ? (
          <div className="self-start border-t-2 border-gold pt-8">
            <h3 ref={sent} tabIndex={-1} className="font-display text-3xl font-medium outline-none">Your message has been sent.</h3>
            <p className="mt-4 max-w-[30rem] text-lg leading-relaxed text-soft/80">Thank you. We will reply to the email address you gave us.</p>
            <button type="button" onClick={() => setStatus('idle')} className="btn-line mt-8">Send another message</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate aria-labelledby="contact-title" className="grid gap-6 sm:grid-cols-2">
            <div>{label('name', 'Name')}<input type="text" autoComplete="name" required maxLength={120} {...field('name')} />{error('name')}</div>
            <div>{label('company', 'Business name')}<input type="text" autoComplete="organization" required maxLength={160} {...field('company')} />{error('company')}</div>
            <div>{label('email', 'Email address')}<input type="email" autoComplete="email" required maxLength={200} {...field('email')} />{error('email')}</div>
            <div>{label('phone', 'Phone number', true)}<input type="tel" autoComplete="tel" maxLength={40} {...field('phone')} />{error('phone')}</div>
            <div>
              {label('industry', 'Industry')}
              <select required {...field('industry')}>
                <option value="">Choose an industry</option>
                {industryOptions.map((o) => <option key={o}>{o}</option>)}
              </select>
              {error('industry')}
            </div>
            <div>
              {label('help', 'What would you like help with?')}
              <select required {...field('help')}>
                <option value="">Choose a topic</option>
                {helpOptions.map((o) => <option key={o}>{o}</option>)}
              </select>
              {error('help')}
            </div>
            <div className="sm:col-span-2">{label('message', 'Message')}<textarea rows={6} required maxLength={5000} {...field('message')} />{error('message')}</div>
            <div className="sm:col-span-2">
              <p className="max-w-[40rem] text-[0.95rem] leading-relaxed text-soft/70">
                We use these details only to reply to your enquiry. Read how we look after them in our{' '}
                <a href="/privacy-policy" className="text-soft underline underline-offset-4 hover:decoration-gold">privacy policy</a>.
              </p>
              <div role="alert">{status === 'failed' && <p className="mt-5 border-l-2 border-[#FFB4A6] pl-4 text-[#FFB4A6]">{problem}</p>}</div>
              <button type="submit" className="btn-gold mt-6" aria-disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Start Your Transformation'}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
