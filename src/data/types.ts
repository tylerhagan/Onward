/**
 * Domain model for Onward. Everything here is fictional example data:
 * no real patients, hospitals or providers.
 */

export type ISODate = string // YYYY-MM-DD

/** The four agent steps every case moves through. */
export type StepId = 'read' | 'extract' | 'review' | 'send'

export type StepState = 'done' | 'current' | 'blocked' | 'upcoming'

export interface Step {
  id: StepId
  label: string
  state: StepState
  /** Short status line, e.g. "4 of 4 pages" or "3 open". */
  detail: string
}

/**
 * Review state of one extracted field. Shown as words plus colour, never as
 * a confidence percentage.
 * - confident: approve together
 * - check: needs a person, always with a plain reason
 * - missing: not in the letter
 * - onHold: waiting on a source page that failed
 */
export type FieldState = 'confident' | 'check' | 'missing' | 'onHold'

export interface SourceRef {
  page: number
  /** The exact passage in the letter that the value came from. */
  quote: string
  /** What kind of passage it is, e.g. "Ward note", when the letter says. */
  label?: string
}

export interface FieldOption {
  id: string
  label: string
  source?: SourceRef
}

/**
 * What the coordinator decided about a field that needed them.
 * "deferred" is a real decision, not a skip: missing information doesn't mean
 * nothing is needed, so it carries a reminder and still blocks sending.
 */
export type Decision =
  | { kind: 'accepted'; value: string } // took the agent's suggestion
  | { kind: 'chose'; value: string } // picked another candidate
  | { kind: 'edited'; value: string }
  | { kind: 'added'; value: string } // filled a missing field
  | { kind: 'noneNeeded' }
  | { kind: 'deferred'; remindAt: string; note: string }

export interface ExtractedField {
  id: string
  label: string
  state: FieldState
  /** The value the agent extracted. Empty for missing or on-hold fields. */
  value?: string
  /** Plain-language reason, required for every state except confident. */
  reason?: string
  sources: SourceRef[]
  /** Competing candidates, for fields where the letter disagrees with itself. */
  options?: FieldOption[]
  /**
   * The agent's recommendation when it can make one: which option and why.
   * It proposes; the coordinator decides.
   */
  suggestion?: { optionId: string; reason: string }
  decision?: Decision
}

/** What the coordinator is waiting on, from most to least urgent. */
export type CaseStatus =
  | 'atRisk' // no confirmed place covers discharge day (most urgent)
  | 'blocked' // a source page failed
  | 'check' // fields need the coordinator
  | 'agent' // the agent is still reading or extracting
  | 'sent' // waiting on provider replies
  | 'placed' // a provider confirmed

export interface Patient {
  id: string
  /** Shortened name only, e.g. "H. Muster". */
  name: string
  age: number
  ward: string
  department: string
}

export interface Case {
  id: string
  reference: string
  patient: Patient
  aftercare: string
  admittedOn: ISODate
  dischargeOn: ISODate
  status: CaseStatus
  /** One-line summary for lists, e.g. "3 fields to check". */
  summary: string
  steps: Step[]
  fields: ExtractedField[]
  document: {
    name: string
    pages: number
    unreadablePages: number[]
  }
  providers?: {
    contacted: number
    replied: number
    /** Providers the agent matched to this referral; the coordinator picks who receives it. */
    matches: ProviderMatch[]
    /** Offers received. An offer is not a place until it is confirmed. */
    offers: PlacementOffer[]
  }
}

export interface ProviderMatch {
  id: string
  name: string
  distanceKm: number
  /** First day the provider can admit the patient. */
  availableFrom: ISODate
  /** Why the agent matched it, as short phrases, e.g. "wheelchair access". */
  why: string[]
}

export interface PlacementOffer {
  provider: string
  /** First day the provider can admit the patient. */
  admitOn: ISODate
  confirmed: boolean
}

export interface AgentEvent {
  id: string
  at: string // HH:MM
  caseId: string
  text: string
}
