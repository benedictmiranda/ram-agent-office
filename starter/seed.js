// What the office starts with the first time it opens.
const topic = (n, line, title) => ({ id: `topic-start-${n}`, title, line, from: 'start', gone: false });
const idea = (n, title, purpose) => ({
  id: `idea-start-${n}`, title, purpose, steps: [], state: 'list', tryNote: null, version: 0, from: 'start', createdAt: null, decidedAt: null,
});

export const seed = () => ({
  settings: {
    nightly: 3,
    routines: { marketing: true, prototypes: true, manager: true },
    limits: { five: 60, week: 80 },
    models: { marketing: 'sonnet', prototypes: 'sonnet', manager: 'haiku' },
    factsApproved: null,
    startWithWindows: false,
  },
  usage: { five: null, week: null, readAt: null },
  routines: { marketing: null, prototypes: null, manager: null, skipped: [] },
  topics: [
    topic(1, 'iot', 'AquaLert: gabi na, tumataas ang tubig'),
    topic(2, 'farming', 'Mushroom humidifier: isang greenhouse, tatlong mode'),
    topic(3, 'network', 'Bakit mabagal ang Wi-Fi sa opisina?'),
    topic(4, 'capstone', 'Capstone: paano pumili ng tamang sensor'),
    topic(5, 'farming', 'Soil sensor sa bukid'),
    topic(6, 'iot', 'FreshSense: sariwa pa ba ang isda?'),
  ],
  drafts: [],
  ideas: [
    idea(1, 'Wi-Fi checker', 'Customers answer a few questions about their place and see how many access points they may need, then message RAM.'),
    idea(2, 'Booking page for CCTV site visits', 'Customers pick a day and describe their place, so RAM arrives ready.'),
    idea(3, 'Price list that updates from a spreadsheet', 'The owner edits a spreadsheet, and the price list page shows the new prices.'),
  ],
  jobs: [],
  questions: [],
  answers: [],
  reports: [],
  results: [],
  // Real views from the owner's page notes, read off the Facebook Reels tab on 6 December 2026.
  reels: {
    asOf: '2026-12-06',
    source: 'notes',
    items: [
      { title: 'Smart drying rack app', plays: 4300 },
      { title: 'Soil sensor in a banana farm', plays: 3600 },
      { title: 'Lab workbench', plays: 3400 },
      { title: 'Network time recorder', plays: 3000 },
      { title: 'Greenhouse robot', plays: 2800 },
      { title: 'Phone app', plays: 2000 },
    ],
    range: { title: 'Six polished ads', low: 141, high: 359 },
  },
  // posts: what the office has seen on the page. unsure: posts the owner still has to match. The key itself is never in here.
  facebook: { state: 'off', page: null, pages: [], posts: [], unsure: [], checkedAt: null, why: null },
});
