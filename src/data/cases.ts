import { proseDate, shortDate } from '../lib/dates'
import { wagnerPlacement } from './placement'
import type { AgentLogEntry, Case, ExtractedField, Step } from './types'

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

const plannedDischarge = { page: 1, quote: 'Entlassung geplant am 19.12.2026', label: 'Discharge plan' }
const laterDischarge = {
  page: 3,
  quote: 'Nach Rücksprache mit der Tochter: Entlassung am 22.12.2026',
  label: 'Note',
}
const wardMobility = { page: 1, quote: 'Mobilisation am Rollator mit Unterstützung', label: 'Ward note' }
const physioMobility = { page: 2, quote: 'Kurze Strecken selbstständig am Rollator', label: 'Physio note' }

const musterFields: ExtractedField[] = [
  {
    id: 'discharge-date',
    label: 'Discharge date',
    state: 'check',
    reason: `Two dates found. Page 1 plans ${proseDate('2026-12-19')}; a later note on page 3 says ${proseDate('2026-12-22')}.`,
    suggestion: {
      optionId: '2026-12-22',
      reason: "A later note on page 3 records a new plan agreed with the patient's daughter.",
    },
    sources: [plannedDischarge, laterDischarge],
    options: [
      { id: '2026-12-19', label: '19.12.2026', source: plannedDischarge },
      { id: '2026-12-22', label: '22.12.2026', source: laterDischarge },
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
    sources: [wardMobility, physioMobility],
    options: [
      {
        id: 'assisted',
        label: 'With assistance',
        source: wardMobility,
      },
      {
        id: 'independent-short',
        label: 'Independent, short distances',
        source: physioMobility,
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
    `Pertrochanteric femur fracture, left · surgery ${shortDate('2026-12-09')}`,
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
  confident('wound', 'Wound care', `Staples out on ${shortDate('2026-12-23')}`, 2, 'Klammerentfernung am 23.12.2026'),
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
      `Page 1 says ${proseDate('2026-12-18')}. A change could be on page 3.`,
      'Page 2 found. Page 3 usually has the physio update.',
      'Usually on page 3. Not found elsewhere.',
      'Page 4 lists 7 items. Changes may be on page 3.',
    ][i],
    sources: [],
  })),
  confident('diagnosis', 'Diagnosis', 'Distal radius fracture, right', 1, 'Distale Radiusfraktur rechts'),
  confident('aftercare', 'Aftercare type', 'Nursing home, long-term', 1, 'Vollstationäre Pflege empfohlen'),
  confident('care-level', 'Care level', 'Pflegegrad 4', 2, 'Pflegegrad 4'),
  confident(
    'cast',
    'Cast care',
    `Forearm cast for 6 weeks, check on ${shortDate('2026-12-22')}`,
    2,
    'Unterarmgips für 6 Wochen, Kontrolle am 22.12.',
  ),
  confident('pain', 'Pain relief', 'Metamizole 500 mg as needed', 4, 'Metamizol 500 mg bei Bedarf'),
  confident('cognition', 'Cognition', 'Mild dementia, oriented to person', 2, 'Leichte Demenz, zur Person orientiert'),
  confident('continence', 'Continence', 'Continent', 2, 'Kontinent'),
  confident('insurance', 'Insurance', 'Statutory', 1, 'Versicherung: gesetzlich'),
  confident('diet', 'Diet', 'Soft food, diabetic', 4, 'Kost: weich, diabetesgerecht'),
  confident('allergies', 'Allergies', 'Penicillin', 1, 'Allergie: Penicillin'),
]

/** Demo only: page 3 read on a retry. The held fields come back as ordinary decisions, each with its source. */
const schmidtPage3 = {
  dischargeConfirmed: { page: 3, quote: 'Entlassung wie geplant am 18.12.2026', label: 'Discharge plan' },
  walkingFrame: { page: 2, quote: 'Mobil mit Rollator, Begleitung empfohlen', label: 'Ward note' },
  walkingStick: { page: 3, quote: 'Physiotherapie: kurze Strecken mit Gehstock selbstständig', label: 'Physio note' },
  ramiprilListed: { page: 4, quote: 'Ramipril 5 mg 1x täglich', label: 'Medication list' },
  ramiprilPaused: { page: 3, quote: 'Ramipril pausiert wegen niedrigem Blutdruck', label: 'Note' },
}

