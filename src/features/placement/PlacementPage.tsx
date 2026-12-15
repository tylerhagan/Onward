import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { caseQuery, useApprovePlacementOption, useSimulateOfferWithdrawn } from '../../api/queries'
import { CaseBar } from '../../components/layout/CaseBar'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import { Tile } from '../../components/ui/Tile'
import { NOW } from '../../data/cases'
import type { Case, PlacementOption, PlacementPlan, Step, TrailEntry } from '../../data/types'
import { nextActionRoute } from '../../lib/caseLinks'
import { cn } from '../../lib/cn'
import { daysUntil, formatDayMonth, weekdayLong } from '../../lib/dates'
import { AGENT_PERMISSIONS, permissionFor, type AgentAction, type Permission } from '../../lib/permissions'
import { placementOf } from '../../lib/placement'
import { rankOptions } from '../../lib/replan'
import { OptionCard } from './OptionCard'
import { ReviewDialog } from './ReviewDialog'

const route = getRouteApi('/cases/$caseId/placement')

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six']
const words = (n: number) => NUMBER_WORDS[n] ?? String(n)
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const surname = (c: Case) => c.patient.name.split(' ').at(-1) ?? c.patient.name

/** The send step as this screen sees it: still open while there is a gap. */
function placementSteps(c: Case): Step[] {
  const p = placementOf(c)
  if (c.placement?.state !== 'gap' || p.kind !== 'offer') return c.steps
  const n = c.providers?.offers.length ?? 0
  return c.steps.map((s) =>
    s.id === 'send'
      ? { ...s, state: 'current', detail: `${n} ${n === 1 ? 'offer' : 'offers'} · ${p.gapDays}-day gap` }
      : s,
  )
}

/**
 * Placement problems and the agent's replanning (boards 08 and 09). The agent
 * finds the gap itself, prepares ranked options and replans when an offer is
 * withdrawn; the coordinator approves what happens.
 */
export function PlacementPage() {
  const { caseId } = route.useParams()
  const { data: c } = useSuspenseQuery(caseQuery(caseId))
  const plan = c.placement

  if (!plan)
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3.5">
        <CaseBar c={c} />
        <Tile className="flex flex-col items-start gap-4 p-10">
          <h1 className="text-heading font-bold">{c.patient.name} has no placement problem</h1>
          <p className="text-[16px] text-body">{c.summary}.</p>
          <Button asChild>
            <Link to={nextActionRoute(c)} params={{ caseId: c.id }}>
              Go to the next step
            </Link>
          </Button>
        </Tile>
      </div>
    )

  return <Placement key={c.id} c={c} plan={plan} />
}

