import { NOW } from '../data/cases'
import type { AgentLogEntry, YourLogEntry, Case, PlacementOption, PlacementPlan, TrailEntry } from '../data/types'
import { proseDate, shortDate } from './dates'
import { permissionFor, type AgentAction, type Permission } from './permissions'
import { isAtRisk, placementOf } from './placement'

/**
 * The agent's placement work as pure functions: rank options, replan when an
 * offer is withdrawn, and carry out an option the coordinator approved.
 */

type Rankable = Pick<PlacementOption, 'coversDischarge' | 'moves' | 'distanceKm'>

/** Known to cover discharge day first, then known not to, then those that depend on someone else's answer. */
const coverRank = (v: boolean | null) => (v === true ? 0 : v === false ? 1 : 2)
const distance = (km: number | null) => km ?? Number.MAX_SAFE_INTEGER

/** Covers discharge day, then fewest moves for the patient, then distance from home. */
export const rankOptions = <T extends Rankable>(options: T[]): T[] =>
  [...options].sort(
    (a, b) =>
      coverRank(a.coversDischarge) - coverRank(b.coversDischarge) ||
      a.moves - b.moves ||
      distance(a.distanceKm) - distance(b.distanceKm),
  )

/**
 * What an option means for the patient, as short tags that lead its card:
 * "No gap · 0 moves · 28 km". The same three facts the ranking uses, so the
 * tags and the order can't disagree.
 */
export function optionOutcome(o: Rankable): { tone: 'green' | 'red' | 'grey'; label: string }[] {
  const cover =
    o.coversDischarge === true
      ? ({ tone: 'green', label: 'No gap' } as const)
      : o.coversDischarge === false
        ? ({ tone: 'red', label: 'Leaves a gap' } as const)
        : ({ tone: 'grey', label: 'Not known yet' } as const)
  return [
    cover,
    // Moves only mean something once the outcome is known.
    ...(o.coversDischarge === null
      ? []
      : [{ tone: 'grey' as const, label: o.moves === 1 ? '1 move' : `${o.moves} moves` }]),
    ...(o.distanceKm === null ? [] : [{ tone: 'grey' as const, label: `${o.distanceKm} km` }]),
  ]
}

const joinAnd = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

const planOf = (c: Case): PlacementPlan => {
  if (!c.placement) throw new Error(`${c.patient.name} has no placement plan.`)
  return c.placement
}

/** An audit-log entry before the store gives it an id. */
export type NewAgentEvent = Omit<AgentLogEntry, 'id'> | Omit<YourLogEntry, 'id'>
/** An entry the agent itself made. */
export type NewAgentEntry = Omit<AgentLogEntry, 'id'>

/** Refuse anything the agent may not do at this level, so the code can't drift from AGENT_PERMISSIONS. */
function assertLevel(action: AgentAction, level: Permission) {
  const actual = permissionFor(action)
  if (actual === 'never') throw new Error(`The agent may never: ${action.toLowerCase()}.`)
  if (actual !== level)
    throw new Error(
      level === 'own' ? `"${action}" needs your approval first.` : `"${action}" does not need your approval.`,
    )
}

/** What the placement screen shows the agent may do on its own and must never do, next to what it asks. */
export const PLACEMENT_OWN_ACTIONS = [
  'Search providers within 30 km',
  'Draft referrals and questions',
] as const satisfies readonly AgentAction[]
export const PLACEMENT_NEVER_ACTIONS = ['Change a discharge date'] as const satisfies readonly AgentAction[]

/** The permission box on the placement screen: one row per level, every action checked against AGENT_PERMISSIONS. */
export function casePermissions(plan: PlacementPlan): { level: Permission; actions: AgentAction[] }[] {
  const asked = [...new Set(plan.options.flatMap((o) => o.steps.map((s) => s.action)))]
  const rows: { level: Permission; actions: AgentAction[] }[] = [
    { level: 'own', actions: [...PLACEMENT_OWN_ACTIONS] },
    { level: 'ask', actions: asked },
    { level: 'never', actions: [...PLACEMENT_NEVER_ACTIONS] },
  ]
  for (const row of rows) for (const a of row.actions) if (row.level !== 'never') assertLevel(a, row.level)
  for (const a of PLACEMENT_NEVER_ACTIONS) if (permissionFor(a) !== 'never') throw new Error(`"${a}" is not forbidden.`)
  return rows
}

