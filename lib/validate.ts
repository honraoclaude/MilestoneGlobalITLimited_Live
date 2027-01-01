export function checkBodySize(req: Request, maxBytes = 50_000): boolean {
  const contentLength = req.headers.get('content-length')
  if (contentLength && parseInt(contentLength, 10) > maxBytes) return false
  return true
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export type EnquiryFields = {
  name: string; company: string; email: string; phone: string; industry: string; message: string
}

/** Shared by the contact form and its API route, so both apply the same rules. */
export function validateEnquiry(f: EnquiryFields): Partial<Record<keyof EnquiryFields, string>> {
  const e: Partial<Record<keyof EnquiryFields, string>> = {}
  if (!f.name.trim()) e.name = 'Enter your name.'
  if (!f.company.trim()) e.company = 'Enter your business name.'
  if (!f.email.trim()) e.email = 'Enter your email address.'
  else if (!isValidEmail(f.email.trim())) e.email = 'Enter an email address in the format name@example.co.uk.'
  if (f.phone.trim() && !/^\+?[\d\s().-]{7,20}$/.test(f.phone.trim())) e.phone = 'Enter a phone number using digits, or leave this blank.'
  if (!f.industry) e.industry = 'Choose the closest industry.'
  if (!f.message.trim()) e.message = 'Tell us a little about what you need.'
  return e
}

export type StoneFields = { business: string; email: string; website: string; consent: boolean }

/** Shared by the "add my stone" form and its API route. */
export function validateStone(f: StoneFields): Partial<Record<keyof StoneFields, string>> {
  const e: Partial<Record<keyof StoneFields, string>> = {}
  if (!f.business.trim()) e.business = 'Enter your business name.'
  if (!f.email.trim()) e.email = 'Enter your email address.'
  else if (!isValidEmail(f.email.trim())) e.email = 'Enter an email address in the format name@example.co.uk.'
  if (f.website.trim() && !/^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(f.website.trim())) e.website = 'Enter a web address such as example.co.uk, or leave this blank.'
  if (!f.consent) e.consent = 'Tick the box so we have your permission to show it.'
  return e
}
