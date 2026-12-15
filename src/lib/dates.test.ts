import { daysUntil, formatDayMonth } from './dates'

describe('dates', () => {
  it('counts calendar days ignoring the time of day', () => {
    expect(daysUntil('2026-12-22', new Date('2026-12-15T23:59:00'))).toBe(7)
  })
  it('formats the short German day.month form', () => {
    expect(formatDayMonth('2026-12-09')).toBe('09.12')
  })
})
