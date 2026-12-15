import { NOW } from '../data/cases'
import type { Case } from '../data/types'

/**
 * What time it is in the demo. The fixed clock (14:06) until a simulated event
 * moves the story on: after the offer is withdrawn, it's that afternoon.
 * Display only: risk and "leaves in" maths stay on NOW so the example data holds.
 */
export function demoNow(cases: Case[] | undefined): Date {
  const later = (cases ?? [])
    .flatMap((c) => (c.placement?.withdrawnAt ? [c.placement.withdrawnAt] : []))
    .sort()
    .at(-1)
  if (!later) return NOW
  const [h, m] = later.split(':').map(Number)
  const d = new Date(NOW)
  d.setHours(h ?? NOW.getHours(), m ?? NOW.getMinutes())
  return d
}
