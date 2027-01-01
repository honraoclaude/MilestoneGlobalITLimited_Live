import type { Plan } from './plan'

/** Written by us in advance, and always labelled so. Shown when the live AI is switched off or has reached its limit. */
export const examplePlan: Plan = {
  name: 'Pebble & Thyme',
  trade: 'café and bakery',
  building: 'cafe', storeys: 2, props: ['cups', 'flowers'],
  ideas: [
    { spot: 'door', title: 'Answer the phone during the lunch rush', seen: 'You take table bookings by phone between 8am and 4pm.', idea: 'An assistant answers when nobody can. It takes the name, time and number of people, and leaves you a note to confirm.' },
    { spot: 'window', title: 'Collect cake orders properly', seen: 'You ask for three days’ notice on celebration cakes.', idea: 'A short chat on your website asks for the date, size, flavour and allergies. You get one tidy order to price.' },
    { spot: 'upstairs', title: 'Turn supplier invoices into a list', seen: 'You buy from several local suppliers.', idea: 'Photograph each invoice as it arrives. The details go into one spreadsheet, and anything that looks odd is flagged for you.' },
  ],
  keep: 'Allergy questions should go to a person in your kitchen, because a wrong answer could hurt someone.',
}

export type Job = { id: string; label: string; business: string; instruction: string; material: string; example: string }
export const jobs: Job[] = [
  {
    id: 'complaint', label: 'Answer a complaint', business: 'a local bakery', instruction: 'Write a reply to this customer.',
    material: 'Hello. I collected a birthday cake on Saturday and it had the wrong name on it. I only noticed when we lit the candles and my daughter was upset. I paid £45. What are you going to do about it?\nHelen',
    example: `Dear Helen,\n\nI am so sorry. A birthday cake with the wrong name on it is our mistake, and I can imagine how your daughter felt when the candles were lit.\n\nI would like to put this right. Could you tell me the name you ordered under, so I can find out what went wrong here? I will then come back to you with what we can offer.\n\nIf it is easier to talk, ring me on [phone number] and ask for [your name].\n\nPlease tell your daughter happy birthday from all of us.\n\n[your name]\n===\nDecide what you want to offer Helen, such as a refund or a new cake.\nCheck the order to see whether the name was taken down wrongly.`,
  },
  {
    id: 'quote', label: 'Turn notes into a quote', business: 'a bathroom fitter', instruction: 'Turn these site notes into a quote letter I can send.',
    material: 'Mrs Ahmed, upstairs bathroom. rip out old suite. new bath + basin, she is buying them. tile behind bath, about 6 sq m, we supply adhesive + grout. 4 days. wants it done before end of March. price 1,850 inc materials not tiles',
    example: `Dear Mrs Ahmed,\n\nThank you for showing me your upstairs bathroom. Here is my quote.\n\nThe work:\n- Remove the old suite\n- Fit the new bath and basin, which you will supply\n- Tile behind the bath, about 6 square metres\n\nThe price is £1,850. This includes adhesive and grout, but not the tiles, bath or basin.\n\nThe work should take four days. You asked for it to be finished before the end of March, so please let me know soon and I will suggest a start date.\n\nKind regards,\n[your name]\n[phone number]\n===\nSay whether £1,850 includes VAT.\nDecide who takes the old suite away, and whether that costs extra.`,
  },
  {
    id: 'invoice', label: 'Chase a late payment', business: 'a commercial cleaner', instruction: 'Write a short, friendly message to chase this invoice. I don’t want to upset a good customer.',
    material: 'Dan at the gym. Invoice 1042, £480, due six weeks ago. Reminded once, no answer. He has been with us four years and normally pays on time.',
    example: `Hi Dan,\n\nI hope all is well at the gym.\n\nInvoice 1042 for £480 is now six weeks past its due date. You are normally so prompt that I wondered whether it had gone astray, so I have attached another copy.\n\nCould you let me know when it will be paid? If something about it is not right, tell me and we will sort it out.\n\nThanks, Dan.\n\n[your name]\n===\nAttach a copy of invoice 1042 before you send this.\nCheck your bank first, in case the payment has just arrived.`,
  },
  {
    id: 'morning', label: 'Sort a messy morning', business: 'a veterinary practice', instruction: 'Put these messages in order of urgency, and say what to do about each one.',
    material: '- Supplier wants to move Thursday’s delivery to Friday\n- Mr Cole’s dog ate chocolate about an hour ago\n- Someone asking what we charge for puppy jabs\n- Receptionist is off sick tomorrow\n- Mrs Hart says thank you for looking after Biscuit\n- Card machine not working',
    example: `Now\n- Mr Cole’s dog ate chocolate an hour ago: ring him straight away and pass the call to a vet.\n- Card machine not working: ring the provider, and tell reception how to take payment meanwhile.\n\nToday\n- Receptionist off sick tomorrow: find cover before the end of the day.\n- Puppy vaccinations: reply with your price list and offer an appointment.\n- Delivery moving to Friday: check your stock will last, then confirm.\n\nWhen you have a minute\n- Mrs Hart’s thank you for Biscuit: share it with the team.\n===\nA vet must decide what Mr Cole should do. Do not send advice written by an assistant.\nCheck what stock you need before Friday.`,
  },
]
