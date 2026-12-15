import type { AgentEvent, Case, ExtractedField, Step } from './types'

/**
 * Fictional example data. The "current time" in the prototype is fixed to
 * Tuesday 15 December 2026, 14:06, so the timeline and "leaves in" maths stay
 * stable in screenshots and tests.
 */
export const NOW = new Date('2026-12-15T14:06:00')

const steps = (
  read: Step['state'],
  readDetail: string,
  extract: Step['state'],
  extractDetail: string,
  review: Step['state'],
  reviewDetail: string,
  send: Step['state'] = 'upcoming',
  sendDetail = 'After you approve',
): Step[] => [
  { id: 'read', label: 'Read letter', state: read, detail: readDetail },
  { id: 'extract', label: 'Extract fields', state: extract, detail: extractDetail },
  { id: 'review', label: 'Your review', state: review, detail: reviewDetail },
  { id: 'send', label: 'Send referral', state: send, detail: sendDetail },
]

const confident = (id: string, label: string, value: string, page: number, quote: string): ExtractedField => ({
  id,
  label,
  state: 'confident',
  value,
  sources: [{ page, quote }],
})

const musterFields: ExtractedField[] = [
  {
    id: 'discharge-date',
    label: 'Discharge date',
    state: 'check',
    reason: 'Two dates found. Page 1 plans 19.12; a later note on page 3 says 22.12.',
    suggestion: {
      optionId: '2026-12-22',
      reason: "A later note on page 3 records a new plan agreed with the patient's daughter.",
    },
    sources: [
      { page: 1, quote: 'Entlassung geplant am 19.12.2026' },
      { page: 3, quote: 'Nach Rücksprache mit der Tochter: Entlassung am 22.12.2026' },
    ],
    options: [
      { id: '2026-12-19', label: '19.12.2026', source: { page: 1, quote: 'Entlassung geplant am 19.12.2026' } },
      {
        id: '2026-12-22',
        label: '22.12.2026',
        source: { page: 3, quote: 'Nach Rücksprache mit der Tochter: Entlassung am 22.12.2026' },
      },
    ],
  },
  {
    id: 'mobility',
    label: 'Mobility',
    state: 'check',
    value: 'Rollator, with assistance',
    reason: 'With assistance on page 1, independent for short distances on page 2.',
    suggestion: {
      optionId: 'independent-short',
      reason: 'The physio note on page 2 is two days newer than the ward note on page 1.',
    },
    sources: [
      { page: 1, quote: 'Mobilisation am Rollator mit Unterstützung' },
      { page: 2, quote: 'Kurze Strecken selbstständig am Rollator' },
    ],
    options: [
      {
        id: 'assisted',
        label: 'With assistance',
        source: { page: 1, quote: 'Mobilisation am Rollator mit Unterstützung' },
      },
      {
        id: 'independent-short',
        label: 'Independent, short distances',
        source: { page: 2, quote: 'Kurze Strecken selbstständig am Rollator' },
      },
    ],
  },
  {
    id: 'equipment',
    label: 'Equipment needs',
    state: 'missing',
    reason: "Not in the letter. That doesn't mean none is needed.",
    sources: [],
  },
  confident(
    'diagnosis',
    'Diagnosis',
    'Pertrochanteric femur fracture, left · surgery 09.12.',
    1,
    'Diagnose: Pertrochantäre Femurfraktur links, OP am 09.12.2026',
  ),
  confident(
    'aftercare',
    'Aftercare type',
    'Geriatric rehabilitation',
    1,
    'Weiterbehandlung: geriatrische Rehabilitation empfohlen',
  ),
  confident('care-level', 'Care level', 'Pflegegrad 3', 2, 'Pflegegrad 3 seit 03/2025'),
  confident('weight-bearing', 'Weight bearing', 'Full weight bearing allowed', 2, 'Vollbelastung erlaubt'),
  confident('wound', 'Wound care', 'Staples out on 23.12.', 2, 'Klammerentfernung am 23.12.2026'),
  confident('medication', 'Medication', '7 items, see page 4', 4, 'Medikation bei Entlassung (7 Positionen)'),
  confident(
    'anticoagulation',
    'Anticoagulation',
    'Enoxaparin 40 mg daily for 5 weeks',
    4,
    'Enoxaparin 40 mg s.c. 1x täglich für 5 Wochen',
  ),
  confident('cognition', 'Cognition', 'Oriented, no known dementia', 2, 'Patientin zeitlich und örtlich orientiert'),
  confident('continence', 'Continence', 'Continent', 2, 'Kontinent'),
  confident('insurance', 'Insurance', 'Statutory', 1, 'Versicherung: gesetzlich'),
  confident('contact', 'Contact person', 'Daughter, legal guardian', 3, 'Ansprechpartnerin: Tochter (Betreuerin)'),
]

const schmidtFields: ExtractedField[] = [
  ...['Discharge date', 'Mobility', 'Care contacts', 'Medication changes'].map((label, i): ExtractedField => ({
    id: ['discharge-date', 'mobility', 'contacts', 'medication-changes'][i] ?? label,
    label,
    state: 'onHold',
    reason: [
      'Page 1 says 18.12. A change could be on page 3.',
      'Page 2 found. Page 3 usually has the physio update.',
      'Usually on page 3. Not found elsewhere.',
      'Page 4 lists 7 items. Changes may be on page 3.',
    ][i],
    sources: [],
  })),
  confident('diagnosis', 'Diagnosis', 'Distal radius fracture, right', 1, 'Distale Radiusfraktur rechts'),
  confident('aftercare', 'Aftercare type', 'Nursing home, long-term', 1, 'Vollstationäre Pflege empfohlen'),
  confident('care-level', 'Care level', 'Pflegegrad 4', 2, 'Pflegegrad 4'),
]

