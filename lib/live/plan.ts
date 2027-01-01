import { z } from 'zod'

/** What the model may ask the 3D scene to build. Shared by the API route and the page. */
export const buildings = ['shop', 'cafe', 'pub', 'clinic', 'office', 'workshop', 'hotel', 'home'] as const
export const props = ['cups', 'bread', 'flowers', 'books', 'tools', 'parcels', 'plants', 'bottles', 'ledgers', 'tyres'] as const
export const spots = ['door', 'window', 'sign', 'upstairs'] as const

export const planSchema = z.object({
  name: z.string().describe('The business name as its customers would say it, 24 characters or fewer'),
  trade: z.string().describe('What kind of business it is, in 2 to 5 plain words, such as "family-run bakery"'),
  building: z.enum(buildings),
  storeys: z.literal([1, 2, 3]).describe('1 for a small or one-person business, 3 for a large one'),
  props: z.array(z.enum(props)).describe('Exactly two things that belong outside this business'),
  ideas: z.array(z.object({
    spot: z.enum(spots),
    title: z.string().describe('Up to 7 words, starting with a verb'),
    seen: z.string().describe('The specific thing in the business’s own words that led to this idea. One sentence, starting "You"'),
    idea: z.string().describe('What the AI would actually do, step by step in the working day. Two short sentences'),
  })).describe('Exactly three ideas, each on a different spot'),
  keep: z.string().describe('One thing in this particular business that should stay with a person, and why. One sentence'),
})
export type Plan = z.infer<typeof planSchema>
