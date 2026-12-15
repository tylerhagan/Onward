import type { CaseStatus, FieldState } from '../data/types'

/**
 * Four status tones, each with one meaning across the whole product:
 * - ink: needs you. A soft grey tag with a black dot, so black stays reserved
 *   for primary actions and the selected nav item.
 * - red: blocked or at risk
 * - blue: the agent is working; also links, focus and the agent's suggestions
 * - green: done or confident
 * Grey is for neutral states that need nobody right now.
 * Deliberately no amber: it reads as a generic warning, not "your turn".
 */
export type Tone = 'ink' | 'red' | 'blue' | 'green' | 'grey'

/**
 * Urgency order. Risk to a patient's discharge outranks field checks: a patient
 * leaving in two days with no place comes before a letter that needs checking,
 * even if the letter is waiting longer. Ties break on the soonest discharge.
 */
export const caseStatusMeta: Record<
  CaseStatus,
  { tone: Tone; label: string; rank: number; needsYou: boolean; why: string }
> = {
  atRisk: { tone: 'red', label: 'At risk', rank: 0, needsYou: true, why: 'No place covers discharge day' },
  blocked: { tone: 'red', label: 'Blocked', rank: 1, needsYou: true, why: 'A page of the letter failed' },
  check: { tone: 'ink', label: 'Check', rank: 2, needsYou: true, why: 'Fields need your decision' },
  agent: { tone: 'blue', label: 'Agent', rank: 3, needsYou: false, why: 'The agent is working on it' },
  sent: { tone: 'grey', label: 'Sent', rank: 4, needsYou: false, why: 'Waiting on providers' },
  placed: { tone: 'green', label: 'Placed', rank: 5, needsYou: false, why: 'A place is confirmed' },
}

export const fieldStateMeta: Record<FieldState, { tone: Tone; label: string }> = {
  confident: { tone: 'green', label: 'Confident' },
  check: { tone: 'ink', label: 'Check' },
  missing: { tone: 'ink', label: 'Missing' },
  onHold: { tone: 'grey', label: 'On hold' },
}

/** Sort by urgency, then by soonest discharge. */
export const byUrgency = <T extends { status: CaseStatus; dischargeOn: string }>(a: T, b: T) =>
  caseStatusMeta[a.status].rank - caseStatusMeta[b.status].rank || a.dischargeOn.localeCompare(b.dischargeOn)
