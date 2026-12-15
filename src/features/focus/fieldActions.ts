import type { Case, Decision, ExtractedField, FieldOption, SourceRef } from '../../data/types'
import { decisionsRemaining, reviewFields } from '../../lib/decisions'
import { byUrgency, caseStatusMeta } from '../../lib/status'

/** Missing doesn't mean none: deferring asks the ward and keeps the field open. */
export const DEFER: Decision = { kind: 'deferred', remindAt: '16:00', note: 'Ask the ward' }

export type FieldAction =
  | {
      key: string
      label: string
      kind: 'decide'
      decision: Decision
      suggested?: boolean
      source?: SourceRef
    }
  | { key: string; label: string; kind: 'input'; mode: 'edit' | 'add'; initial: string }

const DATE = /^(\d{2})\.(\d{2})\.\d{4}$/

/** "22.12.2026" reads as "22.12" on a button; other values keep their wording. */
export const shortValue = (v: string) => v.replace(DATE, '$1.$2')

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/** The agent's suggestion as the bold lead-in on a field card. */
export const suggestionLead = (f: ExtractedField) => {
  const opt = f.options?.find((o) => o.id === f.suggestion?.optionId)
  if (!opt) return null
  return DATE.test(opt.label) ? `Suggested ${shortValue(opt.label)}.` : `Suggested: ${lowerFirst(opt.label)}.`
}

const acceptLabel = (o: FieldOption) => (DATE.test(o.label) ? `Accept ${shortValue(o.label)}` : 'Accept')

const useLabel = (o: FieldOption) => {
  const page = o.source ? ` · page ${o.source.page}` : ''
  return DATE.test(o.label) ? `Use ${shortValue(o.label)}${page}` : `Use: ${lowerFirst(o.label)}${page}`
}

const decidedValue = (f: ExtractedField) => (f.decision && 'value' in f.decision ? f.decision.value : undefined)

/**
 * Every option on every field of a case, each on its own key.
 * Number keys run across the case (1–2 on the first conflict, 3–4 on the next),
 * so any candidate can be picked without moving first. Letters act on the field
 * in focus: E edit, A add, N confirm none needed, D defer.
 */
export function caseActions(c: Case): Map<string, FieldAction[]> {
  let n = 0
  const nextKey = () => String(++n)
  const out = new Map<string, FieldAction[]>()
  for (const field of reviewFields(c)) out.set(field.id, actionsFor(field, nextKey))
  return out
}

function actionsFor(field: ExtractedField, nextKey: () => string): FieldAction[] {
  switch (field.state) {
    case 'confident':
      return []
    case 'check': {
      const suggestedId = field.suggestion?.optionId
      const options = [...(field.options ?? [])].sort(
        (a, b) => Number(b.id === suggestedId) - Number(a.id === suggestedId),
      )
      const numbered: FieldAction[] = options.map((o) => {
        const suggested = o.id === suggestedId
        return {
          key: nextKey(),
          kind: 'decide',
          suggested,
          source: o.source,
          label: suggested ? acceptLabel(o) : useLabel(o),
          decision: suggested ? { kind: 'accepted', value: o.label } : { kind: 'chose', value: o.label },
        }
      })
      if (numbered.length === 0 && field.value)
        numbered.push({
          key: nextKey(),
          kind: 'decide',
          label: `Accept ${field.value}`,
          decision: { kind: 'accepted', value: field.value },
        })
      const suggestedLabel = options.find((o) => o.id === suggestedId)?.label
      return [
        ...numbered,
        {
          key: 'E',
          kind: 'input',
          mode: 'edit',
          label: 'Edit',
          initial: decidedValue(field) ?? suggestedLabel ?? field.value ?? '',
        },
      ]
    }
    case 'missing':
      return [
        { key: 'A', kind: 'input', mode: 'add', label: 'Add', initial: decidedValue(field) ?? '' },
        { key: 'N', kind: 'decide', label: 'Confirm none needed', decision: { kind: 'noneNeeded' } },
        { key: 'D', kind: 'decide', label: 'Ask the ward · remind me at 16:00', decision: DEFER },
      ]
    case 'onHold':
      return [
        { key: 'A', kind: 'input', mode: 'add', label: 'Add it yourself', initial: decidedValue(field) ?? '' },
        { key: 'D', kind: 'decide', label: 'Ask the ward · remind me at 16:00', decision: DEFER },
      ]
  }
}

/** Whether this action is what the coordinator already chose, so the card can show it. */
export function isChosen(action: FieldAction, decision: Decision | undefined) {
  if (!decision) return false
  if (action.kind === 'input') return decision.kind === (action.mode === 'edit' ? 'edited' : 'added')
  const a = action.decision
  if (a.kind !== decision.kind) return false
  return 'value' in a && 'value' in decision ? a.value === decision.value : true
}

/**
 * The passage to show for a field: a hovered or focused option first, then
 * what was chosen, then the suggestion, then the field's first source.
 * Focus mode and the full review share it, so evidence follows the same rule in both.
 */
export function currentSource(
  field: ExtractedField | undefined,
  actions: FieldAction[],
  preview: SourceRef | null,
): SourceRef | undefined {
  const sourceOf = (a: FieldAction | undefined) => (a?.kind === 'decide' ? a.source : undefined)
  return (
    preview ??
    sourceOf(actions.find((a) => isChosen(a, field?.decision))) ??
    sourceOf(actions.find((a) => a.kind === 'decide' && a.suggested)) ??
    field?.sources[0]
  )
}

/** Cases that need the coordinator, most urgent first: the ones J and K move between. */
export const needsYouQueue = (cases: Case[]) => cases.filter((c) => caseStatusMeta[c.status].needsYou).sort(byUrgency)

/** Whether a case has a letter to review field by field (as opposed to a placement problem). */
export const isReviewable = (c: Case) => c.status === 'check' || c.status === 'blocked'

/** The next case with open field decisions, after the current one in urgency order, wrapping round. */
export function nextToReview(cases: Case[], currentId: string) {
  const ordered = [...cases].sort(byUrgency)
  const i = ordered.findIndex((c) => c.id === currentId)
  const rest = [...ordered.slice(i + 1), ...ordered.slice(0, Math.max(i, 0))]
  return rest.find((c) => c.id !== currentId && isReviewable(c) && decisionsRemaining(c) > 0)
}