const schmidtReread: ExtractedField[] = [
  {
    id: 'discharge-date',
    label: 'Discharge date',
    state: 'confident',
    value: '18.12.2026',
    sources: [schmidtPage3.dischargeConfirmed],
  },
  {
    id: 'mobility',
    label: 'Mobility',
    state: 'check',
    reason: 'Walking frame with someone nearby on page 2, a walking stick alone on page 3.',
    suggestion: {
      optionId: 'stick',
      reason: 'The physio note on page 3 is newer than the ward note on page 2.',
    },
    sources: [schmidtPage3.walkingFrame, schmidtPage3.walkingStick],
    options: [
      { id: 'frame', label: 'Walking frame, with someone nearby', source: schmidtPage3.walkingFrame },
      { id: 'stick', label: 'Walking stick, short distances alone', source: schmidtPage3.walkingStick },
    ],
  },
  {
    id: 'contacts',
    label: 'Care contacts',
    state: 'missing',
    reason: "Page 3 is readable now but names no contact person. That doesn't mean there is none.",
    sources: [],
  },
  {
    id: 'medication-changes',
    label: 'Medication changes',
    state: 'check',
    reason: 'Page 4 lists ramipril; a note on page 3 says it is paused.',
    suggestion: {
      optionId: 'paused',
      reason: 'The note on page 3 gives a reason and is dated after the list.',
    },
    sources: [schmidtPage3.ramiprilListed, schmidtPage3.ramiprilPaused],
    options: [
      { id: 'continue', label: 'Continue ramipril 5 mg daily', source: schmidtPage3.ramiprilListed },
      { id: 'paused', label: 'Ramipril paused, low blood pressure', source: schmidtPage3.ramiprilPaused },
    ],
  },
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
    providers: {
      contacted: 0,
      replied: 0,
      matches: [
        {
          id: 'rehaklinik-am-see',
          name: 'Rehaklinik am See',
          distanceKm: 12,
          availableFrom: '2026-12-22',
          why: ['Geriatric rehab', 'wheelchair access'],
        },
        {
          id: 'geriatriezentrum-nord',
          name: 'Geriatriezentrum Nord',
          distanceKm: 18,
          availableFrom: '2026-12-21',
          why: ['Geriatric rehab', 'takes Pflegegrad 3'],
        },
        {
          id: 'reha-lindenhof',
          name: 'Reha Lindenhof',
          distanceKm: 26,
          availableFrom: '2026-12-22',
          why: ['Geriatric rehab'],
        },
        {
          id: 'klinik-waldblick',
          name: 'Klinik Waldblick',
          distanceKm: 24,
          availableFrom: '2026-12-23',
          why: ['Geriatric rehab'],
        },
      ],
      offers: [],
    },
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
    document: {
      name: 'Entlassbrief.pdf',
      pages: 4,
      unreadablePages: [3],
      unreadableReason: 'Low-quality fax scan. Too faint to extract anything safely.',
      reread: { page: 3, fields: schmidtReread },
    },
    providers: {
      contacted: 0,
      replied: 0,
      matches: [
        {
          id: 'pflegeheim-am-park',
          name: 'Pflegeheim am Park',
          distanceKm: 6,
          availableFrom: '2026-12-18',
          why: ['Nursing home', 'takes Pflegegrad 4'],
        },
        {
          id: 'haus-sonnenhang',
          name: 'Haus Sonnenhang',
          distanceKm: 14,
          availableFrom: '2026-12-17',
          why: ['Nursing home', 'long-term places'],
        },
        {
          id: 'seniorenstift-muehlbach',
          name: 'Seniorenstift Mühlbach',
          distanceKm: 22,
          availableFrom: '2026-12-21',
          why: ['Nursing home'],
        },
      ],
      offers: [],
    },
  },
  {
    id: 'wagner',
    reference: '2026-11733',
    patient: { id: 'p-mw', name: 'M. Wagner', age: 71, ward: '4B', department: 'Cardiology' },
    aftercare: 'Cardiac rehab',
    admittedOn: '2026-12-08',
    dischargeOn: '2026-12-17',
    status: 'atRisk',
    summary: `Offer ${shortDate('2026-12-19')} · 2-day gap`,
    steps: steps('done', '3 of 3 pages', 'done', '12 fields', 'done', 'Approved', 'done', 'Sent to 5'),
    fields: [],
    document: { name: 'Entlassbrief.pdf', pages: 3, unreadablePages: [] },
    providers: {
      contacted: 5,
      replied: 2,
      matches: [
        {
          id: 'herzreha-ost',
          name: 'Herzreha Ost',
          distanceKm: 21,
          availableFrom: '2026-12-19',
          why: ['Cardiac rehab'],
        },
        {
          id: 'rehazentrum-elbufer',
          name: 'Rehazentrum Elbufer',
          distanceKm: 17,
          availableFrom: '2026-12-21',
          why: ['Cardiac rehab'],
        },
        {
          id: 'reha-lindenhof',
          name: 'Reha Lindenhof',
          distanceKm: 26,
          availableFrom: '2026-12-20',
          why: ['Cardiac rehab'],
        },
        {
          id: 'kardioreha-bergblick',
          name: 'Kardioreha Bergblick',
          distanceKm: 28,
          availableFrom: '2026-12-22',
          why: ['Cardiac rehab'],
        },
        {
          id: 'klinik-talblick',
          name: 'Klinik Talblick',
          distanceKm: 29,
          availableFrom: '2027-01-04',
          why: ['Cardiac rehab'],
        },
      ],
      offers: [{ provider: 'Herzreha Ost', admitOn: '2026-12-19', confirmed: false }],
    },
    placement: wagnerPlacement,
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
    providers: {
      contacted: 0,
      replied: 0,
      matches: [
        {
          id: 'pflegedienst-mitte',
          name: 'Pflegedienst Mitte',
          distanceKm: 3,
          availableFrom: '2026-12-19',
          why: ['Outpatient care', 'daily visits'],
        },
        {
          id: 'ambulante-pflege-nordstadt',
          name: 'Ambulante Pflege Nordstadt',
          distanceKm: 5,
          availableFrom: '2026-12-18',
          why: ['Outpatient care'],
        },
      ],
      offers: [],
    },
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
      matches: [
        {
          id: 'kurzzeitpflege-lindenallee',
          name: 'Kurzzeitpflege Lindenallee',
          distanceKm: 9,
          availableFrom: '2026-12-20',
          why: ['Short-term care'],
        },
        {
          id: 'haus-am-weiher',
          name: 'Haus am Weiher',
          distanceKm: 11,
          availableFrom: '2026-12-22',
          why: ['Short-term care'],
        },
        {
          id: 'kurzzeitpflege-st-anna',
          name: 'Kurzzeitpflege St. Anna',
          distanceKm: 15,
          availableFrom: '2026-12-20',
          why: ['Short-term care'],
        },
        {
          id: 'pflegezentrum-ost',
          name: 'Pflegezentrum Ost',
          distanceKm: 19,
          availableFrom: '2026-12-21',
          why: ['Short-term care'],
        },
      ],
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
    providers: {
      contacted: 0,
      replied: 0,
      matches: [
        {
          id: 'pflegedienst-mitte',
          name: 'Pflegedienst Mitte',
          distanceKm: 4,
          availableFrom: '2026-12-23',
          why: ['Home care', 'visits twice a day'],
        },
        {
          id: 'haeusliche-pflege-sued',
          name: 'Häusliche Pflege Süd',
          distanceKm: 7,
          availableFrom: '2026-12-22',
          why: ['Home care'],
        },
      ],
      offers: [],
    },
  },
]

