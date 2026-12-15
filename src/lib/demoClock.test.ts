import { cases, NOW } from '../data/cases'
import { formatClock } from './dates'
import { demoNow } from './demoClock'
import { withdrawOffer } from './replan'

describe('the demo clock', () => {
  it('reads 14:06 until the offer is withdrawn, then the time it was withdrawn', () => {
    expect(formatClock(demoNow(cases))).toBe('Tue 15 Dec · 14:06')
    const withdrawn = cases.map((c) => (c.id === 'wagner' ? withdrawOffer(structuredClone(c)) : c))
    expect(formatClock(demoNow(withdrawn))).toBe('Tue 15 Dec · 15:20')
    expect(NOW.getHours()).toBe(14) // the risk maths stay on the fixed clock
  })
})
