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

/** "22.12", the short form German clinical staff use. */
export const formatDayMonth = (date: ISODate) => {
  const d = parseISODate(date)
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const weekdayShort = (date: Date) => date.toLocaleDateString('en-GB', { weekday: 'short' })

/** "Thursday". */
export const weekdayLong = (iso: ISODate) => parseISODate(iso).toLocaleDateString('en-GB', { weekday: 'long' })

export const addDays = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)

export const toISODate = (d: Date): ISODate =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** "14:06" */
export const formatTime = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
