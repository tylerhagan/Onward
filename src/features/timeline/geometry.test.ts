import { cases, NOW } from '../../data/cases'
import type { Case } from '../../data/types'
import { rowGeometry, timelineRange, toPct } from './geometry'

const get = (id: string): Case => {
  const c = cases.find((x) => x.id === id)
  if (!c) throw new Error(id)
  return structuredClone(c)
}

const range = timelineRange(cases, NOW)

describe('timeline geometry', () => {
  it('runs from the day before now to the last discharge: 14 to 23 December', () => {
    expect(range.days).toHaveLength(10)
    expect(range.days[0]?.getDate()).toBe(14)
    expect(range.days.at(-1)?.getDate()).toBe(23)
  })

  it('draws a dashed gap from discharge to an offer that starts later (M. Wagner: 17 to 19)', () => {
    const g = rowGeometry(get('wagner'), range, NOW)
    // Discharge mid-17 (day 3), offer mid-19 (day 5).
    expect(g.endPct).toBeCloseTo(toPct(3.5, range))
    expect(g.offer).toMatchObject({ admitOn: '2026-12-19', gapDays: 2 })
    expect(g.offer?.pct).toBeCloseTo(toPct(5.5, range))
    expect(g.gap).toEqual({ fromPct: g.endPct, toPct: g.offer?.pct, days: 2 })
  })

  it('shows an unconfirmed offer that covers discharge day, but no gap', () => {
    const c = get('wagner')
    const offer = c.providers?.offers[0]
    if (offer) offer.admitOn = '2026-12-17'
    const g = rowGeometry(c, range, NOW)
    expect(g.offer).toMatchObject({ gapDays: 0 })
    expect(g.gap).toBeNull()
  })

  it('draws neither offer nor gap for a confirmed place or a case not yet sent', () => {
    for (const id of ['nowak', 'muster']) {
      const g = rowGeometry(get(id), range, NOW)
      expect(g.offer, id).toBeNull()
      expect(g.gap, id).toBeNull()
    }
    expect(cases.filter((c) => rowGeometry(c, range, NOW).gap).map((c) => c.id)).toEqual(['wagner'])
  })

  it('clips stays that started before the range, and not those that start on its first day', () => {
    expect(rowGeometry(get('muster'), range, NOW)).toMatchObject({ clipped: true, startPct: 0 })
    expect(rowGeometry(get('becker'), range, NOW)).toMatchObject({ clipped: false, startPct: 0 })
  })

  it('puts Now at 14:06 on Tuesday 15 and ends time-so-far there', () => {
    const g = rowGeometry(get('muster'), range, NOW)
    expect(g.nowPct).toBeCloseTo(toPct(1 + (14 * 60 + 6) / 1440, range))
  })

  it('puts the label before the node when discharge is in the last two columns', () => {
    expect(rowGeometry(get('becker'), range, NOW).labelBefore).toBe(true)
    expect(rowGeometry(get('muster'), range, NOW).labelBefore).toBe(true)
    expect(rowGeometry(get('nowak'), range, NOW).labelBefore).toBe(false)
  })
})
