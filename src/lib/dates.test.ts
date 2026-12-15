import { NOW } from '../data/cases'
import {
  daysUntil,
  displayValue,
  formatClock,
  parseFullDate,
  scheduleDay,
  scheduleRange,
  shortDate,
  whenDay,
} from './dates'

describe('dates', () => {
  it('counts calendar days from the fixed clock', () => {
    expect(daysUntil('2026-12-17', NOW)).toBe(2)
    expect(daysUntil('2026-12-15', NOW)).toBe(0)
  })

  it('writes a date as data in the German short form, with its trailing dot', () => {
    expect(shortDate('2026-12-09')).toBe('09.12.')
    expect(displayValue('22.12.2026')).toBe('22.12.')
    expect(displayValue('With assistance')).toBe('With assistance')
    expect(parseFullDate('22.12.2026')).toBe('2026-12-22')
    expect(parseFullDate('22.12.')).toBeNull()
  })

  it('writes a day in a schedule as weekday plus day', () => {
    expect(scheduleDay('2026-12-17')).toBe('Thu 17')
    expect(scheduleRange(new Date(2026, 11, 14), new Date(2026, 11, 23))).toBe('Mon 14 to Wed 23 December')
    expect(scheduleRange(new Date(2026, 10, 30), new Date(2026, 11, 2))).toBe('Mon 30 November to Wed 2 December')
  })

  it('says the weekday within a week, the date beyond it, and keeps the clock in one form', () => {
    expect(whenDay('2026-12-17', NOW)).toBe('Thursday')
    expect(whenDay('2026-12-22', NOW)).toBe('22.12.')
    expect(formatClock(NOW)).toBe('Tue 15 Dec · 14:06')
  })
})