export const cases: Case[] = [
  {
    id: 'muster',
    reference: '2026-11847',
    patient: { id: 'p-hm', name: 'H. Muster', age: 78, ward: '4B', department: 'Trauma surgery' },
    aftercare: 'Geriatric rehab',
    admittedOn: '2026-12-06',
    dischargeOn: '2026-12-22',
    status: 'check',
    summary: '3 fields to check',
    steps: steps('done', '4 of 4 pages', 'done', '14 fields', 'current', '3 decisions'),
    fields: musterFields,
    document: { name: 'Entlassbrief.pdf', pages: 4, unreadablePages: [] },
    providers: { contacted: 0, replied: 0, matching: 14, offers: [] },
  },
  {
    id: 'schmidt',
    reference: '2026-11902',
    patient: { id: 'p-es', name: 'E. Schmidt', age: 84, ward: '4B', department: 'Trauma surgery' },
    aftercare: 'Nursing home',
    admittedOn: '2026-12-10',
    dischargeOn: '2026-12-18',
    status: 'blocked',
    summary: 'Page 3 unreadable',
    steps: steps('blocked', '3 of 4 pages', 'done', '10 found · 4 paused', 'upcoming', 'Waiting'),
    fields: schmidtFields,
    document: { name: 'Entlassbrief.pdf', pages: 4, unreadablePages: [3] },
    providers: { contacted: 0, replied: 0, matching: 9, offers: [] },
  },
  {
    id: 'wagner',
    reference: '2026-11733',
    patient: { id: 'p-mw', name: 'M. Wagner', age: 71, ward: '4B', department: 'Cardiology' },
    aftercare: 'Cardiac rehab',
    admittedOn: '2026-12-08',
    dischargeOn: '2026-12-17',
    status: 'atRisk',
    summary: 'Offer 19.12 · 2-day gap',
    steps: steps('done', '3 of 3 pages', 'done', '12 fields', 'done', 'Approved', 'done', 'Sent to 5'),
    fields: [],
    document: { name: 'Entlassbrief.pdf', pages: 3, unreadablePages: [] },
    providers: {
      contacted: 5,
      replied: 2,
      matching: 5,
      offers: [{ provider: 'Herzreha Ost (example)', admitOn: '2026-12-19', confirmed: false }],
    },
  },
  {
    id: 'yilmaz',
    reference: '2026-11951',
    patient: { id: 'p-ky', name: 'K. Yilmaz', age: 67, ward: '4B', department: 'Internal medicine' },
    aftercare: 'Outpatient care',
    admittedOn: '2026-12-12',
    dischargeOn: '2026-12-19',
    status: 'agent',
    summary: 'Agent reading page 2',
    steps: steps('current', '2 of 3 pages', 'upcoming', 'Waiting', 'upcoming', 'Waiting'),
    fields: [],
    document: { name: 'Entlassbrief.pdf', pages: 3, unreadablePages: [] },
  },
  {
    id: 'nowak',
    reference: '2026-11760',
    patient: { id: 'p-rn', name: 'R. Nowak', age: 90, ward: '4B', department: 'Trauma surgery' },
    aftercare: 'Short-term care',
    admittedOn: '2026-12-11',
    dischargeOn: '2026-12-20',
    status: 'placed',
    summary: 'Place confirmed',
    steps: steps('done', '2 of 2 pages', 'done', '11 fields', 'done', 'Approved', 'done', 'Placed'),
    fields: [],
    document: { name: 'Entlassbrief.pdf', pages: 2, unreadablePages: [] },
    providers: {
      contacted: 4,
      replied: 4,
      matching: 4,
      offers: [{ provider: 'Short-term care home (example)', admitOn: '2026-12-20', confirmed: true }],
    },
  },
  {
    id: 'becker',
    reference: '2026-11988',
    patient: { id: 'p-lb', name: 'L. Becker', age: 59, ward: '4B', department: 'Orthopaedics' },
    aftercare: 'Home care',
    admittedOn: '2026-12-14',
    dischargeOn: '2026-12-23',
    status: 'agent',
    summary: 'Agent extracting',
    steps: steps('done', '3 of 3 pages', 'current', 'Extracting', 'upcoming', 'Waiting'),
    fields: [],
    document: { name: 'Entlassbrief.pdf', pages: 3, unreadablePages: [] },
  },
]

export const agentEvents: AgentEvent[] = [
  { id: 'e6', at: '14:04', caseId: 'wagner', text: 'Flagged M. Wagner: the only offer starts 2 days after discharge.' },
  { id: 'e5', at: '14:02', caseId: 'muster', text: "Extracted 14 fields from H. Muster's letter. 3 need you." },
  { id: 'e4', at: '13:55', caseId: 'schmidt', text: "Page 3 of E. Schmidt's letter is unreadable. 4 fields paused." },
  {
    id: 'e3',
    at: '13:40',
    caseId: 'wagner',
    text: 'A rehab clinic offered M. Wagner a place from 19.12.',
  },
  { id: 'e2', at: '13:12', caseId: 'nowak', text: 'R. Nowak placed in short-term care. You confirmed.' },
]
