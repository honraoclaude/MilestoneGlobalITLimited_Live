export const services = [
  {
    id: 'service-consulting',
    title: 'AI Business Consulting',
    summary: 'We help you identify where AI can deliver real commercial value, and where it cannot.',
    offers: [
      ['AI readiness assessments', 'A clear look at your data, systems and team, so you know what is realistic before you spend.'],
      ['AI adoption strategy', 'A plan for introducing AI at a pace your people and your budget can support.'],
      ['Business process analysis', 'We follow the work from start to finish and mark where time is lost.'],
      ['AI opportunity identification', 'A ranked list of places AI could help, with the reasoning behind each one.'],
      ['AI implementation roadmaps', 'What to do first, what depends on it, and what can wait.'],
    ],
  },
  {
    id: 'service-automation',
    title: 'Intelligent Business Automation',
    summary: 'We take repetitive processes off your team and make everyday operations run more efficiently.',
    offers: [
      ['Workflow automation', 'An approved quote can create the job, notify the team and schedule the invoice.'],
      ['AI-powered business processes', 'Steps that need some judgement, such as sorting or drafting, are prepared for a person to check.'],
      ['Document processing', 'Details are read from invoices, forms and contracts and placed where they belong.'],
      ['Intelligent task management', 'Work is routed to the right person, with reminders before things slip.'],
      ['Business system integrations', 'Your email, calendar, accounts and customer records share the same information.'],
    ],
  },
  {
    id: 'service-agents',
    title: 'AI Agents & Virtual Assistants',
    summary: 'We build intelligent assistants that help your business operate around the clock.',
    offers: [
      ['AI customer support assistants', 'Common questions are answered from your own information, and the rest go to a person.'],
      ['Website AI chatbots', 'Visitors get help on the page they are reading, including outside working hours.'],
      ['Internal knowledge assistants', 'Your team can ask how something is done and get the answer from your own documents.'],
      ['Lead qualification agents', 'New enquiries are asked the right first questions, so you know which to call back first.'],
      ['Intelligent business assistants', 'Help with drafting, summarising and preparing for the next meeting.'],
    ],
  },
  {
    id: 'service-experience',
    title: 'AI-Powered Customer Experience',
    summary: 'We help you give customers quicker, more personal attention without adding to the workload.',
    offers: [
      ['Customer interaction automation', 'Confirmations, updates and reminders go out when something actually changes.'],
      ['Intelligent enquiry management', 'Messages from every channel are gathered, sorted and prioritised in one place.'],
      ['Personalised communication', 'Messages reflect what each customer bought, asked or booked.'],
      ['AI-powered customer insights', 'Themes are drawn from reviews, emails and calls, so you can see what keeps coming up.'],
      ['Automated customer follow-ups', 'Quotes, visits and purchases get a timely follow-up that sounds like you.'],
    ],
  },
  {
    id: 'service-insight',
    title: 'AI Data & Business Intelligence',
    summary: 'We turn the information you already hold into intelligence you can act on.',
    offers: [
      ['AI-assisted reporting', 'Regular reports are assembled for you, with a plain-English summary of what changed.'],
      ['Business performance insights', 'See which products, jobs or customers deserve more of your attention.'],
      ['Predictive analytics', 'Estimates of demand, stock or workload, based on your own history.'],
      ['Intelligent dashboards', 'One live view in place of several spreadsheets.'],
      ['Decision-support solutions', 'Options set side by side with the evidence, so the decision stays yours.'],
    ],
  },
] as const

export const journey = [
  ['Discover', 'We learn how your business works, what gets in its way and where the opportunities are.'],
  ['Strategise', 'We identify the right AI opportunities and build a practical roadmap around them.'],
  ['Transform', 'We implement intelligent solutions, automation and AI capabilities alongside your team.'],
  ['Grow', 'We measure improvements, optimise operations and scale what works.'],
] as const

export const industries = [
  {
    name: 'Retail and independent shops',
    pressure: 'Questions about stock, delivery and returns arrive while you are serving the customer in front of you.',
    help: ['AI answers to common customer enquiries', 'Stock insights that flag slow and fast sellers', 'Automated customer engagement after a purchase'],
  },
  {
    name: 'Restaurants and hospitality',
    pressure: 'The phone rings most during service, which is when nobody is free to answer it.',
    help: ['Automated handling of reservation enquiries', 'Customer messages for confirmations and changes', 'Operational workflows for rotas, orders and checklists'],
  },
  {
    name: 'Professional services',
    pressure: 'Skilled people spend their day on paperwork around the work clients pay for.',
    help: ['Document processing and first-draft summaries', 'Client onboarding with fewer back-and-forth emails', 'Intelligent administrative assistants'],
  },
  {
    name: 'Estate agents and property businesses',
    pressure: 'Portal enquiries need a quick reply, and only some of them are ready to view.',
    help: ['Lead qualification before a viewing is booked', 'Property enquiry management across portals and email', 'Automated follow-ups after viewings and valuations'],
  },
  {
    name: 'Healthcare and wellness businesses',
    pressure: 'Reception handles bookings, changes and reminders while looking after people in the room.',
    help: ['Appointment enquiries and reminders', 'Intake forms organised before the visit', 'Answers to non-clinical questions, with people handling the rest'],
  },
  {
    name: 'Trades and home service providers',
    pressure: 'Quotes and invoices get written in the evening, after a full day on site.',
    help: ['Enquiry capture while you are on a job', 'Quotes drafted from notes and photos', 'Scheduling, reminders and invoice follow-ups'],
  },
  {
    name: 'Accountants and financial services',
    pressure: 'Deadlines depend on clients sending the right documents in time.',
    help: ['Document collection and automatic chasing', 'Data extracted from receipts and statements for review', 'Draft client updates, checked by your team'],
  },
  {
    name: 'Local service-based businesses',
    pressure: 'One small team covers sales, service and admin all at once.',
    help: ['One place for calls, emails and web enquiries', 'Booking and reminder automation', 'Simple reporting on where work comes from'],
  },
] as const

export const reasons = [
  ['Business-first thinking', 'We start with the problem you want solved. If AI is not the right answer, we will say so.'],
  ['Practical AI implementation', 'Tools are fitted to the systems and habits you already have, then tested in real use.'],
  ['Solutions designed around real business needs', 'What we build reflects how your team works and what your customers ask for.'],
  ['Scalable and responsible AI adoption', 'Start small, keep people in charge of important decisions, and handle data with care as you grow.'],
] as const

export const helpOptions = [
  'Book an AI discovery consultation',
  ...services.map((s) => s.title),
  'My AI opportunity report',
  'Something else',
]

export const industryOptions = [...industries.map((i) => i.name), 'Another type of business']
