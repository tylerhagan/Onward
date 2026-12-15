import { cases } from '../../data/cases'
import type { Case } from '../../data/types'
import { DEFER, caseActions, isChosen, needsYouQueue, nextToReview } from './fieldActions'

const byId = (id: string) => {
  const c = cases.find((x) => x.id === id)
  if (!c) throw new Error(id)
  return structuredClone(c)
}

describe('focus mode actions', () => {
  it('numbers options across the case, suggestion first, as on board 03', () => {
    const actions = caseActions(byId('muster'))
    const summary = (id: string) => actions.get(id)?.map((a) => `${a.key} ${a.label}`)
    expect(summary('discharge-date')).toEqual(['1 Accept 22.12.', '2 Use 19.12. · page 1', 'E Edit'])
    expect(summary('mobility')).toEqual(['3 Accept', '4 Use: with assistance · page 1', 'E Edit'])
    expect(summary('equipment')).toEqual(['A Add', 'N Confirm none needed', 'D Ask the ward · remind me at 16:00'])
  })

  it('gives every field that needs a person at least one keyed option', () => {
    for (const c of cases)
      for (const f of c.fields.filter((x) => x.state !== 'confident'))
        expect(caseActions(c).get(f.id)?.length, `${c.id}/${f.id}`).toBeGreaterThan(0)
  })

  it('marks the suggested option and recognises the choice made', () => {
    const [accept] = caseActions(byId('muster')).get('discharge-date') ?? []
    expect(accept).toMatchObject({ suggested: true, decision: { kind: 'accepted', value: '22.12.2026' } })
    expect(accept && isChosen(accept, { kind: 'accepted', value: '22.12.2026' })).toBe(true)
    expect(accept && isChosen(accept, { kind: 'chose', value: '19.12.2026' })).toBe(false)
  })

  it('queues cases that need the coordinator, at risk first', () => {
    expect(needsYouQueue(cases).map((c) => c.id)).toEqual(['wagner', 'schmidt', 'muster'])
  })

  it('moves on to the next case with open decisions, wrapping round and skipping placement problems', () => {
    expect(nextToReview(cases, 'muster')?.id).toBe('schmidt')
    expect(nextToReview(cases, 'schmidt')?.id).toBe('muster')
  })

  it('treats a deferred-only case as still open', () => {
    const muster: Case = byId('muster')
    for (const f of muster.fields) f.decision = { kind: 'noneNeeded' }
    const equipment = muster.fields.find((f) => f.id === 'equipment')
    if (equipment) equipment.decision = DEFER
    expect(nextToReview([byId('schmidt'), muster], 'schmidt')?.id).toBe('muster')
  })
})
