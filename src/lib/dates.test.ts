import { NOW } from '../data/cases'
import {
  whenDay,
  daysUntil,
  displayValue,
  formatClock,
  parseFullDate,
  proseDate,
  scheduleDay,
  scheduleRange,
  shortDate,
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

  it('writes a date inside a sentence as day plus short month', () => {
    expect(proseDate('2026-12-17')).toBe('17 Dec')
    expect(proseDate('2026-09-03')).toBe('3 Sep')
    expect(proseDate(new Date(2026, 0, 1))).toBe('1 Jan')
  })

  it('writes a day in a schedule as weekday plus day', () => {
    expect(scheduleDay('2026-12-17')).toBe('Thu 17')
    expect(scheduleRange(new Date(2026, 11, 14), new Date(2026, 11, 23))).toBe('Mon 14 to Wed 23 December')
    expect(scheduleRange(new Date(2026, 10, 30), new Date(2026, 11, 2))).toBe('Mon 30 November to Wed 2 December')
  })

  it('says the weekday within the next six days, the date from the seventh', () => {
    expect(whenDay('2026-12-15', NOW)).toBe('Tuesday') // today
    expect(whenDay('2026-12-17', NOW)).toBe('Thursday')
    expect(whenDay('2026-12-21', NOW)).toBe('Monday') // six days on: the last weekday
    expect(whenDay('2026-12-22', NOW)).toBe('22 Dec') // seven days on: a weekday would read as today
  })

  it('keeps the clock in one form', () => {
    expect(formatClock(NOW)).toBe('Tue 15 Dec · 14:06')
  })
})
