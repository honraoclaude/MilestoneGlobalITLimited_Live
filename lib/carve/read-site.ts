import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { createBrotliDecompress, createGunzip, createInflate } from 'node:zlib'

/**
 * Reads the homepage of an address typed by a visitor.
 *
 * The address is untrusted, so the server must never be talked into fetching
 * something on its own network. Every connection, redirects included, goes
 * through `publicLookup`, which checks the exact IP address being connected to.
 */

const TIMEOUT_MS = 9000
const MAX_BYTES = 800_000
const MAX_REDIRECTS = 4
const MAX_TEXT = 6000

const privateV4 = new net.BlockList()
for (const [range, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3],
] as const) privateV4.addSubnet(range, bits, 'ipv4')

const publicV6 = new net.BlockList()
publicV6.addSubnet('2000::', 3, 'ipv6')
const tunnelV6 = new net.BlockList()
for (const [range, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) tunnelV6.addSubnet(range, bits, 'ipv6')

export function isPublicIp(ip: string): boolean {
  if (net.isIPv4(ip)) return !privateV4.check(ip, 'ipv4')
  if (net.isIPv6(ip)) return publicV6.check(ip, 'ipv6') && !tunnelV6.check(ip, 'ipv6')
  return false
}

const publicLookup: net.LookupFunction = (host, options, done) => {
  dns.lookup(host, { ...options, all: true }, (err, found) => {
    if (err) return done(err, '')
    const safe = found.filter((a) => isPublicIp(a.address))
    if (!safe.length || safe.length !== found.length) return done(new Error('Address is not public'), '')
    if (options.all) done(null, safe)
    else done(null, safe[0].address, safe[0].family)
  })
}

/** Turns what a person types into a URL, or null if it can't be a public website. */
export function parseAddress(typed: string): URL | null {
  const t = typed.trim()
  if (!t || t.length > 300 || /\s/.test(t)) return null
  try {
    return allowed(new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`))
  } catch {
    return null
  }
}

function allowed(u: URL): URL | null {
  const ok = /^https?:$/.test(u.protocol) && !u.port && !u.username && !u.password && /\.[a-z][a-z0-9-]*\.?$/i.test(u.hostname) && !net.isIP(u.hostname)
  return ok ? u : null
}

function get(url: URL, signal: AbortSignal): Promise<{ redirect?: string; html?: string }> {
  return new Promise((resolve, reject) => {
    const req = (url.protocol === 'https:' ? https : http).get(url, {
      agent: false, lookup: publicLookup, signal,
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; MilestoneGlobalSiteReader/1.0)', accept: 'text/html', 'accept-language': 'en-GB,en', 'accept-encoding': 'gzip, br' },
    }, (res) => {
      const status = res.statusCode ?? 0
      if (status >= 300 && status < 400 && res.headers.location) { res.destroy(); return resolve({ redirect: res.headers.location }) }
      if (status !== 200 || !/text\/html|application\/xhtml/i.test(res.headers['content-type'] ?? '')) { res.destroy(); return reject(new Error(`Unreadable response ${status}`)) }
      const enc = res.headers['content-encoding']
      const unzip = enc === 'gzip' ? createGunzip() : enc === 'br' ? createBrotliDecompress() : enc === 'deflate' ? createInflate() : null
      const body = unzip ? res.pipe(unzip) : res
      const chunks: Buffer[] = []
      let size = 0
      const finish = () => {
        const buf = Buffer.concat(chunks)
        const charset = /charset=["']?([\w-]+)/i.exec(`${res.headers['content-type']} ${buf.subarray(0, 2048).toString('latin1')}`)?.[1]
        let decoder = new TextDecoder()
        try { decoder = new TextDecoder(charset) } catch { /* unknown label: keep UTF-8 */ }
        resolve({ html: decoder.decode(buf) })
      }
      body.on('data', (c: Buffer) => {
        chunks.push(c)
        size += c.length
        if (size > MAX_BYTES) { finish(); res.destroy(); unzip?.destroy() }
      })
      body.on('end', finish)
      body.on('error', reject)
      res.on('error', reject)
    })
    req.on('error', reject)
  })
}

async function fetchHtml(start: URL, signal: AbortSignal): Promise<string> {
  let url = start
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const r = await get(url, signal)
    if (r.html !== undefined) return r.html
    const next = allowed(new URL(r.redirect!, url))
    if (!next) throw new Error('Redirected to an address that is not allowed')
    url = next
  }
  throw new Error('Too many redirects')
}

const named: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£', euro: '€', copy: '©', reg: '®', trade: '™', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', bull: '•', middot: '·', eacute: 'é' }
const decode = (s: string) => s.replace(/&(#x?[\da-f]+|\w+);/gi, (whole, e: string) => {
  if (e[0] !== '#') return named[e.toLowerCase()] ?? whole
  const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
  return n > 31 && n <= 0x10ffff ? String.fromCodePoint(n) : ' '
})
const tidy = (s: string) => decode(s).replace(/\s+/g, ' ').trim()

/** Email addresses and phone numbers are taken out before anything is sent to the AI. */
export function removeContacts(text: string): { text: string; removed: number } {
  let removed = 0
  const hide = () => { removed++; return '[removed]' }
  return {
    text: text
      .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, hide)
      .replace(/(?:\+\d{1,3}[\s.-]?)?(?:\(0?\d{1,5}\)|0\d{2,5})(?:[\s.-]?\d{2,5}){2,3}\b/g, hide),
    removed,
  }
}

export type Site = { host: string; name: string; colour?: string; text: string; removed: number }

export function readHtml(html: string, host: string): Site {
  const meta = (key: string) => {
    for (const tag of html.match(/<meta\b[^>]*>/gi) ?? [])
      if (new RegExp(`(?:name|property)\\s*=\\s*["']?${key}["'\\s>/]`, 'i').test(tag)) {
        const m = /content\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(tag)
        if (m) return tidy(m[1] ?? m[2] ?? '')
      }
    return ''
  }
  const title = tidy(/<title[^>]*>([^<]*)/i.exec(html)?.[1] ?? '')
  const body = tidy(
    html
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|noscript|svg|template|iframe|head)\b[\s\S]*?<\/\1\s*>/gi, ' ')
      .replace(/<[^>]*>/g, ' '),
  )
  const theme = meta('theme-color')
  const cleaned = removeContacts([title, meta('description'), body].filter(Boolean).join('\n').slice(0, MAX_TEXT))
  return {
    host: host.replace(/^www\./, ''),
    name: (meta('og:site_name') || title.split(/\s[|–—·-]\s|[|:]/)[0] || host.replace(/^www\./, '')).trim().slice(0, 60),
    colour: /^#[\da-f]{6}$/i.test(theme) ? theme : undefined,
    ...cleaned,
  }
}

export async function readSite(url: URL, outer: AbortSignal): Promise<Site> {
  const signal = AbortSignal.any([outer, AbortSignal.timeout(TIMEOUT_MS)])
  let html: string
  try {
    html = await fetchHtml(url, signal)
  } catch (err) {
    // Some small sites have no secure version. Try once without, when time allows.
    if (url.protocol !== 'https:' || signal.aborted) throw err
    html = await fetchHtml(new URL(url.href.replace(/^https/, 'http')), signal)
  }
  return readHtml(html, url.hostname)
}