/**
 * What the agent logs when the offer is withdrawn. It does all of this on its
 * own, so every action must be one it may take without asking.
 */
export function withdrawalEvents(c: Case): NewAgentEntry[] {
  const plan = planOf(c)
  const w = plan.withdrawal
  if (!w) return []
  const name = c.patient.name
  const drafts = plan.options.filter((o) => o.reliesOn === w.provider && o.draft).length
  const events: NewAgentEntry[] = [
    {
      at: w.at,
      caseId: c.id,
      actor: 'Agent',
      action: 'Watch for changes',
      text: `Noticed ${w.provider} withdrew its offer for ${name}.`,
    },
    ...(drafts
      ? [
          {
            at: w.at,
            caseId: c.id,
            actor: 'Agent' as const,
            action: 'Draft referrals and questions' as const,
            text: `Cancelled ${drafts} ${drafts === 1 ? 'draft' : 'drafts'} for ${name}. Nothing had been sent.`,
          },
        ]
      : []),
    {
      at: w.recheckedAt,
      caseId: c.id,
      actor: 'Agent',
      action: 'Search providers within 30 km',
      text: `Re-checked ${w.rechecked} providers for ${name} and ranked ${replanned(plan, w).length} options. It waits for your decision.`,
    },
  ]
  events.forEach((e) => assertLevel(e.action, 'own'))
  return events
}

/** What the agent logs when it carries out an option you approved: one entry per step, each one it had to ask about. */
export function approvalEvents(c: Case, optionId: string): NewAgentEntry[] {
  const plan = planOf(c)
  const option = plan.options.find((o) => o.id === optionId)
  if (!option) return []
  return option.steps.map((s) => {
    assertLevel(s.action, 'ask')
    return {
      at: plan.clock,
      caseId: c.id,
      actor: 'Agent' as const,
      action: s.action,
      text: `Acted on your approval for ${c.patient.name}: ${lowerFirst(s.text.replace(/\.$/, ''))}.`,
    }
  })
}

/** After a withdrawal: drop what relied on the provider, swap in what the re-check found, rank again. */
function replanned(plan: PlacementPlan, w: NonNullable<PlacementPlan['withdrawal']>) {
  const kept = plan.options.filter(
    (o) => o.reliesOn !== w.provider && !w.found.some((f) => f.id === o.id || f.replaces === o.id),
  )
  return rankOptions([...kept, ...w.found])
}

/** Keep the stored status in step with the at-risk rule. */
function settleStatus(c: Case) {
  if (isAtRisk(c, NOW)) c.status = 'atRisk'
  else if (placementOf(c).kind === 'confirmed') c.status = 'placed'
  else c.status = 'sent'
}

/**
 * Later that day the offer is withdrawn. The agent cancels the drafts that
 * relied on it (nothing was sent, so there is nothing to undo), re-checks
 * providers and re-ranks what is left.
 */
