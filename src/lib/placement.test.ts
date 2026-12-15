import { cases, NOW } from '../data/cases'
import { isAtRisk, placementOf } from './placement'

const get = (id: string) => {
  const c = cases.find((x) => x.id === id)
  if (!c) throw new Error(id)
  return c
}

describe('placement', () => {
  it('treats an offer that starts after discharge as a gap, not a place', () => {
    expect(placementOf(get('wagner'))).toEqual({ kind: 'offer', admitOn: '2026-12-19', gapDays: 2 })
    expect(isAtRisk(get('wagner'), NOW)).toBe(true)
  })

  it('treats a confirmed place as safe', () => {
    expect(placementOf(get('nowak')).kind).toBe('confirmed')
    expect(isAtRisk(get('nowak'), NOW)).toBe(false)
  })

  it('keeps the at-risk status in the example data consistent with the rule', () => {
    for (const c of cases) expect(c.status === 'atRisk', c.id).toBe(isAtRisk(c, NOW))
  })
})

describe('urgency', () => {
  it('puts the at-risk discharge before field checks', async () => {
    const { byUrgency } = await import('./status')
    expect(
      [...cases]
        .sort(byUrgency)
        .map((c) => c.id)
        .slice(0, 3),
    ).toEqual(['wagner', 'schmidt', 'muster'])
  })
})
