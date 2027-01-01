export type Idea = { title: string; how: string }
const idea = (title: string, how: string): Idea => ({ title, how })

/** Three first jobs for AI in each trade. Written by hand; nothing here is generated. */
export const trades = [
  {
    id: 'cafe', name: 'Café, pub or restaurant',
    ideas: [
      idea('Take bookings during service', 'An assistant answers table requests by message, checks your diary and holds the table. Large groups come to you to approve.'),
      idea('Answer the same ten questions', 'Opening hours, parking, dogs and high chairs get an instant reply. Allergy questions go straight to a person.'),
      idea('Draft the order before you count', 'Past sales suggest a stock order for the week. You check it, change it and send it.'),
    ],
  },
  {
    id: 'shop', name: 'Shop',
    ideas: [
      idea('Reply after closing time', 'Questions about stock, sizes and returns are answered overnight from your own information, with anything unusual left for the morning.'),
      idea('Spot what is about to run out', 'Sales are watched for you, and a short note tells you what to reorder and what has stopped moving.'),
      idea('Write the product listings', 'Take a photo, add two facts, and get a draft listing in your own style to check and publish.'),
    ],
  },
  {
    id: 'trade', name: 'Trade or home service',
    ideas: [
      idea('Turn site notes into quotes', 'Talk through the job on your phone. A draft quote is waiting by the time you are back in the van, ready for your prices.'),
      idea('Pick up when you are up a ladder', 'New enquiries get a reply, a few sensible questions and a request for photos, so you can see which jobs suit you.'),
      idea('Chase the unpaid invoices', 'Polite reminders are drafted on the right day. You approve them, and stop keeping the list in your head.'),
    ],
  },
  {
    id: 'property', name: 'Estate or letting agent',
    ideas: [
      idea('Arrange viewings without the phone tag', 'Viewing requests are matched to free slots and confirmed with both sides. Your team steps in when plans change.'),
      idea('Sort the portal enquiries', 'Each new enquiry is answered, asked what matters and passed to the right person with a short summary.'),
      idea('Draft property descriptions', 'Room notes and measurements become a first draft. Your agent checks every fact before it goes live.'),
    ],
  },
  {
    id: 'clinic', name: 'Clinic, dentist or vet',
    ideas: [
      idea('Let people move appointments', 'Simple changes happen by message at any hour, and freed slots are offered to the waiting list.'),
      idea('Get forms done before arrival', 'New visitors are sent the right form and a reminder. Staff see what is missing, and AI makes no clinical decisions.'),
      idea('Free up the front desk', 'Directions, prices and opening hours are answered automatically. Anything about symptoms goes to your team.'),
    ],
  },
  {
    id: 'office', name: 'Accountant, solicitor or office',
    ideas: [
      idea('Chase missing documents', 'Each client gets a clear list of what is outstanding, with reminders that stop as soon as it arrives.'),
      idea('Sort what comes in', 'Files are named, matched to the right client and summarised, ready for a qualified person to review.'),
      idea('Prepare for the first meeting', 'New enquiries answer a few questions up front, so you start the call already knowing the outline.'),
    ],
  },
  {
    id: 'salon', name: 'Salon, barber or studio',
    ideas: [
      idea('Book while your hands are full', 'Clients book, move and cancel by message while you get on with the person in the chair.'),
      idea('Fill the gaps in the week', 'Regulars who are due a visit get a friendly note, drafted for you to approve, when a slot opens up.'),
      idea('Keep up with reviews and posts', 'Draft replies and captions wait for you in one place, so ten minutes covers the week.'),
    ],
  },
  {
    id: 'other', name: 'Something else',
    ideas: [
      idea('Answer the common questions', 'The things you are asked every week get an instant, accurate reply. Anything unusual comes to you.'),
      idea('Stop typing things twice', 'Details from emails and forms are copied into the systems you already use, ready for a quick check.'),
      idea('Remember every follow-up', 'Quiet enquiries and overdue replies are spotted, with a message drafted for you to send.'),
    ],
  },
] as const satisfies readonly { id: string; name: string; ideas: Idea[] }[]

export type TradeId = (typeof trades)[number]['id']
export const tradeOf = (id: TradeId) => trades.find((t) => t.id === id)!