export function withdrawOffer(c: Case): Case {
  const plan = planOf(c)
  const w = plan.withdrawal
  if (!w) throw new Error('No withdrawal is scripted for this case.')
  if (plan.state !== 'gap') throw new Error('The offer can only be withdrawn before you choose an option.')
  withdrawalEvents(c) // throws if any of it would need you

  const next = structuredClone(c)
  const offers = next.providers?.offers ?? []
  const offer = offers.find((o) => o.provider === w.provider)
  if (!offer) throw new Error(`There is no offer from ${w.provider}.`)
  const gapBefore = placementOf(c)

  if (next.providers) next.providers.offers = offers.filter((o) => o.provider !== w.provider)

  const dropped = plan.options.filter((o) => o.reliesOn === w.provider)
  const drafts = dropped.flatMap((o) => (o.draft ? [o.draft] : []))
  const fit = w.found.filter((o) => o.kind === 'referral').length

  const trail: TrailEntry[] = [
    { at: w.at, tone: 'red', text: `${w.provider} withdrew its offer for ${proseDate(offer.admitOn)}.` },
    ...(drafts.length
      ? [
          {
            at: w.at,
            tone: 'blue' as const,
            text: `Cancelled ${joinAnd(drafts.map((d) => d.label))}. Nothing had been sent, so nothing to undo.`,
          },
        ]
      : []),
    {
      at: w.recheckedAt,
      tone: 'blue',
      text: `Re-checked ${w.rechecked} providers within 30 km and ranked the ${fit} that fit.`,
    },
    ...w.notes,
  ]

  next.placement = {
    ...plan,
    state: 'withdrawn',
    withdrawnAt: w.at,
    clock: w.notes.at(-1)?.at ?? w.recheckedAt,
    options: replanned(plan, w),
    trail: [...plan.trail, ...trail],
    changes: [
      {
        label: 'Rehab offer',
        before: `${w.provider} from ${shortDate(offer.admitOn)}`,
        after: `Withdrawn at ${w.at}`,
      },
      ...(drafts.length
        ? [
            {
              label: 'Drafts',
              before: drafts.map((d) => d.plan).join(' · '),
              after: 'No longer needed. Nobody was contacted.',
            },
          ]
        : []),
      {
        label: 'Gap',
        before: gapBefore.kind === 'offer' ? `${gapBefore.gapDays} days` : 'None',
        after: 'No place yet, unless you choose below',
      },
    ],
  }
  next.summary = 'Offer withdrawn · no place yet'
  next.steps = next.steps.map((s) => (s.id === 'send' ? { ...s, state: 'blocked', detail: 'Offer withdrawn' } : s))
  settleStatus(next)
  return next
}

/**
 * Carry out the option the coordinator approved. Every step must be an action
 * the agent asks about: never one it may not do at all, and never one it
 * would do on its own anyway.
 */
export function approveOption(c: Case, optionId: string): Case {
  const plan = planOf(c)
  if (plan.state === 'decided') throw new Error('A place has already been chosen.')
  const option = plan.options.find((o) => o.id === optionId)
  if (!option) throw new Error('That option is no longer available.')
  if (plan.done.some((d) => d.optionId === optionId)) throw new Error('You already approved this.')
  for (const step of option.steps) assertLevel(step.action, 'ask')

  const next = structuredClone(c)
  const at = plan.clock
  const approved: TrailEntry[] = option.steps.map((s) => ({
    at,
    tone: 'ink',
    text: `You approved: ${lowerFirst(s.text)}.`,
  }))

  if (option.kind !== 'referral') {
    next.placement = {
      ...plan,
      done: [...plan.done, { optionId, at }],
      trail: [
        ...plan.trail,
        ...approved,
        ...(option.onApproved ? [{ at, tone: 'blue' as const, text: option.onApproved }] : []),
      ],
    }
    return next
  }

  // Declines first, then the providers' replies (scripted in this demo).
  const declined = option.steps.filter((s) => s.action === 'Accept or decline an offer').map((s) => s.provider)
  const places = option.places ?? []
  if (next.providers)
    next.providers.offers = [...next.providers.offers.filter((o) => !declined.includes(o.provider)), ...places]

  next.placement = {
    ...plan,
    state: 'decided',
    decided: { optionId, at },
    trail: [
      ...plan.trail,
      ...approved,
      ...places.map((p) => ({
        at,
        tone: 'green' as const,
        text: `${p.provider} confirmed a place from ${proseDate(p.admitOn)}.`,
      })),
    ],
  }
  settleStatus(next)
  const pending = next.providers?.offers.find((o) => !o.confirmed)
  next.summary = pending
    ? `Bridge confirmed · rehab offer ${shortDate(pending.admitOn)}`
    : `Place confirmed · ${places.at(-1)?.provider ?? ''}`
  next.steps = next.steps.map((s) => (s.id === 'send' ? { ...s, state: 'done', detail: 'Place confirmed' } : s))
  return next
}
