import { cases } from '../../data/cases'
import type { Case } from '../../data/types'
import {
  approvedAsSuggested,
  decisionRows,
  effectiveDischarge,
  lateReason,
  listSummary,
  recipientsFor,
  sendLabel,
} from './finalReview'

const get = (id: string): Case => {
  const c = cases.find((x) => x.id === id)
  if (!c) throw new Error(id)
  return structuredClone(c)
}

const decided = () => {
  const c = get('muster')
  const set = (id: string, decision: NonNullable<Case['fields'][number]['decision']>) => {
    const f = c.fields.find((x) => x.id === id)
    if (f) f.decision = decision
  }
  set('discharge-date', { kind: 'accepted', value: '22.12.2026' })
  set('mobility', { kind: 'chose', value: 'With assistance' })
  set('equipment', { kind: 'added', value: 'Wheelchair, longer distances' })
  return c
}

describe('recipients', () => {
  it('leaves out a provider that starts after discharge, and ticks the rest', () => {
    const r = recipientsFor(decided())
    const byId = Object.fromEntries(r.map((x) => [x.provider.id, x]))
    expect(byId['klinik-waldblick']).toMatchObject({ daysLate: 1, defaultChecked: false })
    expect(byId['geriatriezentrum-nord']).toMatchObject({ daysLate: 0, defaultChecked: true }) // starts earlier
    expect(byId['rehaklinik-am-see']).toMatchObject({ daysLate: 0, defaultChecked: true }) // starts on the day
    expect(r.filter((x) => x.defaultChecked)).toHaveLength(3)
  })

  it('lists those who can take the patient first, nearest first, and the late ones last', () => {
    expect(recipientsFor(decided()).map((x) => x.provider.distanceKm)).toEqual([12, 18, 26, 24])
  })

  it('measures lateness against the discharge date the coordinator chose', () => {
    const c = decided()
    const f = c.fields.find((x) => x.id === 'discharge-date')
    if (f) f.decision = { kind: 'chose', value: '19.12.2026' }
    expect(effectiveDischarge(c)).toBe('2026-12-19')
    expect(recipientsFor(c).every((x) => !x.defaultChecked)).toBe(true)
  })

  it('says why a provider is left out, and stops saying "left out" once ticked', () => {
    expect(lateReason(1, false)).toBe('Starts a day after discharge, left out')
    expect(lateReason(3, true)).toBe('Starts 3 days after discharge')
  })

  it('names the send button for what it does', () => {
    expect(sendLabel(3)).toBe('Send referral to 3 providers')
    expect(sendLabel(1)).toBe('Send referral to 1 provider')
  })

  it('only matches providers within the search radius in the example data', () => {
    for (const c of cases)
      for (const p of c.providers?.matches ?? []) expect(p.distanceKm, `${c.id}/${p.id}`).toBeLessThanOrEqual(30)
  })
})

describe('decisions table', () => {
  it("shows each of H. Muster's decisions as on board 06", () => {
    expect(
      decisionRows(decided()).map((r) => [r.field.label, r.suggested, r.chosen, r.outcome, r.basedOn]),
    ).toEqual([
      ['Discharge date', '22.12.2026', '22.12.2026', 'Accepted', 'Note, page 3'],
      ['Mobility', 'Independent, short distances', 'With assistance', 'Changed', 'Ward note, page 1'],
      ['Equipment needs', 'Not in the letter', 'Wheelchair, longer distances', 'Added', 'By you'],
    ])
  })

  it('counts 11 approved as suggested and summarises them', () => {
    const labels = approvedAsSuggested(decided()).map((f) => f.label)
    expect(labels).toHaveLength(11)
    expect(listSummary(labels)).toBe(
      'Diagnosis, aftercare type, care level, weight bearing, wound care, medication and 5 more.',
    )
  })
})
