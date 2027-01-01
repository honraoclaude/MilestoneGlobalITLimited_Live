export function checkBodySize(req: Request, maxBytes = 50_000): boolean {
  const contentLength = req.headers.get('content-length')
  if (contentLength && parseInt(contentLength, 10) > maxBytes) return false
  return true
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export type EnquiryFields = {
  name: string; company: string; email: string; phone: string; industry: string; help: string; message: string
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
  if (!f.help) e.help = 'Choose what you would like help with.'
  if (!f.message.trim()) e.message = 'Tell us a little about what you need.'
  return e
}
