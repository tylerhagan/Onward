import type { Case, ISODate } from '../data/types'
import { placementOf } from './placement'

/**
 * Gaps the coordinator just closed, waiting for the timeline to show them closing once: the offer's
 * admit date the dashed line ran to. In memory, for this visit only.
 */
const pending = new Map<string, ISODate>()

/** Remember a gap if this change confirmed a place that covers discharge day where an offer left a gap. */
export function noteIfGapClosed(before: Case, after: Case) {
  const was = placementOf(before)
  const now = placementOf(after)
  if (was.kind === 'offer' && was.gapDays > 0 && now.kind === 'confirmed' && now.admitOn <= after.dischargeOn)
    pending.set(after.id, was.admitOn)
}

export const closedGapFor = (caseId: string) => pending.get(caseId) ?? null

export const clearClosedGap = (caseId: string) => pending.delete(caseId)
