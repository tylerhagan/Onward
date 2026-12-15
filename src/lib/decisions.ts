import type { Case, Decision, ExtractedField } from '../data/types'

/** Fields that were not confident: the ones a person reviews, decided or not. */
export const reviewFields = (c: Case) => c.fields.filter((f) => f.state !== 'confident')

/** What the coordinator decided, in words. */
export const decisionLabel = (d: Decision) => {
  switch (d.kind) {
    case 'accepted':
      return `Accepted ${d.value}`
    case 'chose':
      return `Using ${d.value}`
    case 'edited':
      return `Edited to ${d.value}`
    case 'added':
      return `Added ${d.value}`
    case 'noneNeeded':
      return 'None needed'
    case 'deferred':
      return `Deferred: ${d.note}, reminder at ${d.remindAt}`
  }
}

export const decisionsLeftText = (n: number) =>
  n === 0 ? 'All decided' : n === 1 ? '1 decision left' : `${n} decisions left`

/** A field needs the coordinator until it has a final decision. Deferred is not final. */
export const needsDecision = (f: ExtractedField) =>
  (f.state === 'check' || f.state === 'missing' || f.state === 'onHold') &&
  (!f.decision || f.decision.kind === 'deferred')

export const decisionsRemaining = (c: Case) => c.fields.filter(needsDecision).length

/** Sending is locked until every field is decided. The reason is shown, not just a disabled button. */
export const sendBlocker = (c: Case): string | null => {
  const open = decisionsRemaining(c)
  if (open === 0) return null
  return open === 1 ? 'Decide the last open field first.' : `Decide the ${open} open fields first.`
}

/** Counts for the review screens. They must always add up to the number of extracted fields. */
export const fieldCounts = (c: Case) => ({
  total: c.fields.length,
  confident: c.fields.filter((f) => f.state === 'confident').length,
  conflicting: c.fields.filter((f) => f.state === 'check').length,
  missing: c.fields.filter((f) => f.state === 'missing').length,
  onHold: c.fields.filter((f) => f.state === 'onHold').length,
})
