import type { Case, ExtractedField, SourceRef } from '../data/types'
import { decisionsRemaining, fieldCounts } from './decisions'

/** The letter has a page the agent couldn't read, including one the coordinator chose to go on without. */
export const hasFailedPage = (c: Case) => c.document.unreadablePages.length > 0

/**
 * A failed page never fails the whole case. These pure functions cover what
 * happens next: the agent re-reads the page, the coordinator goes on without
 * it, or confirms the fields the agent was sure about.
 */

/** The unreadable page that still needs someone to act: not yet re-read and not knowingly skipped. */
export const failedPage = (c: Case): number | undefined =>
  c.document.unreadablePages.find((p) => !c.document.skippedPages?.includes(p))

/** A list as words: "1, 2 and 4". */
export const joinAnd = (items: (string | number)[]) =>
  items.length <= 1 ? String(items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

const decisionsWord = (n: number) => (n === 1 ? '1 decision' : `${n} decisions`)

/** Steps and summary once the letter has been read as far as it will be. */
function settleReview(c: Case, readDetail: string) {
  const open = decisionsRemaining(c)
  const { total } = fieldCounts(c)
  c.status = 'check'
  c.summary = open === 1 ? '1 field to check' : `${open} fields to check`
  c.steps = c.steps.map((s) => {
    if (s.id === 'read') return { ...s, state: 'done', detail: readDetail }
    if (s.id === 'extract') return { ...s, state: 'done', detail: `${total} fields` }
    if (s.id === 'review') return { ...s, state: 'current', detail: decisionsWord(open) }
    return s
  })
}

/**
 * Demo: the agent re-reads the failed page and it works. The fields that were
 * on hold come back as ordinary fields, confident or to decide, each with its source.
 */
export function rereadPage(c: Case): Case {
  const page = failedPage(c)
  if (page === undefined) throw new Error('Every page has been read.')
  const result = c.document.reread
  if (result?.page !== page) throw new Error(`Page ${page} still can't be read. Upload a clearer copy.`)

  const next = structuredClone(c)
  const back = new Map(result.fields.map((f) => [f.id, f]))
  next.fields = next.fields.map((f) => (f.state === 'onHold' ? (structuredClone(back.get(f.id)) ?? f) : f))
  next.document.unreadablePages = next.document.unreadablePages.filter((p) => p !== page)
  delete next.document.reread
  delete next.document.unreadableReason
  settleReview(next, `${next.document.pages} of ${next.document.pages} pages`)
  return next
}

/** The coordinator goes on without the page. The held fields stay open for them to fill or ask about. */
export function skipPage(c: Case): Case {
  const page = failedPage(c)
  if (page === undefined) throw new Error('There is no unreadable page to skip.')
  const next = structuredClone(c)
  next.document.skippedPages = [...(next.document.skippedPages ?? []), page]
  const read = next.document.pages - next.document.unreadablePages.length
  settleReview(next, `${read} of ${next.document.pages} · page ${page} skipped`)
  return next
}

/** "Approve all": confirm every confident field not yet confirmed, as the agent extracted it. */
export function approveConfident(c: Case): Case {
  const next = structuredClone(c)
  for (const f of next.fields)
    if (f.state === 'confident' && !f.decision && f.value) f.decision = { kind: 'accepted', value: f.value }
  return next
}

export const confidentToApprove = (c: Case) => c.fields.filter((f) => f.state === 'confident' && !f.decision)

/** A numbered passage in the letter: where a field's value came from. */
export interface Passage {
  n: number
  page: number
  quote: string
  label?: string
  fieldId: string
}

/** Every source passage in the letter, numbered page by page, so a field and its evidence can point at each other. */
export function passagesOf(c: Case): Passage[] {
  const out: Passage[] = []
  for (let page = 1; page <= c.document.pages; page++)
    for (const f of c.fields)
      for (const s of f.sources)
        if (s.page === page && !out.some((p) => p.page === page && p.quote === s.quote))
          out.push({ n: out.length + 1, page, quote: s.quote, label: s.label, fieldId: f.id })
  return out
}

export const samePassage = (a: Pick<SourceRef, 'page' | 'quote'>, b: Pick<SourceRef, 'page' | 'quote'>) =>
  a.page === b.page && a.quote === b.quote

/** "Diagnosis, care level, aftercare type and 7 more." */
export function readySummary(fields: ExtractedField[], show = 3) {
  const names = fields.slice(0, show).map((f, i) => (i === 0 ? f.label : f.label.toLowerCase()))
  const more = fields.length - names.length
  if (more <= 0) return `${joinAnd(names)}.`
  return `${names.join(', ')} and ${more} more.`
}
