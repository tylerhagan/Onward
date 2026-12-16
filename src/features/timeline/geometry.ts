import type { Case, ISODate } from '../../data/types'
import { addDays, daysUntil } from '../../lib/dates'
import { placementOf } from '../../lib/placement'

/**
 * Timeline geometry, all in "day units" from the first day shown and then as
 * percentages of the chart width. A stay starts at the beginning of its
 * admission day; discharge sits in the middle of its day, where the node is.
 */

export interface TimelineRange {
  start: Date
  days: Date[]
}

const dayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** From the day before today to the last discharge or offer, so yesterday's context and every node are in view. */
export function timelineRange(cases: Case[], now: Date): TimelineRange {
  const start = addDays(dayOf(now), -1)
  const ends = cases.flatMap((c) => [
    c.dischargeOn,
    ...(c.providers?.offers ?? []).filter((o) => !o.confirmed).map((o) => o.admitOn),
  ])
  const last = Math.max(1, ...ends.map((d) => daysUntil(d, start)))
  return { start, days: Array.from({ length: last + 1 }, (_, i) => addDays(start, i)) }
}

const dayIndex = (iso: ISODate, range: TimelineRange) => daysUntil(iso, range.start)

/** The middle of a day's column, where its node sits. */
export const dayPct = (iso: ISODate, range: TimelineRange) => Math.min(100, toPct(dayIndex(iso, range) + 0.5, range))

export const toPct = (units: number, range: TimelineRange) => (units / range.days.length) * 100

/** Where the Now line sits: today's column, plus how far through the day it is. */
export const nowUnits = (now: Date, range: TimelineRange) =>
  Math.round((dayOf(now).getTime() - range.start.getTime()) / 86_400_000) +
  (now.getHours() * 60 + now.getMinutes()) / 1440

export interface RowGeometry {
  startPct: number
  /** End of the black "time so far" part; clamped to the stay. */
  nowPct: number
  endPct: number
  /** Admitted before the first day shown: the bar is cut off and says since when. */
  clipped: boolean
  /** An offer that is not yet a place, as a dashed circle on its admit date. */
  offer: { pct: number; admitOn: ISODate; gapDays: number } | null
  /** Days between discharge and the offer with nowhere to go, as a dashed red line. */
  gap: { fromPct: number; toPct: number; days: number } | null
  /** The node is in the last two columns, so its label goes on the left and never runs off the chart. */
  labelBefore: boolean
}

export function rowGeometry(c: Case, range: TimelineRange, now: Date): RowGeometry {
  const admit = dayIndex(c.admittedOn, range)
  const start = Math.max(0, admit)
  const discharge = dayIndex(c.dischargeOn, range)
  const end = discharge + 0.5
  const nowU = Math.min(end, Math.max(start, nowUnits(now, range)))

  const p = placementOf(c)
  const offer =
    p.kind === 'offer'
      ? { pct: toPct(dayIndex(p.admitOn, range) + 0.5, range), admitOn: p.admitOn, gapDays: p.gapDays }
      : null

  return {
    startPct: toPct(start, range),
    nowPct: toPct(nowU, range),
    endPct: toPct(end, range),
    clipped: admit < 0,
    offer,
    gap: offer && offer.gapDays > 0 ? { fromPct: toPct(end, range), toPct: offer.pct, days: offer.gapDays } : null,
    labelBefore: discharge >= range.days.length - 2,
  }
}

export const isWeekend = (d: Date) => d.getDay() === 0 || d.getDay() === 6

export { weekdayLong } from '../../lib/dates'
