import type { Case } from '../data/types'

/** Where a case's "next action" lives: placement problems go to the placement screen, everything else to focus mode. */
export const nextActionRoute = (c: Case) =>
  c.status === 'atRisk' ? ('/cases/$caseId/placement' as const) : ('/cases/$caseId' as const)

/** The step a case is on, as a word rather than a progress bar. */
export const currentStepLabel = (c: Case) => {
  const step = c.steps.find((s) => s.state === 'current' || s.state === 'blocked')
  if (step) return step.label
  if (c.status === 'placed') return 'Placed'
  const sent = c.steps.find((s) => s.id === 'send' && s.state === 'done')
  return sent ? sent.detail : 'Waiting'
}
