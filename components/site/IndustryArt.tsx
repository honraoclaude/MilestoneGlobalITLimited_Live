import type { ReactNode } from 'react'
import type { IndustryId } from '@/lib/content'

const K = '#16161A', O = '#C9822B', B = '#F1E8D8', W = '#FFFDF7', L = '#C6FF3D', D = '#8f5618', S = '#dccfb6'

type Mood = 'calm' | 'busy'
/** A simple shopkeeper-shaped person, standing behind things. */
const Person = ({ x, y, coat, hair, skin, mood, arms }: { x: number; y: number; coat: string; hair: string; skin: string; mood: Mood; arms?: 'up' | 'down' }) => (
  <g transform={`translate(${x} ${y})`} stroke={K} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    {arms === 'up' && <path d="M-44 44q-26-34-14-74M44 44q26-34 14-74" fill="none" stroke={coat} strokeWidth="20" />}
    <path d="M-54 205q-10-167 54-167t54 167Z" fill={coat} />
    <circle r="36" fill={skin} /><path d="M-37-4q-2-38 37-38t37 38q-22-18-40-17T-37-4Z" fill={hair} />
    <circle cx="-12" cy="3" r="2" fill={K} strokeWidth="3" /><circle cx="12" cy="3" r="2" fill={K} strokeWidth="3" />
    {mood === 'calm' ? <path d="M-11 15q11 10 22 0" fill="none" /> : <><path d="M-11 20q11-9 22 0" fill="none" /><path d="M-19-8l11 3M19-8l-11 3" strokeWidth="4" /></>}
  </g>
)
const Paper = ({ x, y, r = 0, c = W }: { x: number; y: number; r?: number; c?: string }) => <g transform={`translate(${x} ${y}) rotate(${r})`}><rect x="-24" y="-30" width="48" height="60" fill={c} stroke={K} strokeWidth="4" /><path d="M-14-16h28M-14-4h22M-14 8h26" stroke={K} strokeWidth="3" /></g>
const Ring = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} stroke={K} strokeWidth="5" strokeLinejoin="round"><path d="M-44-6q44-34 88 0l-5 18-20-4-2-9q-17-6-34 0l-2 9-20 4Z" fill={K} /><path d="M-22 10h44l18 40h-80Z" fill={B} /><circle cy="31" r="10" fill={K} /><path d="M-66-26l-16-12M-56-42l-10-18M66-26l16-12M56-42l10-18" strokeWidth="7" strokeLinecap="round" /></g>
)
const Tablet = ({ x, y, w = 170, h = 112, children }: { x: number; y: number; w?: number; h?: number; children: ReactNode }) => <g transform={`translate(${x} ${y})`}><rect width={w} height={h} rx="8" fill={K} /><rect x="9" y="9" width={w - 18} height={h - 18} fill={W} />{children}</g>
const Tick = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${s})`}><circle r="17" fill={L} stroke={K} strokeWidth="4" /><path d="m-8 0 6 7 11-13" fill="none" stroke={K} strokeWidth="5" /></g>
const Desk = ({ now }: { now: boolean }) => <><path d="M0 372h800v128H0Z" fill={now ? O : D} /><path d="M0 372h800" stroke={K} strokeWidth="7" />{!now && <path d="M0 410h800M0 446h800M0 480h800" stroke={K} strokeWidth="2.500" opacity=".45" />}</>
const Bubble = ({ x, y, flip, children }: { x: number; y: number; flip?: boolean; children: ReactNode }) => <g transform={`translate(${x} ${y})`}><path d="M0 0h150v70H0Z" fill={W} stroke={K} strokeWidth="5" /><path d={flip ? 'M112 68v28L84 68' : 'M38 68v28l28-28'} fill={W} stroke={K} strokeWidth="5" strokeLinejoin="round" /><path d={flip ? 'M87 69h23' : 'M40 69h23'} stroke={W} strokeWidth="7" />{children}</g>
const bar = (x: number, y: number, w: number, c = K) => <path d={`M${x} ${y}h${w}`} stroke={c} strokeWidth="8" />

const scenes: Record<IndustryId, (now: boolean) => ReactNode> = {
  retail: (now) => (
    <>
      {[70, 180].map((y) => <g key={y}><path d={`M40 ${y + 74}h300`} stroke={K} strokeWidth="9" />{[0, 1, 2, 3, 4].map((i) => (now || (i * 3 + y) % 4 > 0) && <rect key={i} x={56 + i * 56 + (now ? 0 : (i % 2) * 8)} y={y + (i % 2 ? 22 : 8)} width="40" height={i % 2 ? 48 : 62} fill={[O, W, K, S, O][i]} stroke={K} strokeWidth="4" transform={now ? undefined : `rotate(${(i - 2) * 5} ${76 + i * 56} ${y + 70})`} />)}</g>)}
      <Person x={520} y={200} coat={now ? K : O} hair="#3a2413" skin="#a9683a" mood={now ? 'calm' : 'busy'} arms={now ? undefined : 'up'} />
      <Desk now={now} />
      {now ? <><Tablet x={130} y={268}><path d="M22 32h60M22 52h60M22 72h60" stroke={K} strokeWidth="7" /><path d="M96 32h48M96 52h30M96 72h12" stroke={O} strokeWidth="9" /><rect x="92" y="62" width="58" height="22" fill={L} stroke={K} strokeWidth="3" /><path d="M100 73h40" stroke={K} strokeWidth="6" /></Tablet><Bubble x={600} y={60}>{bar(20, 26, 105)}{bar(20, 46, 62, O)}</Bubble></> : <><Paper x={180} y={344} r={-14} c={B} /><Paper x={230} y={350} r={9} /><Paper x={660} y={348} r={22} /><path d="M270 344l90 18" stroke={O} strokeWidth="11" /><text x="600" y="120" fontSize="110" fontWeight="900" fill={K}>?</text></>}
    </>
  ),
  restaurants: (now) => (
    <>
      <path d="M90 40q-8 60 60 60t60-60ZM590 40q-8 60 60 60t60-60Z" fill={now ? L : D} stroke={K} strokeWidth="5" /><path d="M150 0v40M650 0v40" stroke={K} strokeWidth="5" />
      <Person x={400} y={186} coat={now ? W : B} hair={K} skin="#e2b183" mood={now ? 'calm' : 'busy'} arms={now ? undefined : 'up'} />
      <path d="M364 158q-14-52 36-54 50 2 36 54Z" fill={W} stroke={K} strokeWidth="5" />
      <Desk now={now} />
      {[170, 630].map((x) => <g key={x}><ellipse cx={x} cy="362" rx="86" ry="17" fill={W} stroke={K} strokeWidth="5" /><path d={`M${x - 46} 356q46-58 92 0Z`} fill={O} stroke={K} strokeWidth="5" />{now && <path d={`M${x - 14} 318q-9-13 0-24t0-24M${x + 14} 318q-9-13 0-24t0-24`} fill="none" stroke={K} strokeWidth="5" strokeLinecap="round" />}</g>)}
      {now ? <><Bubble x={530} y={130} flip>{bar(18, 26, 80)}{bar(18, 46, 54, O)}<Tick x={126} y={35} s={0.9} /></Bubble><Tablet x={60} y={140} w={176} h={120}>{[0, 1, 2].map((i) => <g key={i}><path d={`M24 ${34 + i * 26}h74`} stroke={K} strokeWidth="8" /><Tick x={138} y={34 + i * 26} s={0.6} /></g>)}</Tablet></> : <><Ring x={150} y={210} /><Ring x={650} y={210} /><path d="M292 120l24-46 40 14Z" fill={W} stroke={K} strokeWidth="5" transform="rotate(-20 320 100)" /></>}
    </>
  ),
  trades: (now) => (
    <>
      {now ? <><path d="M60 318V186q0-14 14-14h210l72 76h52q14 0 14 14v56Z" fill={W} stroke={K} strokeWidth="7" /><path d="M262 190h16l50 56h-66Z" fill={S} stroke={K} strokeWidth="5" /><path d="M60 262h180" stroke={L} strokeWidth="26" /><path d="M60 248h180M60 276h180" stroke={K} strokeWidth="4" />{[132, 346].map((x) => <g key={x}><circle cx={x} cy="322" r="36" fill={K} /><circle cx={x} cy="322" r="14" fill={B} /></g>)}</> : <><path d="M90 60h170v130H90Z" fill={K} /><path d="M175 60v130M90 125h170" stroke={D} strokeWidth="8" /><path d="M225 80a17 17 0 1 0 14 22 14 14 0 0 1-14-22Z" fill={B} /><path d="M330 0v66" stroke={K} strokeWidth="5" /><path d="M276 112q0-48 54-48t54 48Z" fill={B} stroke={K} strokeWidth="5" /></>}
      <Person x={560} y={190} coat={O} hair="#9a4a1a" skin="#f0c49a" mood={now ? 'calm' : 'busy'} />
      <path d="M520 168q2-44 40-44t40 44h20v10H520Z" fill={now ? L : B} stroke={K} strokeWidth="5" />
      <Desk now={now} />
      {now ? <Tablet x={610} y={256} w={130} h={130}><path d="M20 30h54M20 48h40M20 66h54" stroke={K} strokeWidth="7" /><rect x="20" y="82" width="90" height="28" fill={L} stroke={K} strokeWidth="4" /><path d="M44 96h42" stroke={K} strokeWidth="6" /></Tablet> : <><Paper x={200} y={344} r={-10} /><Paper x={258} y={350} r={6} c={B} /><Paper x={320} y={345} r={-4} /><Paper x={388} y={350} r={14} /><path d="M676 318h60v40q0 12-30 12t-30-12Z" fill={B} stroke={K} strokeWidth="5" /><path d="M736 328q22 0 14 18-5 8-16 6" fill="none" stroke={K} strokeWidth="5" /></>}
    </>
  ),
  estate: (now) => (
    <>
      {[0, 1, 2].map((i) => <g key={i} transform={`translate(${50 + i * 108} 70) rotate(${now ? 0 : [-6, 4, -3][i]} 40 50)`}><rect width="90" height="106" fill={W} stroke={K} strokeWidth="5" /><path d="M14 62V38l31-22 31 22v24Z" fill={[O, now ? L : D, K][i]} stroke={K} strokeWidth="4" strokeLinejoin="round" /><path d="M16 78h58M16 91h36" stroke={K} strokeWidth="6" /></g>)}
      <Person x={520} y={196} coat={now ? O : K} hair="#d9a441" skin="#f3d0ad" mood={now ? 'calm' : 'busy'} arms={now ? undefined : 'up'} />
      <Desk now={now} />
      {now ? <><Tablet x={120} y={246} w={220} h={136}>{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={22 + (i % 4) * 46} y={24 + Math.floor(i / 4) * 48} width="36" height="38" fill={[1, 4, 6].includes(i) ? L : B} stroke={K} strokeWidth="4" />)}</Tablet><g transform="translate(660 320)" stroke={K} strokeWidth="5"><circle r="24" fill={O} /><circle r="8" fill={K} /><path d="M24-7h70v28H80V8H68v14H54V7H24Z" fill={O} strokeLinejoin="round" /></g></> : <>{[[640, 80], [700, 120], [630, 160], [710, 200], [400, 70], [60, 230], [150, 252], [240, 226], [320, 260]].map(([x, y], i) => <rect key={i} x={x} y={y} width="50" height="50" fill={i % 2 ? O : B} stroke={K} strokeWidth="4" transform={`rotate(${(i % 5) * 7 - 14} ${x + 25} ${y + 25})`} />)}<Ring x={200} y={322} /><Ring x={670} y={326} /></>}
    </>
  ),
  clinics: (now) => (
    <>
      <rect x="70" y="60" width="110" height="110" fill={W} stroke={K} strokeWidth="6" /><path d="M125 82v66M92 115h66" stroke={now ? K : D} strokeWidth="18" />
      {now ? <g><rect x="230" y="60" width="130" height="110" fill={W} stroke={K} strokeWidth="6" /><path d="M230 84h130" stroke={K} strokeWidth="20" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={244 + (i % 3) * 38} y={104 + Math.floor(i / 3) * 30} width="26" height="20" fill={i === 4 || i === 0 ? L : S} stroke={K} strokeWidth="3" />)}</g> : <g><circle cx="290" cy="112" r="54" fill={W} stroke={K} strokeWidth="6" /><path d="M290 74v38l30 18" fill="none" stroke={K} strokeWidth="8" strokeLinecap="round" /></g>}
      <Person x={430} y={206} coat={now ? W : B} hair="#5b2b12" skin="#7a4526" mood={now ? 'calm' : 'busy'} />
      {!now && <><path d="M474 176q26 20 8 50" fill="none" stroke={K} strokeWidth="17" strokeLinecap="round" /><path d="M386 176q-26 20-8 50" fill="none" stroke={K} strokeWidth="17" strokeLinecap="round" /></>}
      <Desk now={now} />
      <Person x={686} y={260} coat={O} hair={S} skin="#f0c49a" mood={now ? 'calm' : 'busy'} />
      {now ? <><Bubble x={526} y={90} flip>{bar(20, 26, 70)}{bar(20, 46, 94, O)}</Bubble><path d="M150 372q-20-76 20-96 40 20 20 96Z" fill={L} stroke={K} strokeWidth="5" /><path d="M136 340h68v34h-68Z" fill={K} /></> : <><Ring x={170} y={322} /><Paper x={290} y={346} r={-9} /><path d="M290 250q60 60 90 0" fill="none" stroke={K} strokeWidth="4" strokeDasharray="8 8" /><text x="560" y="140" fontSize="76" fontWeight="900" fill={K}>…</text></>}
    </>
  ),
  accountants: (now) => (
    <>
      <path d="M50 56h260v200H50Z" fill={now ? W : D} stroke={K} strokeWidth="6" /><path d="M50 156h260" stroke={K} strokeWidth="6" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => <rect key={i} x={66 + (i % 5) * 47} y={(i < 5 ? 72 : 172) + (now ? 0 : (i % 3) * 6)} width="34" height={now ? 78 : 76 - (i % 3) * 8} fill={now ? (i % 5 === 2 ? L : O) : [B, O, K, W, O][i % 5]} stroke={K} strokeWidth="4" transform={now ? undefined : `rotate(${(i % 4) * 5 - 8} ${83 + (i % 5) * 47} ${i < 5 ? 150 : 250})`} />)}
      <Person x={500} y={196} coat={now ? O : K} hair={S} skin="#d99c6b" mood={now ? 'calm' : 'busy'} />
      <g fill="none" stroke={K} strokeWidth="5"><circle cx="487" cy="199" r="12" /><circle cx="513" cy="199" r="12" /></g>
      <Desk now={now} />
      {now ? <><Tablet x={600} y={240} w={160} h={140}><path d="M26 108V80M52 108V62M78 108V72M104 108V42M130 108V30" stroke={O} strokeWidth="16" /><path d="M16 110h130" stroke={K} strokeWidth="5" /></Tablet><Tick x={360} y={322} s={1.7} /><Paper x={280} y={342} /></> : <>{[[130, 0], [300, 1], [660, 2]].map(([x, i]) => <g key={i} transform={`translate(${x} 300)`}><path d="M-58 90-50 0H50L58 90Z" fill={i === 1 ? B : O} stroke={K} strokeWidth="5" /><path d="M-26 2q0-46 26-46t26 46" fill="none" stroke={K} strokeWidth="7" /><path d="M-38 0l8-34 16 30 10-42 14 40 12-30 12 36" fill={W} stroke={K} strokeWidth="4" strokeLinejoin="round" /></g>)}<Paper x={590} y={120} r={18} /><Paper x={690} y={90} r={-20} /><Paper x={740} y={190} r={10} /></>}
    </>
  ),
}

export default function IndustryArt({ id, now }: { id: IndustryId; now: boolean }) {
  return (
    <svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden className="block h-full w-full">
      <rect width="800" height="500" fill={now ? '#E6DCC6' : '#B87626'} />
      {!now && <path d={Array.from({ length: 34 }, (_, i) => `M${i * 40 - 500} 0l500 500`).join('')} stroke={K} strokeWidth="1.600" opacity=".3" />}
      {now && <path d="M470 0h330v372H300Z" fill="#F3ECDD" />}
      {scenes[id](now)}
    </svg>
  )
}
