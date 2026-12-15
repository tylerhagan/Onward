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
  if (!later) return NOW
  const [h, m] = later.split(':').map(Number)
  const d = new Date(NOW)
  d.setHours(h ?? NOW.getHours(), m ?? NOW.getMinutes())
  return d
}
