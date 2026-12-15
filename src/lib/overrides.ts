import type { Case, ExtractedField, OverrideReason } from '../data/types'
import type { NewAgentEvent } from './replan'

/** The one-tap reasons a coordinator can give for going against the agent's suggestion. */
export const OVERRIDE_REASONS: OverrideReason[] = [
  'Newer info by phone',
  'Ward told me',
  'Suggestion misread the letter',
  'Other',
]

/** The coordinator picked something other than the agent's suggestion. */
export const isOverride = (f: ExtractedField) =>
  Boolean(f.suggestion) && (f.decision?.kind === 'chose' || f.decision?.kind === 'edited')

/**
 * Record why the coordinator overrode the suggestion, and the audit log entry that goes with it.
 * Returns null when the field wasn't overridden: a reason only belongs to a change.
 */
export function withOverrideReason(
  c: Case,
  fieldId: string,
  reason: OverrideReason,
  at: string,
): { next: Case; event: NewAgentEvent } | null {
  const field = c.fields.find((f) => f.id === fieldId)
  const d = field?.decision
  if (!field || !isOverride(field) || !d || (d.kind !== 'chose' && d.kind !== 'edited')) return null
  const next = structuredClone(c)
  const target = next.fields.find((f) => f.id === fieldId)
  if (target) target.decision = { ...d, reason }
  return {
    next,
    event: {
      at,
      caseId: c.id,
      action: 'Extract and check fields',
      text: `Logged your change to ${c.patient.name}’s ${field.label.toLowerCase()}: ${d.value}. Reason: ${reason.toLowerCase()}.`,
    },
  }
}
