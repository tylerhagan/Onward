import { NOW } from '../data/cases'
import type { Case, PlacementOption, PlacementPlan, TrailEntry } from '../data/types'
import { formatDayMonth } from './dates'
import { permissionFor } from './permissions'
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

const joinAnd = (items: string[]) =>
  items.length <= 1 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

const planOf = (c: Case): PlacementPlan => {
  if (!c.placement) throw new Error(`${c.patient.name} has no placement plan.`)
  return c.placement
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

  const next = structuredClone(c)
  const offers = next.providers?.offers ?? []
  const offer = offers.find((o) => o.provider === w.provider)
  if (!offer) throw new Error(`There is no offer from ${w.provider}.`)
  const gapBefore = placementOf(c)

  if (next.providers) next.providers.offers = offers.filter((o) => o.provider !== w.provider)

  const dropped = plan.options.filter((o) => o.reliesOn === w.provider)
  const kept = plan.options.filter(
    (o) => o.reliesOn !== w.provider && !w.found.some((f) => f.id === o.id || f.replaces === o.id),
  )
  const drafts = dropped.flatMap((o) => (o.draft ? [o.draft] : []))
  const fit = w.found.filter((o) => o.kind === 'referral').length

  const trail: TrailEntry[] = [
    { at: w.at, tone: 'red', text: `${w.provider} withdrew its offer for ${formatDayMonth(offer.admitOn)}.` },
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
    clock: w.notes.at(-1)?.at ?? w.recheckedAt,
    options: rankOptions([...kept, ...w.found]),
    trail: [...plan.trail, ...trail],
    changes: [
      {
        label: 'Rehab offer',
        before: `${w.provider} from ${formatDayMonth(offer.admitOn)}`,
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
  for (const step of option.steps) {
    const level = permissionFor(step.action)
    if (level === 'never') throw new Error(`The agent may never: ${step.action.toLowerCase()}.`)
    if (level !== 'ask') throw new Error(`"${step.action}" does not need your approval.`)
  }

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
        text: `${p.provider} confirmed a place from ${formatDayMonth(p.admitOn)}.`,
      })),
    ],
  }
  settleStatus(next)
  const pending = next.providers?.offers.find((o) => !o.confirmed)
  next.summary = pending
    ? `Bridge confirmed · rehab offer ${formatDayMonth(pending.admitOn)}`
    : `Place confirmed · ${places.at(-1)?.provider ?? ''}`
  next.steps = next.steps.map((s) => (s.id === 'send' ? { ...s, state: 'done', detail: 'Place confirmed' } : s))
  return next
}
