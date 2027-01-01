import { industries, industryOptions, services } from './content'

export const questions = [
  { id: 'business', ask: 'What type of business do you operate?', options: industryOptions },
  {
    id: 'challenge',
    ask: 'What is your biggest operational challenge?',
    options: [
      'Keeping up with customer enquiries',
      'Too much paperwork and data entry',
      'Winning and following up new business',
      'Systems that do not talk to each other',
      'Not having a clear picture of performance',
    ],
  },
  {
    id: 'time',
    ask: 'How much time does your team spend on repetitive tasks?',
    options: ['Very little', 'A few hours a week', 'Around a day a week', 'Several days a week', 'I am not sure'],
  },
  {
    id: 'usage',
    ask: 'Do you currently use AI?',
    options: ['Not yet', 'We have tried tools like chatbots or writing assistants', 'Some of the team use it regularly', 'It is built into how we work'],
  },
  {
    id: 'goal',
    ask: 'What would you most like to improve?',
    options: ['Customer response times', 'Time spent on admin', 'Sales and enquiries', 'Quality of decisions', 'Room to grow without adding workload'],
  },
] as const

export type Answers = number[] // chosen option index per question

const byChallenge = [
  { automate: 'Sorting and answering routine customer enquiries', apply: 'AI customer support assistant', service: 2, look: 'Which ten questions customers ask most often, and where the answers are kept' },
  { automate: 'Reading, filing and re-keying documents', apply: 'Document processing with a person checking the results', service: 1, look: 'Which documents arrive in the same format every week' },
  { automate: 'First replies and follow-ups on new leads', apply: 'Lead qualification agent', service: 2, look: 'How long new enquiries wait for a first reply, and how many are never followed up' },
  { automate: 'Copying information between systems', apply: 'Business system integration', service: 1, look: 'Which details are typed in more than once, and into which systems' },
  { automate: 'Assembling regular reports', apply: 'AI-assisted reporting and a live dashboard', service: 4, look: 'Which three figures would change what you do next week' },
]

const byGoal = [
  { automate: 'Acknowledgements, updates and appointment reminders', apply: 'Intelligent enquiry management', service: 3 },
  { automate: 'Recurring admin such as scheduling and invoice chasing', apply: 'Workflow automation', service: 1 },
  { automate: 'Follow-ups after quotes, visits and purchases', apply: 'Automated, personalised customer follow-ups', service: 3 },
  { automate: 'Gathering the figures behind everyday decisions', apply: 'Decision-support tools built on your own data', service: 4 },
  { automate: 'Handovers between people, tools and stages of a job', apply: 'Intelligent task management', service: 1 },
]

const byTime = [
  'Whether there is a better use for AI than saving time, such as service quality or insight',
  'Which single weekly task would be the easiest to hand over first',
  'Which tasks fill that day, and which of them follow the same steps every time',
  'Where those days go, by keeping a simple log for two weeks',
  'Where the time goes, by asking each person to note repetitive tasks for a week',
]

const byUsage = [
  'Choose one low-risk process for a small trial, so the team can learn on something that is easy to undo.',
  'Review what worked and what did not in the tools you tried, then pick one process to do properly.',
  'Agree simple house rules on data, checking and approved tools, then share what already works across the team.',
  'Look at how your existing AI tools connect, who checks their output and where they could do more.',
]

export function buildReport(a: Answers) {
  const industry = industries[a[0]] // undefined for "another type of business"
  const c = byChallenge[a[1]], g = byGoal[a[4]]
  const unique = (list: string[]) => [...new Set(list)]
  return {
    business: industryOptions[a[0]],
    automation: unique([c.automate, g.automate, ...(industry ? [industry.help[2]] : [])]),
    applications: unique([c.apply, g.apply, ...(industry ? [industry.help[0]] : ['Internal knowledge assistant for your team'])]),
    investigate: [c.look, byTime[a[2]], 'What customer or personal data is involved, and how it must be protected'],
    next: [
      byUsage[a[3]],
      `Read about ${services[c.service].title}, the closest match to your main challenge.`,
      'Talk it through with us, and we can check these ideas against how your business actually works.',
    ],
    service: services[c.service],
  }
}

export function reportMessage(a: Answers) {
  const answers = questions.map((q, i) => `${q.ask} ${q.options[a[i]]}`).join('\n')
  return `I completed the AI opportunity assessment and would like to talk about a roadmap.\n\n${answers}`
}
