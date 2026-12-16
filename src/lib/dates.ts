import type { ISODate } from '../data/types'

const DAY = 24 * 60 * 60 * 1000

export const parseISODate = (d: ISODate) => {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y ?? 1970, (m ?? 1) - 1, day ?? 1)
}

/** Whole calendar days from `now` to `date`. */
export const daysUntil = (date: ISODate, now: Date) => {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((parseISODate(date).getTime() - start.getTime()) / DAY)
}

/*
 * One rule for dates, everywhere:
 * - a date as data (a table cell, a tag, an extracted value) is the German short form: "17.12.";
 * - a date inside a sentence is day plus short month: "17 Dec";
 * - a day in a schedule is weekday plus day: "Thu 17";
 * - quotes from the letter stay exactly as written.
 * Nothing else writes a date by hand.
 */

const pad = (n: number) => String(n).padStart(2, '0')
const asDate = (d: Date | ISODate) => (typeof d === 'string' ? parseISODate(d) : d)

/** "17.12.", the short form German clinical staff use. */
export const shortDate = (date: Date | ISODate) => {
  const d = asDate(date)
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "17 Dec", for a date inside a sentence. */
export const proseDate = (date: Date | ISODate) => {
  const d = asDate(date)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

/** "Thu". */
export const weekdayShort = (date: Date | ISODate) => asDate(date).toLocaleDateString('en-GB', { weekday: 'short' })

/** "Thursday". */
export const weekdayLong = (date: Date | ISODate) => asDate(date).toLocaleDateString('en-GB', { weekday: 'long' })

/** "17". */
export const dayOfMonth = (date: Date | ISODate) => String(asDate(date).getDate())

/** "Thu 17", for schedules. */
export const scheduleDay = (date: Date | ISODate) => `${weekdayShort(date)} ${dayOfMonth(date)}`

/** "Mon 14 to Wed 23 December", a schedule's range. */
export const scheduleRange = (first: Date, last: Date) => {
  const month = (d: Date) => d.toLocaleDateString('en-GB', { month: 'long' })
  const start = month(first) === month(last) ? scheduleDay(first) : `${scheduleDay(first)} ${month(first)}`
  return `${start} to ${scheduleDay(last)} ${month(last)}`
}


/** "Tue 15 Dec · 14:06", the header clock. */
export const formatClock = (d: Date) =>
  `${weekdayShort(d)} ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })} · ${formatTime(d)}`

const FULL_DATE = /^(\d{2})\.(\d{2})\.\d{4}$/

/** Whether an extracted value is a full date as the letter wrote it, "22.12.2026". */
export const isFullDate = (value: string) => FULL_DATE.test(value)

/** "22.12.2026" as an ISO date, or null when the value isn't a full date. */
export const parseFullDate = (value: string): ISODate | null => {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null
}

/** An extracted value for display: a full date becomes "22.12."; anything else keeps its wording. */
export const displayValue = (value: string) => value.replace(FULL_DATE, '$1.$2.')

export const addDays = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)

export const toISODate = (d: Date): ISODate =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** "14:06". */
export function formatTime(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * When someone leaves, as people say it: the weekday within the next six days ("Thursday"),
 * otherwise the date ("22 Dec"), so a weekday never points a week further than it seems.
 */
export const whenDay = (date: ISODate, now: Date) => (daysUntil(date, now) <= 6 ? weekdayLong(date) : proseDate(date))
