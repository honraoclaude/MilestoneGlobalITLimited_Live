export const jobs = [
  { id: 'enquiries', name: 'Answering calls and messages', short: 'calls and messages' },
  { id: 'bookings', name: 'Taking and moving bookings', short: 'bookings' },
  { id: 'paperwork', name: 'Quotes, invoices and forms', short: 'quotes, invoices and forms' },
  { id: 'chasing', name: 'Chasing replies and payments', short: 'chasing replies and payments' },
  { id: 'planning', name: 'Rotas, stock and ordering', short: 'rotas, stock and ordering' },
  { id: 'posting', name: 'Posts, listings and reviews', short: 'posts, listings and reviews' },
] as const

export type JobId = (typeof jobs)[number]['id']
export const jobIds = jobs.map((j) => j.id) as JobId[]

/** `noticed` is a quotation from the visitor's own homepage, checked on the server. */
export type Idea = { title: string; how: string; job: JobId; noticed?: string }

export type Carving = {
  name: string
  trade: TradeId
  ideas: Idea[]
  /** The business's own theme colour, if its website declares one. */
  colour?: string
  /** Present only when AI read a website: exactly what it was sent, and how many details were removed first. */
  seen?: { host: string; text: string; removed: number }
}

const idea = (job: JobId, title: string, how: string): Idea => ({ job, title, how })

/** Used when there is no website to read, or when the AI is unavailable. */
export const trades = [
  {
    id: 'cafe', name: 'Café, pub or restaurant',
    ideas: [
      idea('bookings', 'Take bookings during service', 'An assistant answers table requests by message, checks your diary and holds the table. Large groups come to you to approve.'),
      idea('enquiries', 'Answer the same ten questions', 'Opening hours, parking, dogs and high chairs get an instant reply. Allergy questions go straight to a person.'),
      idea('planning', 'Draft the order before you count', 'Past sales suggest a stock order for the week. You check it, change it and send it.'),
    ],
  },
  {
    id: 'shop', name: 'Shop',
    ideas: [
      idea('enquiries', 'Reply after closing time', 'Questions about stock, sizes and returns are answered overnight from your own information, with anything unusual left for the morning.'),
      idea('planning', 'Spot what is about to run out', 'Sales are watched for you, and a short note tells you what to reorder and what has stopped moving.'),
      idea('posting', 'Write the product listings', 'Take a photo, add two facts, and get a draft listing in your own style to check and publish.'),
    ],
  },
  {
    id: 'trade', name: 'Trade or home service',
    ideas: [
      idea('paperwork', 'Turn site notes into quotes', 'Talk through the job on your phone. A draft quote is waiting by the time you are back in the van, ready for your prices.'),
      idea('enquiries', 'Pick up when you are up a ladder', 'New enquiries get a reply, a few sensible questions and a request for photos, so you can see which jobs suit you.'),
      idea('chasing', 'Chase the unpaid invoices', 'Polite reminders are drafted on the right day. You approve them, and stop keeping the list in your head.'),
    ],
  },
  {
    id: 'property', name: 'Estate or letting agent',
    ideas: [
      idea('bookings', 'Arrange viewings without the phone tag', 'Viewing requests are matched to free slots and confirmed with both sides. Your team steps in when plans change.'),
      idea('enquiries', 'Sort the portal enquiries', 'Each new enquiry is answered, asked what matters and passed to the right person with a short summary.'),
      idea('posting', 'Draft property descriptions', 'Room notes and measurements become a first draft. Your agent checks every fact before it goes live.'),
    ],
  },
  {
    id: 'clinic', name: 'Clinic, dentist or vet',
    ideas: [
      idea('bookings', 'Let people move appointments', 'Simple changes happen by message at any hour, and freed slots are offered to the waiting list.'),
      idea('paperwork', 'Get forms done before arrival', 'New visitors are sent the right form and a reminder. Staff see what is missing, and AI makes no clinical decisions.'),
      idea('enquiries', 'Free up the front desk', 'Directions, prices and opening hours are answered automatically. Anything about symptoms goes to your team.'),
    ],
  },
  {
    id: 'office', name: 'Accountant, solicitor or office',
    ideas: [
      idea('chasing', 'Chase missing documents', 'Each client gets a clear list of what is outstanding, with reminders that stop as soon as it arrives.'),
      idea('paperwork', 'Sort what comes in', 'Files are named, matched to the right client and summarised, ready for a qualified person to review.'),
      idea('enquiries', 'Prepare for the first meeting', 'New enquiries answer a few questions up front, so you start the call already knowing the outline.'),
    ],
  },
  {
    id: 'salon', name: 'Salon, barber or studio',
    ideas: [
      idea('bookings', 'Book while your hands are full', 'Clients book, move and cancel by message while you get on with the person in the chair.'),
      idea('chasing', 'Fill the gaps in the week', 'Regulars who are due a visit get a friendly note, drafted for you to approve, when a slot opens up.'),
      idea('posting', 'Keep up with reviews and posts', 'Draft replies and captions wait for you in one place, so ten minutes covers the week.'),
    ],
  },
  {
    id: 'other', name: 'Something else',
    ideas: [
      idea('enquiries', 'Answer the common questions', 'The things you are asked every week get an instant, accurate reply. Anything unusual comes to you.'),
      idea('paperwork', 'Stop typing things twice', 'Details from emails and forms are copied into the systems you already use, ready for a quick check.'),
      idea('chasing', 'Remember every follow-up', 'Quiet enquiries and overdue replies are spotted, with a message drafted for you to send.'),
    ],
  },
] as const satisfies readonly { id: string; name: string; ideas: Idea[] }[]

export type TradeId = (typeof trades)[number]['id']
export const tradeIds = trades.map((t) => t.id) as TradeId[]
export const tradeOf = (id: TradeId) => trades.find((t) => t.id === id)!
