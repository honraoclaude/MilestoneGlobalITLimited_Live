/** Page-side helpers for the live demos. */
export type Trouble = { message: string; code: string }
const offline: Trouble = { message: 'We lost the connection. Check your internet and try again.', code: 'failed' }

const post = (path: string, body: object, signal?: AbortSignal) =>
  fetch(`/api/live/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal })
const trouble = (d: { error?: string; code?: string }): Trouble => ({ message: d.error ?? offline.message, code: d.code ?? 'failed' })

/** Calls `onLine` for each update. Resolves with what went wrong, or null if all was well. */
export async function stream(path: string, body: object, onLine: (line: Record<string, any>) => void, signal?: AbortSignal): Promise<Trouble | null> {
  try {
    const res = await post(path, body, signal)
    if (!res.ok || !res.body) return trouble(await res.json().catch(() => ({})))
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let rest = '', finished = false
    for (;;) {
      const { value, done } = await reader.read()
      if (done) return finished ? null : offline
      const lines = (rest + value).split('\n')
      rest = lines.pop()!
      for (const line of lines) {
        const data = JSON.parse(line)
        if (data.error) return trouble(data)
        if (data.done || data.step === 'done') finished = true
        onLine(data)
      }
    }
  } catch { return offline }
}

export async function request<T>(path: string, body: object, signal?: AbortSignal): Promise<{ data: T } | { trouble: Trouble }> {
  try {
    const res = await post(path, body, signal)
    const data = await res.json().catch(() => ({}))
    return res.ok ? { data } : { trouble: trouble(data) }
  } catch { return { trouble: offline } }
}

/** Takes what a visitor just made over to the contact form. */
export function enquire(message: string, company = '') {
  dispatchEvent(new CustomEvent('enquiry', { detail: { message, company } }))
  document.getElementById('contact')?.scrollIntoView()
  document.getElementById('f-name')?.focus({ preventScroll: true })
}