/** The agent's work so far today, newest first. Every entry names the action it took (see AGENT_PERMISSIONS). */
export const agentEvents: AgentLogEntry[] = [
  {
    id: 'e12',
    at: '14:05',
    caseId: 'wagner',
    actor: 'Agent',
    action: 'Draft referrals and questions',
    text: 'Ranked 4 options for M. Wagner. It waits for your decision.',
  },
  {
    id: 'e11',
    at: '14:04',
    caseId: 'wagner',
    actor: 'Agent',
    action: 'Search providers within 30 km',
    text: 'Checked 12 providers within 30 km for M. Wagner: 2 can cover discharge day.',
  },
  {
    id: 'e10',
    at: '14:04',
    caseId: 'wagner',
    actor: 'Agent',
    action: 'Watch for changes',
    text: 'Flagged M. Wagner: the only offer starts 2 days after discharge.',
  },
  {
    id: 'e9',
    at: '14:02',
    caseId: 'muster',
    actor: 'Agent',
    action: 'Extract and check fields',
    text: "Extracted 14 fields from H. Muster's letter. 3 need you.",
  },
  {
    id: 'e8',
    at: '14:01',
    caseId: 'yilmaz',
    actor: 'Agent',
    action: 'Read discharge letters',
    text: "Started reading K. Yilmaz's letter, page 2 of 3.",
  },
  {
    id: 'e7',
    at: '13:58',
    caseId: 'becker',
    actor: 'Agent',
    action: 'Extract and check fields',
    text: "Started extracting fields from L. Becker's letter.",
  },
  {
    id: 'e6',
    at: '13:55',
    caseId: 'schmidt',
    actor: 'Agent',
    action: 'Read discharge letters',
    text: "Could not read page 3 of E. Schmidt's letter. Paused the 4 fields that depend on it.",
  },
  {
    id: 'e5',
    at: '13:48',
    caseId: 'muster',
    actor: 'Agent',
    action: 'Read discharge letters',
    text: "Read all 4 pages of H. Muster's letter.",
  },
  {
    id: 'e4',
    at: '13:40',
    caseId: 'wagner',
    actor: 'Agent',
    action: 'Watch for changes',
    text: `Logged an offer for M. Wagner from Herzreha Ost, starting ${proseDate('2026-12-19')}.`,
  },
  {
    id: 'e3',
    at: '13:12',
    caseId: 'nowak',
    actor: 'Agent',
    action: 'Accept or decline an offer',
    text: "Accepted R. Nowak's short-term care place. You approved.",
  },
  {
    id: 'e2',
    at: '10:20',
    caseId: 'wagner',
    actor: 'Agent',
    action: 'Send a referral',
    text: "Sent M. Wagner's referral to 5 providers. You approved.",
  },
  {
    id: 'e1',
    at: '09:15',
    caseId: 'nowak',
    actor: 'Agent',
    action: 'Send a referral',
    text: "Sent R. Nowak's referral to 4 providers. You approved.",
  },
]
