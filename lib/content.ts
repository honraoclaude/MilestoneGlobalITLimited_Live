export type ServiceId = 'consulting' | 'automation' | 'assistants' | 'experience' | 'insights'

export const services: { id: ServiceId; name: string; tool: string; line: string; does: string[] }[] = [
  {
    id: 'consulting', name: 'AI consulting', tool: 'The compass',
    line: 'We find where AI would earn its keep in your business, and say so plainly where it would not.',
    does: ['A walk through how your week really runs', 'A short list of jobs worth handing over', 'A plan in plain English, in a sensible order'],
  },
  {
    id: 'automation', name: 'Business automation', tool: 'The power drill',
    line: 'The same small job, done forty times a week, is a job for a machine. Keep the interesting ones.',
    does: ['Details copied between systems for you', 'Invoices, quotes and reminders sent on time', 'Your existing tools joined up, not thrown out'],
  },
  {
    id: 'assistants', name: 'AI assistants', tool: 'The two-way radio',
    line: 'Someone to pick up when you are up a ladder, mid-haircut or asleep.',
    does: ['Answers common questions on your website', 'Takes the details of new enquiries', 'Hands over to a person when it should'],
  },
  {
    id: 'experience', name: 'Customer experience', tool: 'The service bell',
    line: 'Customers ring once. We help you make sure something useful happens next.',
    does: ['Enquiries sorted and sent to the right person', 'Follow-ups that sound like you', 'Feedback gathered and actually read'],
  },
  {
    id: 'insights', name: 'Data insights', tool: 'The spirit level',
    line: 'Find out whether things are level before the shelf falls down.',
    does: ['Sales, bookings and costs in one view', 'Plain summaries instead of nine spreadsheets', 'Early nudges when something looks off'],
  },
]

export type IndustryId = 'retail' | 'restaurants' | 'trades' | 'estate' | 'clinics' | 'accountants'

export const industries: { id: IndustryId; name: string; then: string; now: string }[] = [
  { id: 'retail', name: 'Shops', then: 'Stock lives in a notebook, and the notebook lives somewhere.', now: 'Low stock flags itself, and “have you got this in a medium?” gets an answer after closing.' },
  { id: 'restaurants', name: 'Restaurants', then: 'The phone rings for a table of six in the middle of serving a table of six.', now: 'Bookings and allergy questions are handled while the kitchen gets on with dinner.' },
  { id: 'trades', name: 'Trades', then: 'Quotes get written at the kitchen table at ten at night.', now: 'Notes and photos from the job become a draft quote, ready for you to check and send.' },
  { id: 'estate', name: 'Estate agents', then: 'Forty viewing requests, one inbox, and a great many sticky notes.', now: 'Enquiries are sorted, viewings offered and follow-ups drafted before the kettle boils.' },
  { id: 'clinics', name: 'Clinics', then: 'Reception plays telephone tennis over Tuesday’s appointment.', now: 'Patients book, move and confirm online. Reception looks up and says hello.' },
  { id: 'accountants', name: 'Accountants', then: 'January arrives in carrier bags, mostly as receipts.', now: 'Documents are chased, read and filed for review, so January is merely busy.' },
]

export const steps = [
  { name: 'Discover', line: 'We listen first. You show us the work, the workarounds and the spreadsheet nobody may touch.' },
  { name: 'Plan', line: 'You get a short plan: what to do, in what order, and what to leave well alone.' },
  { name: 'Build', line: 'We build it with you, test it on real work, and keep a person in charge of anything that matters.' },
  { name: 'Grow', line: 'We check it is pulling its weight, tidy what is not, and only then talk about the next thing.' },
]

export const industryOptions = ['Retail', 'Restaurant or hospitality', 'Trades', 'Estate agency', 'Clinic or healthcare', 'Accountancy', 'Something else']
