import { cases } from '../data/cases'
import type { Case } from '../data/types'
import { decisionsRemaining, fieldCounts } from './decisions'
import { approveConfident, failedPage, passagesOf, readySummary, rereadPage, skipPage } from './pages'

const get = (id: string): Case => {
  const c = cases.find((x) => x.id === id)
  if (!c) throw new Error(id)
  return structuredClone(c)
}

describe('a failed page', () => {
  it('puts only the fields that depend on it on hold, and the counts add up', () => {
    const schmidt = get('schmidt')
    expect(failedPage(schmidt)).toBe(3)
    expect(fieldCounts(schmidt)).toEqual({ total: 14, confident: 10, conflicting: 0, missing: 0, onHold: 4 })
  })

  it('on a retry, brings the held fields back as ordinary fields, each with a source', () => {
    const before = get('schmidt')
    const after = rereadPage(before)
    expect(failedPage(after)).toBeUndefined()
    expect(after.document.unreadablePages).toEqual([])
    expect(fieldCounts(after)).toEqual({ total: 14, confident: 11, conflicting: 2, missing: 1, onHold: 0 })
    expect(after.fields.map((f) => f.id)).toEqual(before.fields.map((f) => f.id))
    for (const f of after.fields.filter((x) => x.state === 'check')) {
      expect(f.suggestion?.reason, f.id).toBeTruthy()
      expect(
        f.options?.some((o) => o.id === f.suggestion?.optionId),
        f.id,
      ).toBe(true)
    }
    expect(after.status).toBe('check')
    expect(after.summary).toBe('3 fields to check')
    expect(after.steps.find((s) => s.id === 'read')).toMatchObject({ state: 'done', detail: '4 of 4 pages' })
    expect(after.steps.find((s) => s.id === 'review')).toMatchObject({ state: 'current', detail: '3 decisions' })
    expect(() => rereadPage(after)).toThrow('Every page has been read.')
  })

  it('going on without it keeps the held fields open, and the gap visible', () => {
    const after = skipPage(get('schmidt'))
    expect(failedPage(after)).toBeUndefined()
    expect(after.document.unreadablePages).toEqual([3])
    expect(after.document.skippedPages).toEqual([3])
    expect(decisionsRemaining(after)).toBe(4)
    expect(after.steps.find((s) => s.id === 'read')?.detail).toBe('3 of 4 · page 3 skipped')
  })
})

describe('approve all', () => {
  it('confirms every confident field as extracted, and leaves the rest open', () => {
    const muster = approveConfident(get('muster'))
    const confident = muster.fields.filter((f) => f.state === 'confident')
    expect(confident.every((f) => f.decision?.kind === 'accepted' && f.decision.value === f.value)).toBe(true)
    expect(decisionsRemaining(muster)).toBe(3)
  })
})

describe('passages', () => {
  it('numbers every source in the letter once, page by page, each pointing at its field', () => {
    const muster = get('muster')
    const passages = passagesOf(muster)
    expect(passages.map((p) => p.n)).toEqual(passages.map((_, i) => i + 1))
    expect(passages.map((p) => p.page)).toEqual([...passages.map((p) => p.page)].sort())
    for (const f of muster.fields)
      for (const s of f.sources) expect(passages.some((p) => p.page === s.page && p.quote === s.quote)).toBe(true)
  })

  it('summarises the ready fields briefly', () => {
    const ready = get('schmidt').fields.filter((f) => f.state === 'confident')
    expect(readySummary(ready)).toBe('Diagnosis, aftercare type, care level and 7 more.')
  })
})
