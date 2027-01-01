/** The visitor's own word, set as a two-colour letterpress bill that never lines up quite right. */
export default function Poster({ word, n }: { word: string; n: number }) {
  const t = word.toUpperCase()
  const size = Math.min(92, 300 / t.length)
  const big = (dx: number, dy: number, fill: string) => (
    <text x={150 + dx} y={208 + dy} textAnchor="middle" fontSize={size} fill={fill} textLength={t.length > 3 ? 252 : undefined} lengthAdjust="spacingAndGlyphs" style={{ mixBlendMode: 'multiply' }}>{t}</text>
  )
  return (
    <div className="poster" role="img" aria-label={`A printed poster that says ${word}`} style={{ rotate: `${n % 2 ? -5 : 4}deg` }}>
      <svg viewBox="0 0 300 400" style={{ fontFamily: 'var(--font-print)' }} aria-hidden>
        <rect width="300" height="400" fill="#f7efdf" />
        <rect x="14" y="14" width="272" height="372" fill="none" stroke="#16161A" strokeWidth="5" />
        <rect x="26" y="25" width="248" height="349" fill="none" stroke="#C9822B" strokeWidth="2" />
        <text x="150" y="66" textAnchor="middle" fontSize="23" fill="#16161A">Hear ye, hear ye</text>
        <path d="M44 84h212M44 90h212" stroke="#16161A" strokeWidth="2" />
        <text x="150" y="124" textAnchor="middle" fontSize="17" fill="#16161A">The talk of the town is</text>
        {big(4, 4, '#C9822B')}{big(0, 0, '#16161A')}
        <path d="M44 240h212" stroke="#C9822B" strokeWidth="9" />
        <text x="150" y="282" textAnchor="middle" fontSize="18" fill="#16161A">Tell your neighbours.</text>
        <text x="150" y="308" textAnchor="middle" fontSize="18" fill="#16161A">Tell their neighbours.</text>
        <path d="m150 322 7 10 12 2-9 9 2 12-12-6-12 6 2-12-9-9 12-2Z" fill="#C9822B" />
      </svg>
    </div>
  )
}
