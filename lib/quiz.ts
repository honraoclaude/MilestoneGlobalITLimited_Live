import type { ServiceId } from './content'

export type Answer = { label: string; art: string; good: string }
export type Question = { id: string; ask: string; answers: Answer[]; next: string; service: ServiceId }

/** Answers run from oldest to newest and score 0 to 3. `good` is what that answer already does well. */
export const questions: Question[] = [
  {
    id: 'reach', ask: 'How do customers usually reach you?', service: 'assistants',
    answers: [
      { label: 'Shouting across the street', art: 'shout', good: 'People know you by name and by volume. No software can fake that.' },
      { label: 'Phone', art: 'phone', good: 'Customers can get a real human on the phone, which is rarer than it should be.' },
      { label: 'Email', art: 'email', good: 'Enquiries arrive in writing, so there is a record of who asked for what.' },
      { label: 'Online, day or night', art: 'online', good: 'Customers can reach you whenever they like, including at silly o’clock.' },
    ],
    next: 'Give people one easy way to reach you online, with an assistant to answer the questions you hear every day.',
  },
  {
    id: 'orders', ask: 'Where do your bookings or orders live?', service: 'automation',
    answers: [
      { label: 'My head', art: 'head', good: 'Your memory is doing the work of a small office. It has earned a rest.' },
      { label: 'Paper', art: 'paper', good: 'Things get written down, and paper has never once needed an update.' },
      { label: 'Spreadsheet', art: 'sheet', good: 'Your information is already in neat rows, which makes the next step far easier.' },
      { label: 'One joined-up system', art: 'system', good: 'Everything lives in one place, so nobody has to ask who has the diary.' },
    ],
    next: 'Move bookings or orders into one shared place, so the business can run while you have a day off.',
  },
  {
    id: 'nine', ask: 'What happens to an enquiry at 9pm?', service: 'experience',
    answers: [
      { label: 'It waits', art: 'waits', good: 'You have evenings. Plenty of owners would like to know how.' },
      { label: 'Someone checks their phone', art: 'checks', good: 'You care enough to check, even with the telly on.' },
      { label: 'Automatic reply', art: 'auto', good: 'Nobody is left wondering whether their message arrived.' },
      { label: 'It gets properly answered', art: 'answered', good: 'A late question gets a real answer, which is how evening browsers become customers.' },
    ],
    next: 'Let evening enquiries get a useful reply straight away, with anything tricky waiting for you in the morning.',
  },
  {
    id: 'paperwork', ask: 'How do you feel about paperwork?', service: 'automation',
    answers: [
      { label: 'Buried', art: 'buried', good: 'There is plenty of work coming in. Paperwork piles up on busy people.' },
      { label: 'Coping', art: 'coping', good: 'The important things get done, and that is the bit that counts.' },
      { label: 'Organised', art: 'organised', good: 'You have a system and you stick to it. Automation loves a system.' },
      { label: 'What paperwork?', art: 'none', good: 'The paperwork looks after itself, so your time goes on the actual job.' },
    ],
    next: 'Pick the one form, invoice or reminder you dread most and let a machine do it first.',
  },
  {
    id: 'decide', ask: 'How do you decide what to do next?', service: 'insights',
    answers: [
      { label: 'Gut feeling', art: 'gut', good: 'Your instincts come from years of doing the work. That is data too.' },
      { label: 'Asking around', art: 'asking', good: 'You listen to people before you leap, which saves a lot of leaping.' },
      { label: 'Reports', art: 'reports', good: 'You look at the numbers before you decide, and the numbers appreciate it.' },
      { label: 'Live insights', art: 'live', good: 'You can see what is happening now, not what happened last quarter.' },
    ],
    next: 'Put your few most useful numbers on one page that keeps itself up to date.',
  },
]

export const ages = [
  { era: 'flint', title: 'Sharp Flint Age', line: 'Simple tools, quick hands, no nonsense. Everything that came later started exactly here.' },
  { era: 'wheel', title: 'Proud Wheel Age', line: 'You have momentum. You are still doing a fair bit of the pushing yourself.' },
  { era: 'mill', title: 'Steady Mill Age', line: 'Some of the grind already happens without you. There is room for a bit more.' },
  { era: 'print', title: 'Well-Read Print Age', line: 'You are organised, repeatable and easy to find. Word is getting around.' },
  { era: 'chip', title: 'Clever Chip Age', line: 'You have good systems. They would get on even better if they talked to each other.' },
  { era: 'milestone', title: 'Front-Runner AI Age', line: 'You are already in today. Kindly hold the door for everybody else.' },
] as const

/** Highest total for each age, so all six results can be reached. Scores run 0 to 15. */
const ceilings = [2, 5, 8, 11, 13, 15]

export type Result = { age: number; total: number; good: string[]; next: string; service: ServiceId }

export function scoreQuiz(picks: number[]): Result {
  const total = picks.reduce((a, b) => a + b, 0)
  const age = ceilings.findIndex((c) => total <= c)
  const order = picks.map((v, i) => ({ v, i }))
  const best = [...order].sort((a, b) => b.v - a.v || a.i - b.i).slice(0, 2).sort((a, b) => a.i - b.i)
  const weak = [...order].sort((a, b) => a.v - b.v || a.i - b.i)[0]
  const good = best.map(({ v, i }) => questions[i].answers[v].good)
  if (weak.v === 3)
    return { age, total, good, service: 'consulting', next: 'Ask for a second pair of eyes: a quick look at what you have, what is overlapping, and what could be joined up next.' }
  return { age, total, good, service: questions[weak.i].service, next: questions[weak.i].next }
}
