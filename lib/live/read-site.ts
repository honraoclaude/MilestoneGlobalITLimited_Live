import { lookup } from 'dns/promises'
import http from 'http'
import https from 'https'
import { BlockList, isIP } from 'net'
import zlib from 'zlib'
import { LiveError } from './ai'

/**
 * Reads the public front page of a website that a visitor typed in.
 * The address comes from a stranger, so it must never reach our own server or
 * its private network: every hop is checked, and the connection goes to the
 * exact address that was checked.
 */
const MAX_BYTES = 1_500_000
const TIMEOUT_MS = 9_000

const blocked = new BlockList()
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(net, bits, 'ipv4')

/** IPv4 must be outside the private ranges. IPv6 must be ordinary public space that cannot wrap an IPv4 address. */
export function isPublicAddress(ip: string): boolean {
  if (isIP(ip) === 4) return !blocked.check(ip, 'ipv4')
  if (isIP(ip) !== 6) return false
  const [a, b] = ip.toLowerCase().split(':')
  const first = parseInt(a || '0', 16)
  if (first < 0x2000 || first > 0x3fff || first === 0x2002) return false
  return !(first === 0x2001 && parseInt(b || '0', 16) < 0x200) && !(first === 0x2001 && b === 'db8')
}

export function parseAddress(input: string): URL {
  const bad = new LiveError('input', 'Enter a website address, such as yourshop.co.uk.')
  const typed = input.trim()
  if (!typed || /\s/.test(typed)) throw bad
  let url: URL
  try { url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`) } catch { throw bad }
  const host = url.hostname
  if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password) throw bad
  if (!host.includes('.') || isIP(host) || host.startsWith('[') || /\.(local|internal|localhost|lan|home|arpa)\.?$/i.test(host)) throw bad
  url.hash = ''
  return url
}

type Page = { status: number; location?: string; type: string; html: string }

async function get(url: URL, signal: AbortSignal): Promise<Page> {
  const found = await lookup(url.hostname, { all: true })
  const addresses = found.filter((a) => isPublicAddress(a.address))
  if (!addresses.length || addresses.length !== found.length) throw new Error('Address is not public')
  return new Promise((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http
    const req = client.get(url, {
      signal,
      agent: false,
      // Use the addresses checked above, so a second lookup cannot give a different answer
      lookup: (_host, options, done) => (options.all
        ? (done as unknown as (e: null, a: typeof addresses) => void)(null, addresses)
        : done(null, addresses[0].address, addresses[0].family)),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; MilestoneSiteReader/1.0)', Accept: 'text/html', 'Accept-Language': 'en-GB,en', 'Accept-Encoding': 'gzip, br, deflate' },
    }, (res) => {
      const page = { status: res.statusCode ?? 0, location: res.headers.location, type: res.headers['content-type'] ?? '' }
      if (page.status >= 300 && page.status < 400) { res.destroy(); return resolve({ ...page, html: '' }) }
      const encoding = res.headers['content-encoding']
      const unzip = encoding === 'gzip' ? zlib.createGunzip() : encoding === 'br' ? zlib.createBrotliDecompress() : encoding === 'deflate' ? zlib.createInflate() : null
      const body = unzip ? res.pipe(unzip) : res
      const chunks: Buffer[] = []
      let size = 0
      const finish = () => { res.destroy(); resolve({ ...page, html: Buffer.concat(chunks).toString('utf8') }) }
      body.on('data', (c: Buffer) => { chunks.push(c); size += c.length; if (size > MAX_BYTES) finish() })
      body.on('end', finish)
      body.on('error', reject)
      res.on('error', reject)
    })
    req.on('error', reject)
  })
}

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£', ndash: '-', mdash: '-', rsquo: '’', lsquo: '‘', copy: '©' }
const decode = (s: string) => s.replace(/&(#x?[\da-f]+|[a-z]+);/gi, (m, e: string) => {
  if (e[0] !== '#') return entities[e.toLowerCase()] ?? ' '
  const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
  return code > 31 && code < 0x10ffff ? String.fromCodePoint(code) : ' '
})

/**
 * Splits a page into its title, its meta tags and its visible words, in one
 * pass. Searching with patterns here would let a hostile page stall the server.
 */
function scan(html: string) {
  const lower = html.toLowerCase()
  const meta: string[] = []
  let words = '', title = '', at = 0
  while (at < html.length && words.length < 40_000) {
    const open = html.indexOf('<', at)
    if (open < 0) { words += html.slice(at); break }
    words += html.slice(at, Math.min(open, at + 40_000)) + ' '
    if (lower.startsWith('<!--', open)) { at = html.indexOf('-->', open) + 3; if (at < 3) break; continue }
    const close = html.indexOf('>', open)
    if (close < 0) break
    at = close + 1
    const name = lower.slice(open + 1, open + 12).match(/^[a-z]+/)?.[0] ?? ''
    if (name === 'meta') { if (meta.length < 200) meta.push(html.slice(open, Math.min(close, open + 1500)) + '>') }
    else if (['script', 'style', 'noscript', 'svg', 'template', 'title'].includes(name)) {
      const end = lower.indexOf(`</${name}`, at)
      if (end < 0) break
      if (name === 'title') title ||= html.slice(at, Math.min(end, at + 300))
      at = end
    }
  }
  return { title, meta, words }
}
const clean = (s: string) => decode(s).replace(/\s+/g, ' ').trim()
const metaContent = (tags: string[], name: string) => {
  const tag = tags.find((t) => new RegExp(`(?:name|property)=["']?${name}["'\\s>/]`, 'i').test(t))
  return tag ? clean(tag.match(/content="([^"]*)"|content='([^']*)'|content=([^\s"'>]+)/i)?.slice(1).find(Boolean) ?? '') : ''
}

/** The site's own brand colour: its declared theme colour, else the strong colour its page uses most. */
function brandColour(html: string, declared: string): string | null {
  const strong = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    return max - min > 50 && max > 60 && max + min < 440
  }
  const full = (h: string) => (h.length === 4 ? `#${[...h.slice(1)].map((c) => c + c).join('')}` : h).toLowerCase()
  const theme = declared.match(/^#(?:[\da-f]{6}|[\da-f]{3})$/i)
  if (theme && strong(full(theme[0]))) return full(theme[0])
  const count = new Map<string, number>()
  for (const [m] of html.matchAll(/#(?:[\da-f]{6}|[\da-f]{3})(?=["';\s})!])/gi)) { const c = full(m); if (strong(c)) count.set(c, (count.get(c) ?? 0) + 1) }
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
}

export function readHtml(html: string) {
  const page = scan(html)
  return {
    title: clean(page.title).slice(0, 200),
    words: [metaContent(page.meta, 'og:site_name'), metaContent(page.meta, 'description'), clean(page.words)].filter(Boolean).join('\n').slice(0, 9000),
    colour: brandColour(html, metaContent(page.meta, 'theme-color')),
  }
}

export async function readSite(input: string) {
  let url = parseAddress(input)
  const unreachable = new LiveError('site', `We could not open ${url.hostname}. Check the spelling, or describe your business in a sentence instead.`)
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  try {
    for (let hop = 0; hop < 5; hop++) {
      const page = await get(url, signal)
      if (page.location && page.status < 400) { url = parseAddress(new URL(page.location, url).href); continue }
      if (page.status >= 400 || !/text\/html|application\/xhtml/i.test(page.type)) break
      const site = readHtml(page.html)
      if (site.title.length + site.words.length < 60)
        throw new LiveError('site', `${url.hostname} did not show us enough words to work with. Describe your business in a sentence instead.`)
      return { ...site, host: url.hostname.replace(/^www\./, '') }
    }
  } catch (err) {
    if (err instanceof LiveError && err.code === 'site') throw err
  }
  throw unreachable
}
