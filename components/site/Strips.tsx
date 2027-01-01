import { steps } from '@/lib/content'

/** Where the road enters each strip at the foot and leaves it at the head, so that it runs on from one to the next. */
const road = [[70, 130], [130, 60], [60, 120], [120, 92]]
const hills = [[[34, 250], [158, 120], [40, 78]], [[36, 210], [160, 262], [46, 96]], [[160, 236], [34, 130], [158, 70]], [[38, 236], [158, 170], [44, 92]]]

const Hill = ([x, y]: number[]) => (
  <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
    <path d="M-20 8C-13 -9 -6 -14 0 -14S13 -9 20 8" />
    {[2, 6, 10, 14].map((k) => <path key={k} d={`M${k} ${-13 + k * k * 0.075}l${3 + k * 0.1} ${15 - k * 0.55}`} />)}
  </g>
)

/** How we work, drawn like the strip maps John Ogilby made of Britain's roads in 1675. Read each strip from the foot up. */
export default function Strips() {
  return (
    <ol className="strips">
      {steps.map((s, i) => {
        const [a, b] = road[i]
        const d = `M${a} 300C${a} 220 ${200 - a} 210 100 160S${b} 90 ${b} 20`
        return (
          <li key={s.name}>
            <svg viewBox="0 0 200 320" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              <path className="paper" d="M8 20H192V300H8Z" />
              <path className="paper" d="M8 20C8 8 22 8 22 20M192 20C192 8 178 8 178 20M8 300C8 312 22 312 22 300M192 300C192 312 178 312 178 300" />
              {hills[i].map(Hill)}
              <path d={d} strokeWidth="17" /><path d={d} className="track" strokeWidth="13.500" strokeLinecap="butt" /><path d={d} strokeDasharray="1 7" />
              <path className="post" d="M84 178V146a16 16 0 0 1 32 0V178Z" />
              <text x="100" y="167" textAnchor="middle">{i + 1}</text>
            </svg>
            <div><h3 className="h-small">{s.name}</h3><p>{s.line}</p></div>
          </li>
        )
      })}
    </ol>
  )
}
