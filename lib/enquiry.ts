/** Lets any button on the page open the contact form with details filled in. */
export type Enquiry = { help?: string; industry?: string; message?: string }

const EVENT = 'milestone:enquiry'

export function startEnquiry(detail: Enquiry) {
  window.dispatchEvent(new CustomEvent<Enquiry>(EVENT, { detail }))
}

export function onEnquiry(fn: (e: Enquiry) => void) {
  const handler = (e: Event) => fn((e as CustomEvent<Enquiry>).detail)
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}
