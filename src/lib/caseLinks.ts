import type { Case } from '../data/types'
import { decisionsRemaining } from './decisions'

/**
 * Where a case's "next action" lives: placement problems go to the placement
 * screen, a letter with a page that failed goes to the full review (which
 * leads with the failure), a letter with every field decided goes to the final review, and
 * everything else to focus mode.
 */
export const nextActionRoute = (c: Case) => {
  if (c.status === 'atRisk') return '/cases/$caseId/placement' as const
  if (c.status === 'blocked') return '/cases/$caseId/review' as const
  if (c.status === 'check' && c.fields.length > 0 && decisionsRemaining(c) === 0)
    return '/cases/$caseId/approve' as const
  return '/cases/$caseId' as const
}

/** The step a case is on, as a word rather than a progress bar. */
export const currentStepLabel = (c: Case) => {
  const step = c.steps.find((s) => s.state === 'current' || s.state === 'blocked')
  if (step) return step.label
  if (c.status === 'placed') return 'Placed'
  const sent = c.steps.find((s) => s.id === 'send' && s.state === 'done')
  return sent ? sent.detail : 'Waiting'
}

/**
 * Inside focus mode, moving between cases keeps you reviewing: a case with a
 * failed page opens in focus mode too, where its held fields wait their turn.
 */
export const focusQueueRoute = (c: Case) => (c.status === 'blocked' ? ('/cases/$caseId' as const) : nextActionRoute(c))
