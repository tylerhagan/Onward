import type { Case } from '../data/types'
import { daysUntil } from './dates'

export type Placement =
  | { kind: 'confirmed'; admitOn: string }
  | { kind: 'offer'; admitOn: string; gapDays: number } // gapDays > 0 means days with nowhere to go
  | { kind: 'none' }

/**
 * Where does this patient go on discharge day? Keeps "an offer" and
 * "a confirmed place" apart, and measures any gap between discharge and the
 * earliest offer. A gap is a risk even when an offer exists.
 */
export function placementOf(c: Case): Placement {
  const offers = c.providers?.offers ?? []
  const confirmed = offers.find((o) => o.confirmed)
  if (confirmed) return { kind: 'confirmed', admitOn: confirmed.admitOn }
  const earliest = [...offers].sort((a, b) => a.admitOn.localeCompare(b.admitOn))[0]
  if (!earliest) return { kind: 'none' }
  const gapDays = daysUntil(earliest.admitOn, new Date(`${c.dischargeOn}T00:00:00`))
  return { kind: 'offer', admitOn: earliest.admitOn, gapDays: Math.max(0, gapDays) }
}

/** At risk: sent to providers, discharge within the window, and no place that covers discharge day. */
export function isAtRisk(c: Case, now: Date, windowDays = 3) {
  if (!c.providers || c.providers.contacted === 0) return false
  if (daysUntil(c.dischargeOn, now) > windowDays) return false
  const p = placementOf(c)
  return p.kind === 'none' || (p.kind === 'offer' && p.gapDays > 0)
}
