import type { Case, ExtractedField, ISODate, OverrideReason, ProviderMatch, SourceRef, Step } from '../../data/types'
import { daysUntil, parseFullDate, parseISODate } from '../../lib/dates'
import { decisionsRemaining, reviewFields } from '../../lib/decisions'

/** How far the agent searched. Shown as the criteria line. */
export const RADIUS_KM = 30

/**
 * The discharge date the referral goes out with: the coordinator's decision on
 * the discharge-date field if there is one, otherwise the date on the case.
 */
export function effectiveDischarge(c: Case): ISODate {
  const d = c.fields.find((f) => f.id === 'discharge-date')?.decision
  return (d && 'value' in d ? parseFullDate(d.value) : null) ?? c.dischargeOn
}

export interface Recipient {
  provider: ProviderMatch
  /** Days after discharge before the provider can admit; 0 when it covers discharge day. */
  daysLate: number
  /** Ticked unless the provider can't admit by discharge day. */
  defaultChecked: boolean
}

/** Matched providers, those who can admit by discharge day first, nearest first. */
export function recipientsFor(c: Case): Recipient[] {
  const discharge = parseISODate(effectiveDischarge(c))
  return (c.providers?.matches ?? [])
    .map((provider) => {
      const daysLate = Math.max(0, daysUntil(provider.availableFrom, discharge))
      return { provider, daysLate, defaultChecked: daysLate === 0 }
    })
    .sort((a, b) => Number(a.daysLate > 0) - Number(b.daysLate > 0) || a.provider.distanceKm - b.provider.distanceKm)
}

/** The red line under a provider that starts after discharge. */
export function lateReason(daysLate: number, checked: boolean) {
  const when = daysLate === 1 ? 'a day' : `${daysLate} days`
  return checked ? `Starts ${when} after discharge` : `Starts ${when} after discharge, left out`
}

export const sendLabel = (n: number) => `Send referral to ${n} ${n === 1 ? 'provider' : 'providers'}`

export type Outcome = 'Accepted' | 'Changed' | 'Added' | 'Confirmed'

export interface DecisionRow {
  field: ExtractedField
  suggested: string
  chosen: string
  outcome: Outcome
  basedOn: string
  /** Why the coordinator overrode the suggestion, when they said. */
  reason?: OverrideReason
}

const sourceText = (s: SourceRef | undefined) => (s ? `${s.label ?? 'Letter'}, page ${s.page}` : 'By you')

/** One row per field a person decided: what the agent suggested, what they chose, and where it came from. */
export function decisionRows(c: Case): DecisionRow[] {
  return reviewFields(c).flatMap((field): DecisionRow[] => {
    const d = field.decision
    if (!d || d.kind === 'deferred') return []
    const suggestedOption = field.options?.find((o) => o.id === field.suggestion?.optionId)
    const suggested =
      field.state === 'missing'
        ? 'Not in the letter'
        : field.state === 'onHold'
          ? `Page ${c.document.unreadablePages.join(', ')} unreadable`
          : (suggestedOption?.label ?? field.value ?? 'No suggestion')
    const optionSource = (value: string) => field.options?.find((o) => o.label === value)?.source

    switch (d.kind) {
      case 'accepted':
        return [{ field, suggested, chosen: d.value, outcome: 'Accepted', basedOn: sourceText(optionSource(d.value)) }]
      case 'chose':
        return [
          {
            field,
            suggested,
            chosen: d.value,
            outcome: 'Changed',
            basedOn: sourceText(optionSource(d.value)),
            reason: d.reason,
          },
        ]
      case 'edited':
        return [{ field, suggested, chosen: d.value, outcome: 'Changed', basedOn: 'By you', reason: d.reason }]
      case 'added':
        return [{ field, suggested, chosen: d.value, outcome: 'Added', basedOn: 'By you' }]
      case 'noneNeeded':
        return [{ field, suggested, chosen: 'None needed', outcome: 'Confirmed', basedOn: 'By you' }]
    }
  })
}

/** Fields the agent was confident about, approved together without a person deciding each. */
export const approvedAsSuggested = (c: Case) => c.fields.filter((f) => f.state === 'confident')

/** "Diagnosis, aftercare type, … and 5 more." */
export function listSummary(labels: string[], show = 6) {
  const shown = labels.slice(0, show).map((l, i) => (i === 0 ? l : l.charAt(0).toLowerCase() + l.slice(1)))
  const more = labels.length - shown.length
  return more > 0 ? `${shown.join(', ')} and ${more} more.` : `${shown.join(', ')}.`
}

/**
 * What providers see before they accept: the fields needed to judge the
 * referral, never the full letter or contact details.
 */
const SHARED: { id: string; label: string }[] = [
  { id: 'diagnosis', label: 'Diagnosis' },
  { id: 'discharge-date', label: 'Discharge date' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'care-level', label: 'Care level' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'medication', label: 'Medication list' },
]

export const sharedFields = (c: Case) => SHARED.filter((s) => c.fields.some((f) => f.id === s.id))

/** The agent's steps as this screen sees them: review done, send waiting on the coordinator. */
export function approvalSteps(c: Case): Step[] {
  if (c.status === 'sent' || c.status === 'placed') return c.steps
  const fields = reviewFields(c)
  const open = decisionsRemaining(c)
  return c.steps.map((s) => {
    if (s.id === 'review')
      return {
        ...s,
        state: open === 0 ? 'done' : 'current',
        detail: `${fields.length - open} of ${fields.length} decided`,
      }
    if (s.id === 'send') return { ...s, state: open === 0 ? 'current' : 'upcoming', detail: 'Ready to approve' }
    return s
  })
}