function Placement({ c, plan }: { c: Case; plan: PlacementPlan }) {
  const approve = useApprovePlacementOption(c.id)
  const simulate = useSimulateOfferWithdrawn(c.id)
  const [reviewing, setReviewing] = useState<PlacementOption | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)

  // A new state gets a new headline: move focus there so keyboard and screen reader users land on it.
  const lastState = useRef(plan.state)
  useEffect(() => {
    if (plan.state !== lastState.current) {
      lastState.current = plan.state
      headingRef.current?.focus()
    }
  }, [plan.state])

  const options = rankOptions(plan.options)
  const decided = plan.decided ? plan.options.find((o) => o.id === plan.decided?.optionId) : undefined

  const onApprove = (option: PlacementOption) =>
    approve.mutate(option.id, {
      onSuccess: (updated) => {
        setReviewing(null)
        const last = updated.placement?.trail.at(-1)?.text ?? ''
        setAnnouncement(`Approved: ${option.title}. ${last}`)
      },
    })

  const onSimulate = () =>
    simulate.mutate(undefined, {
      onSuccess: (updated) =>
        setAnnouncement(
          `Plan changed: the offer was withdrawn. The agent prepared ${updated.placement?.options.length ?? 0} new options.`,
        ),
    })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <CaseBar c={{ ...c, steps: placementSteps(c) }} />

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_430px] gap-3.5">
        <Tile className="flex min-h-0 flex-col px-9 pt-7 pb-6">
          {plan.state === 'gap' && <GapHeader c={c} plan={plan} headingRef={headingRef} optionCount={options.length} />}
          {plan.state === 'withdrawn' && <WithdrawnHeader c={c} plan={plan} headingRef={headingRef} />}
          {plan.state === 'decided' && decided && (
            <DecidedHeader c={c} plan={plan} option={decided} headingRef={headingRef} />
          )}

          {plan.state !== 'decided' && (
            <>
              {plan.state === 'withdrawn' ? (
                <h2 className="pt-3 pb-2.5 text-[22px] font-bold tracking-[-0.03em]">New options</h2>
              ) : (
                <h2 className="sr-only">Ways to close the gap</h2>
              )}
              <ol
                aria-label="Options, best first"
                className={cn('flex flex-col gap-2.5', plan.state === 'gap' && 'pt-5')}
              >
                {options.map((o, i) => (
                  <OptionCard
                    key={o.id}
                    option={o}
                    rank={i + 1}
                    suggested={i === 0}
                    compact={plan.state === 'withdrawn'}
                    approvedAt={plan.done.find((d) => d.optionId === o.id)?.at}
                    onOpen={setReviewing}
                  />
                ))}
              </ol>
            </>
          )}
        </Tile>

        <AgentColumn c={c} plan={plan} simulating={simulate.isPending} onSimulate={onSimulate} />
      </div>

      <ReviewDialog
        option={reviewing}
        pending={approve.isPending}
        error={approve.isError ? approve.error.message : null}
        onApprove={onApprove}
        onClose={() => {
          setReviewing(null)
          approve.reset()
        }}
      />
    </div>
  )
}

type HeadingRef = RefObject<HTMLHeadingElement | null>

function GapHeader({
  c,
  plan,
  headingRef,
  optionCount,
}: {
  c: Case
  plan: PlacementPlan
  headingRef: HeadingRef
  optionCount: number
}) {
  const p = placementOf(c)
  const offers = c.providers?.offers.filter((o) => !o.confirmed).length ?? 0
  return (
    <>
      <div className="flex items-center gap-2">
        <Tag tone="red">At risk</Tag>
        <Tag tone="blue" live>
          Found by the agent at {plan.foundAt}
        </Tag>
      </div>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="pt-3 text-[44px] leading-[1.02] font-bold tracking-[-0.045em] focus:outline-none"
      >
        {surname(c)} leaves {weekdayLong(c.dischargeOn)}.
        {p.kind === 'offer' && (
          <>
            <br />
            The {offers === 1 ? 'only' : 'earliest'} offer starts {weekdayLong(p.admitOn)}.
          </>
        )}
      </h1>
      <p className="max-w-[66ch] pt-3 text-[16px] leading-snug text-body">
        The agent spotted a {p.kind === 'offer' ? `${p.gapDays}-day gap` : 'gap'} while checking provider replies, and
        has prepared {words(optionCount)} ways to close it. Nothing has been sent or booked.
      </p>
    </>
  )
}

