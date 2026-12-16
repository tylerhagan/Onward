import { useSyncExternalStore } from 'react'
import { NOW } from '../data/cases'
import type { Case } from '../data/types'
import { formatTime } from './dates'

/**
 * What time it is in the demo. The fixed clock (14:06) until a simulated event
 * moves the story on: after the offer is withdrawn, it's the moment the agent
 * notified you (15:20). The header, new log entries and the placement trail all
 * read this one clock, so nothing is stamped later than the header says.
 * Display only: risk and "leaves in" maths stay on NOW so the example data holds.
 */
export function demoNow(cases: Case[] | undefined): Date {
  const now = formatTime(NOW)
  const later = (cases ?? [])
    .flatMap((c) => (c.placement?.clock ? [c.placement.clock] : []))
    .filter((t) => t > now)
    .sort()
    .at(-1)
  return later ? atTime(later) : NOW
}

/** The demo time at HH:MM on NOW's day. */
export function atTime(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date(NOW)
  d.setHours(h ?? NOW.getHours(), m ?? NOW.getMinutes())
  return d
}

/**
 * While the replanning sequence plays, the header steps through its times (15:18, 15:19, 15:20) in step
 * with the agent's trail, instead of jumping straight to the end. Null the rest of the time.
 */
let override: string | null = null
const listeners = new Set<() => void>()

export const useClockOverride = () =>
  useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      return () => listeners.delete(onChange)
    },
    () => override,
  )

export function setClockOverride(next: string | null) {
  override = next
  listeners.forEach((l) => l())
}
