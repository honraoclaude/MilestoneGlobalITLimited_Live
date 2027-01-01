/** The made-up businesses a visitor can ring. Nothing here describes a real company. */
export type Turn = { who: 'caller' | 'desk'; text: string }
export type Slip = { name: string; about: string; when: string; next: string }
export type Shop = { id: string; name: string; trade: string; greeting: string; tryAsking: string[]; facts: string; example: { turns: Turn[]; slip: Slip } }

export const MAX_CALLER_TURNS = 10

export const shops: Shop[] = [
  {
    id: 'cafe', name: 'Pebble & Thyme', trade: 'café and bakery',
    greeting: 'Hello, Pebble and Thyme. I’m the café’s AI assistant. What can I do for you?',
    tryAsking: ['Have you got a table for four on Saturday morning?', 'Do you make birthday cakes?', 'Is there anything for a coeliac?'],
    facts: `Café and bakery. Open 8am to 4pm, Tuesday to Sunday. Closed Mondays. 24 seats, dogs welcome, step-free entrance.
Tables: bookings for 2 to 8 people. Weekend mornings are busiest. Needs a name, number of people, day and time.
Food: breakfasts, soup, toasties, cakes. Vegan choices daily. Some cakes are made without gluten, but flour is used in the same kitchen, so it is not suitable for coeliacs.
Celebration cakes: made to order, three days' notice. The baker rings back with a price.`,
    example: {
      turns: [
        { who: 'caller', text: 'Hi, I need a birthday cake for Friday. It’s for my mum.' },
        { who: 'desk', text: 'Lovely. We need three days’ notice, so Friday works. What flavour does she like, and how many people is it for?' },
        { who: 'caller', text: 'Lemon, for about twelve. I’m Priya.' },
        { who: 'desk', text: 'Thank you, Priya. A lemon cake for twelve, for Friday. Our baker will ring you back with a price before anything is confirmed.' },
      ],
      slip: { name: 'Priya', about: 'Lemon birthday cake for 12, for their mum', when: 'Friday', next: 'Baker to ring back with a price' },
    },
  },
  {
    id: 'plumber', name: 'Hobnail Plumbing', trade: 'plumber',
    greeting: 'Hobnail Plumbing, hello. You’ve reached the AI assistant, because both of us are under a sink. What’s happened?',
    tryAsking: ['My boiler has lost pressure.', 'There’s water coming through the ceiling!', 'How much is it to fit a new tap?'],
    facts: `Two plumbers covering one town and nearby villages. Office hours 8am to 6pm, Monday to Friday. Emergencies are looked at every day until 9pm.
Jobs: leaks, taps, toilets, radiators, boilers, bathrooms. Needs a name, postcode, what is wrong and whether water is still running.
Prices: a plumber confirms every price after hearing the details. Do not give a figure.
Urgent leak: first ask the caller to turn off the water at the stopcock if they safely can, usually under the kitchen sink, and keep clear of wet electrics. Mark it urgent.
Smell of gas: tell them to leave the building, not touch switches, and ring the National Gas Emergency Service on 0800 111 999 straight away.`,
    example: {
      turns: [
        { who: 'caller', text: 'There’s water coming through my kitchen ceiling!' },
        { who: 'desk', text: 'Right, first things first. If you can do it safely, turn off the stopcock, usually under the sink, and keep clear of any wet electrics. What’s your name and postcode?' },
        { who: 'caller', text: 'It’s Tom. It’s off now. I’m near the station.' },
        { who: 'desk', text: 'Well done, Tom. I’ve marked this as urgent, and a plumber will ring you to confirm when they can come. Have your full postcode ready.' },
      ],
      slip: { name: 'Tom', about: 'Leak through kitchen ceiling, water now off', when: 'Urgent, today', next: 'Ring back now, still need the full postcode' },
    },
  },
  {
    id: 'lettings', name: 'Lantern Row Lettings', trade: 'estate agent',
    greeting: 'Good day, Lantern Row Lettings. I’m the office’s AI assistant. How can I help?',
    tryAsking: ['Is the two-bed flat still available?', 'Can I book a viewing for Thursday?', 'My heating has stopped working.'],
    facts: `Lettings and sales office. Open 9am to 5.30pm, Monday to Friday, and 10am to 2pm on Saturday.
To let now: a two-bedroom first-floor flat near the park, unfurnished, available from the first of next month, cats considered; a three-bedroom terraced house by the primary school, available now, driveway for one car.
Rent figures: an agent confirms these. Do not give a figure.
Viewings: weekdays 10am to 5pm, Saturday 10am to 1pm. Needs a name, which property, and two times that suit.
Tenant repairs: take the name, the address and what is wrong. No heating, no hot water or a leak is urgent.`,
    example: {
      turns: [
        { who: 'caller', text: 'Is the two-bed flat still going? I’ve got a cat.' },
        { who: 'desk', text: 'It is, and cats are considered. It’s on the first floor near the park, and free from the first of next month. Would you like to see it?' },
        { who: 'caller', text: 'Yes please. Thursday after four, or Saturday morning. I’m Sam.' },
        { who: 'desk', text: 'Thank you, Sam. I’ve noted both times. An agent will confirm which one works.' },
      ],
      slip: { name: 'Sam', about: 'Viewing of the two-bed flat, has a cat', when: 'Thursday after 4, or Saturday morning', next: 'Agent to confirm the viewing time' },
    },
  },
]