function WithdrawnHeader({ c, plan, headingRef }: { c: Case; plan: PlacementPlan; headingRef: HeadingRef }) {
  const w = plan.withdrawal
  const fit = plan.options.filter((o) => o.kind === 'referral').length
  return (
    <>
      <div className="flex flex-col items-start gap-1.5 rounded-tile bg-red-tint px-8 py-4">
        <span className="rounded-tag bg-surface/70 px-2.5 py-1 text-[14px] font-semibold text-red">
          Plan changed · {w?.at}
        </span>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[36px] leading-tight font-bold tracking-[-0.04em] focus:outline-none"
        >
          {surname(c)}’s rehab offer was withdrawn.
        </h1>
        <p className="text-[17px] text-body">
          The agent re-checked {w?.rechecked} providers within 30 km in under a minute. {capitalise(words(fit))} can
          still take {surname(c)}.
        </p>
      </div>

      <h2 className="pt-3 pb-1 text-[22px] font-bold tracking-[-0.03em]">What changed</h2>
      <table className="w-full text-left text-[16px]">
        <tbody>
          {plan.changes.map((ch) => (
            <tr key={ch.label} className="border-t border-line align-top">
              <th scope="row" className="w-[16%] py-1.5 pr-4 font-semibold">
                {ch.label}
              </th>
              <td className="w-[42%] py-1.5 pr-4 text-muted">
                <s>{ch.before}</s>
                <span className="sr-only"> (no longer)</span>
              </td>
              <td className="py-1.5">{ch.after}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

function DecidedHeader({
  c,
  plan,
  option,
  headingRef,
}: {
  c: Case
  plan: PlacementPlan
  option: PlacementOption
  headingRef: HeadingRef
}) {
  const first = option.places?.[0]
  return (
    <>
      <div className="flex flex-col items-start gap-1.5 rounded-tile bg-green-tint px-8 py-5">
        <span className="rounded-tag bg-surface/70 px-2.5 py-1 text-[14px] font-semibold text-green">
          Place confirmed · {plan.decided?.at}
        </span>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[36px] leading-tight font-bold tracking-[-0.04em] focus:outline-none"
        >
          {surname(c)} has a place from {first ? weekdayLong(first.admitOn) : 'discharge day'}.
        </h1>
        <p className="text-[17px] text-body">
          You approved “{option.title}”.{' '}
          {(option.places ?? []).map((p) => `${p.provider} confirmed ${formatDayMonth(p.admitOn)}.`).join(' ')} The
          agent sent nothing else.
        </p>
      </div>
      <ul aria-label="What you approved" className="flex flex-col gap-2 pt-5">
        {option.steps.map((s) => (
          <li key={s.text} className="flex items-center gap-3 text-[16px]">
            <span
              aria-hidden
              className="grid size-6 place-items-center rounded-md bg-green-tint text-[13px] font-bold text-green"
            >
              ✓
            </span>
            {s.text}
          </li>
        ))}
      </ul>
      <div className="flex gap-2.5 pt-6">
        <Button variant="primary" asChild>
          <Link to="/">Back to the overview</Link>
        </Button>
        <Button asChild>
          <Link to="/timeline">See the timeline</Link>
        </Button>
      </div>
    </>
  )
}

const dotTone: Record<TrailEntry['tone'], string> = {
  grey: 'bg-muted',
  red: 'bg-red',
  blue: 'bg-blue',
  ink: 'bg-ink',
  green: 'bg-green',
}

/** What the agent may do on this case: its own work, and what each option here would ask of you. */
function casePermissions(plan: PlacementPlan): { level: Permission; actions: AgentAction[] }[] {
  const asked = [...new Set(plan.options.flatMap((o) => o.steps.map((s) => s.action)))]
  return [
    { level: 'own', actions: ['Search providers within 30 km', 'Draft referrals and questions'] },
    { level: 'ask', actions: asked.filter((a) => permissionFor(a) === 'ask') },
    {
      level: 'never',
      actions: AGENT_PERMISSIONS.filter((p) => p.level === 'never' && p.action === 'Change a discharge date').map(
        (p) => p.action,
      ),
    },
  ]
}

const levelTag: Record<Permission, { tone: 'blue' | 'ink' | 'red'; label: string }> = {
  own: { tone: 'blue', label: 'On its own' },
  ask: { tone: 'ink', label: 'Asks you' },
  never: { tone: 'red', label: 'Never' },
}

const listText = (actions: string[]) =>
  actions.map((a, i) => (i === 0 ? a : a.charAt(0).toLowerCase() + a.slice(1))).join(', ')

function AgentColumn({
  c,
  plan,
  simulating,
  onSimulate,
}: {
  c: Case
  plan: PlacementPlan
  simulating: boolean
  onSimulate: () => void
}) {
  // Show this phase's work; earlier steps fold away.
  const phaseStart =
    plan.state === 'withdrawn'
      ? plan.trail.findIndex((t) => t.at === plan.withdrawal?.at)
      : Math.max(0, plan.trail.length - 6)
  const start = Math.max(0, phaseStart)
  const earlier = plan.trail.slice(0, start)
  const recent = plan.trail.slice(start)
  const daysLeft = daysUntil(c.dischargeOn, NOW)

  return (
    <Tile className="flex min-h-0 flex-col px-7 pt-7 pb-6">
      <h2 className="text-[24px] font-bold tracking-[-0.03em]">What the agent did</h2>
      {earlier.length > 0 && (
        <details className="pt-2 text-[14px] text-muted">
          <summary className="cursor-pointer">
            {earlier.length} earlier {earlier.length === 1 ? 'step' : 'steps'}
          </summary>
          <Trail entries={earlier} />
        </details>
      )}
      <Trail entries={recent} />

      {plan.state === 'withdrawn' ? (
        <section className="mt-5 rounded-tile bg-surface-2 px-6 py-5">
          <h3 className="text-[17px] font-semibold">How it ranked them</h3>
          <p className="pt-2 text-[15px] leading-relaxed text-body">
            Covers discharge day first, then fewest moves for the patient, then distance from home. Options that depend
            on someone else’s answer come last.
          </p>
        </section>
      ) : (
        <section className="mt-5 rounded-tile bg-surface-2 px-5 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[16px] font-semibold">What it may do on this case</h3>
            <Link to="/agent" className="text-[14px] font-semibold whitespace-nowrap text-blue hover:underline">
              See all →
            </Link>
          </div>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 pt-3">
            {casePermissions(plan).map((row) => (
              <div key={row.level} className="contents">
                <dt>
                  <Tag tone={levelTag[row.level].tone} className="whitespace-nowrap">
                    {levelTag[row.level].label}
                  </Tag>
                </dt>
                <dd className="text-[14px] leading-snug text-body">{listText(row.actions)}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="mt-auto flex flex-col gap-2.5 pt-4">
        {plan.state === 'gap' ? (
          <>
            <p className="text-[14px] leading-snug text-muted">
              {capitalise(weekdayLong(c.dischargeOn))} is {daysLeft} {daysLeft === 1 ? 'day' : 'days'} away. Providers
              usually reply within a working day.
            </p>
            <section
              aria-label="Demo controls"
              className="flex flex-col gap-2 rounded-card border-2 border-dashed border-line-strong px-4 py-3"
            >
              <span className="text-[13px] font-semibold text-muted">Demo, not part of the product</span>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[14px] text-body">Jump to 15:20, later that day.</span>
                <Button size="sm" disabled={simulating} onClick={onSimulate} className="whitespace-nowrap">
                  {simulating ? 'Simulating…' : 'Simulate: offer withdrawn'}
                </Button>
              </div>
            </section>
          </>
        ) : (
          <p className="text-[15px] leading-snug text-muted">
            The agent reacts on its own, but it never replaces your decision. It only prepares the next one.
          </p>
        )}
      </div>
    </Tile>
  )
}

function Trail({ entries }: { entries: TrailEntry[] }) {
  return (
    <ol className="flex flex-col gap-2.5 pt-3">
      {entries.map((t, i) => (
        <li key={`${t.at}-${i}`} className="grid grid-cols-[44px_10px_minmax(0,1fr)] items-baseline gap-2.5">
          <span className="tabular text-[14px] text-muted">{t.at}</span>
          <span aria-hidden className={cn('size-2 -translate-y-0.5 rounded-full', dotTone[t.tone])} />
          <span className="text-[15px] leading-snug text-ink">{t.text}</span>
        </li>
      ))}
    </ol>
  )
}
