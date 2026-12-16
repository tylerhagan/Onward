/**
 * Domain model for Onward. Everything here is fictional example data:
 * no real patients, hospitals or providers.
 */

import type { AgentAction } from '../lib/permissions'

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
/** Why the coordinator went against the agent's suggestion. Optional, one tap, never blocks. */
export type OverrideReason = 'Newer info by phone' | 'Ward told me' | 'Suggestion misread the letter' | 'Other'

export type Decision =
  | { kind: 'accepted'; value: string } // took the agent's suggestion
  | { kind: 'chose'; value: string; reason?: OverrideReason } // picked another candidate
  | { kind: 'edited'; value: string; reason?: OverrideReason }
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
    /** Pages the agent could not read. Fields that may depend on them go on hold. */
    unreadablePages: number[]
    /** Why a page could not be read, in plain words. */
    unreadableReason?: string
    /** Unreadable pages the coordinator chose to go on without. They stay visible as a gap. */
    skippedPages?: number[]
    /** Demo only: what a successful re-read of an unreadable page returns, field by field. */
    reread?: { page: number; fields: ExtractedField[] }
  }
  providers?: {
    contacted: number
    replied: number
    /** Providers the agent matched to this referral; the coordinator picks who receives it. */
    matches: ProviderMatch[]
    /** Offers received. An offer is not a place until it is confirmed. */
    offers: PlacementOffer[]
  }
  /** The agent's work on a placement problem, when there is one. */
  placement?: PlacementPlan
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

/** One thing that approving an option does, named as in AGENT_PERMISSIONS. */
export interface PlacementStep {
  action: AgentAction
  /** Exactly what happens, e.g. "Send a referral to Cardio-Reha Süd for admission on 17.12". */
  text: string
  /** For declining an offer: whose. */
  provider?: string
}

/** A way to close a placement gap that the agent prepared. It proposes; the coordinator decides. */
export interface PlacementOption {
  id: string
  kind: 'referral' | 'widenSearch' | 'askWard'
  title: string
  detail: string
  /** What it costs the patient or family, in plain words. */
  cost: string
  /** Exactly what it needs from the coordinator, as one sentence. */
  needs: string
  /** The same, step by step; every step must be an action the agent asks about. */
  steps: PlacementStep[]
  /** The card's button, which opens the review. */
  openLabel: string
  /** The button that approves it. */
  confirmLabel: string
  // Ranking inputs: covers discharge day, then fewest moves, then distance.
  /** null when it depends on someone else's answer (a wider search, a doctor). */
  coversDischarge: boolean | null
  /** Moves for the patient before the place that lasts. */
  moves: number
  /** Distance from home of where the patient goes; null when no place is involved. */
  distanceKm: number | null
  /** Built on this provider's offer: dropped, with its draft, if the offer is withdrawn. */
  reliesOn?: string
  /** The agent's draft for this option. Never sent without approval. */
  draft?: { label: string; plan: string }
  /** Replaces an earlier option with this id when the agent replans. */
  replaces?: string
  /** For referrals: the places providers confirm. Scripted replies in this demo. */
  places?: PlacementOffer[]
  /** For other options: what the agent does once approved, e.g. "Searching up to 40 km." */
  onApproved?: string
}

export interface TrailEntry {
  at: string // HH:MM
  text: string
  tone: 'grey' | 'red' | 'blue' | 'ink' | 'green'
}

export interface PlanChange {
  label: string
  before: string
  after: string
}

/** The agent's work on a placement problem: what it found, what it did, and the options it prepared. */
export interface PlacementPlan {
  state: 'gap' | 'withdrawn' | 'decided'
  /** When the agent spotted the problem. */
  foundAt: string
  /** The demo clock for this plan, HH:MM. */
  clock: string
  /** When the offer was withdrawn, HH:MM, once it has been. The header clock moves to it. */
  withdrawnAt?: string
  options: PlacementOption[]
  trail: TrailEntry[]
  /** What changed when the agent replanned. Empty until then. */
  changes: PlanChange[]
  /** The referral option the coordinator approved. */
  decided?: { optionId: string; at: string }
  /** Other options the coordinator approved, e.g. a wider search. */
  done: { optionId: string; at: string }[]
  /**
   * Scripted for the demo: what happens later that day when the offer is
   * withdrawn, and what the agent's re-check finds.
   */
  withdrawal?: {
    provider: string
    at: string
    rechecked: number
    recheckedAt: string
    found: PlacementOption[]
    /** Entries after the re-check, e.g. confirming a bed is still free. */
    notes: TrailEntry[]
  }
}

export interface PlacementOffer {
  provider: string
  /** First day the provider can admit the patient. */
  admitOn: ISODate
  confirmed: boolean
}

interface LogEntryBase {
  id: string
  at: string // HH:MM
  caseId: string
  /** One sentence, starting with the verb: "Ranked 4 options for M. Wagner." */
  text: string
}

/** Something the agent did, on which case, under which permission. */
export interface AgentLogEntry extends LogEntryBase {
  actor: 'Agent'
  /** What it did, by name, so the log can show the permission it acted under. */
  action: AgentAction
}

/** Something the coordinator recorded, such as why they went against a suggestion. Names no agent action. */
export interface YourLogEntry extends LogEntryBase {
  actor: 'You'
}

/** One entry in the audit log. Only Agent entries count towards what the agent may do. */
export type AgentEvent = AgentLogEntry | YourLogEntry
