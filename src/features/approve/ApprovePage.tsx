import { DesignNote } from '../../components/ui/DesignNote'
import { usePageTitle } from '../../lib/usePageTitle'
import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { caseQuery, useApproveCase } from '../../api/queries'
import { CaseBar } from '../../components/layout/CaseBar'
import { Tile } from '../../components/ui/Tile'
import type { Case } from '../../data/types'
import { cn } from '../../lib/cn'
import { displayValue, proseDate, shortDate } from '../../lib/dates'
import { decisionsRemaining, reviewFields, sendBlocker } from '../../lib/decisions'
import {
  approvalSteps,
  approvedAsSuggested,
  decisionRows,
  effectiveDischarge,
  lateReason,
  listSummary,
  RADIUS_KM,
  recipientsFor,
  sendLabel,
  sharedFields,
  type Outcome,
} from './finalReview'

const route = getRouteApi('/cases/$caseId/approve')

/** Cases that have already gone to providers. */
const alreadySent = (c: Case) => c.status === 'sent' || c.status === 'placed' || c.status === 'atRisk'

/**
 * Final review and approval: what the coordinator decided, who receives the
 * referral and what they will see. The only screen that sends anything.
 */
export function ApprovePage() {
  const { caseId } = route.useParams()
  const { data: c } = useSuspenseQuery(caseQuery(caseId))
  usePageTitle('Final review', c.patient.name)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <CaseBar c={{ ...c, steps: approvalSteps(c) }} />
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_470px] grid-rows-[minmax(0,1fr)] gap-3.5">
        <DecisionsTile c={c} />
        <RecipientsPanel key={c.id} c={c} />
      </div>
    </div>
  )
}

const outcomeChip: Record<Outcome, string> = {
  Accepted: 'bg-green-tint text-green',
  Changed: 'bg-blue-tint text-blue',
  Added: 'bg-blue-tint text-blue',
  Confirmed: 'bg-blue-tint text-blue',
}

function DecisionsTile({ c }: { c: Case }) {
  const rows = decisionRows(c)
  const asSuggested = approvedAsSuggested(c)
  const decidedByYou = reviewFields(c).length
  const open = decisionsRemaining(c)
  const [showAll, setShowAll] = useState(false)
  const listId = useId()

  const sent = alreadySent(c)
  const checks = [
    { done: open === 0, text: 'Every field decided, none deferred' },
    {
      done: c.fields.every((f) => f.state !== 'confident' || f.sources.length > 0),
      text: 'Every value links back to its source',
    },
    { done: rows.length > 0, text: 'Your decisions are saved with the case' },
  ]

  return (
    <Tile className="flex min-h-0 flex-col relative overflow-y-auto px-9 pt-8 pb-7 short:pt-6 short:pb-5">
      <DesignNote screen="approve" id="changes" />
      <span className="text-[15px] text-muted">
        Final review · {sent ? `sent to ${c.providers?.contacted ?? 0} providers` : 'nothing has been sent'}
      </span>
      <h1 className="pt-2 text-[60px] leading-[0.95] font-bold tracking-[-0.05em] short:text-[52px]">
        {open > 0
          ? `${open} ${open === 1 ? 'decision' : 'decisions'} still open.`
          : `${sent ? 'Your' : 'Check your'} ${decidedByYou === 1 ? 'decision' : `${decidedByYou} decisions`}.`}
      </h1>
      <p className="max-w-[60ch] pt-3 text-[17px] leading-snug text-body short:pt-2 short:text-[16px]">
        {c.fields.length} fields extracted: {asSuggested.length} approved as suggested,{' '}
        {open > 0 ? `${open} still open.` : `${decidedByYou} decided by you.`} Providers only see the final values.
      </p>

      <table className="mt-5 w-full text-left short:mt-3">
        <thead>
          <tr className="text-[14px] text-muted">
            <th className="w-[19%] py-2 pr-3 font-medium">Field</th>
            <th className="w-[28%] py-2 pr-3 font-medium">Agent suggested</th>
            <th className="py-2 pr-3 font-medium">You chose</th>
            <th className="py-2 text-right font-medium">Based on</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.field.id} className="border-t border-line">
              <th scope="row" className="py-4 pr-3 text-[16px] font-semibold short:py-3">
                {r.field.label}
              </th>
              <td className="py-4 pr-3 text-[16px] text-body short:py-3">{displayValue(r.suggested)}</td>
              <td className="py-4 pr-3 short:py-3">
                <span className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      'rounded-tag px-2.5 py-1 text-[15px] font-semibold whitespace-nowrap',
                      outcomeChip[r.outcome],
                    )}
                  >
                    {displayValue(r.chosen)}
                  </span>
                  <span className="text-[15px] text-muted">
                    {r.outcome}
                    {r.reason && ` · ${r.reason}`}
                  </span>
                </span>
              </td>
              <td className="py-4 text-right text-[15px] whitespace-nowrap text-body short:py-3">{r.basedOn}</td>
            </tr>
          ))}
          {open > 0 && (
            <tr className="border-t border-line">
              <td colSpan={4} className="py-4 text-[15px] text-body">
                {open === 1 ? '1 field is' : `${open} fields are`} still open.{' '}
                <Link to="/cases/$caseId" params={{ caseId: c.id }} className="font-semibold text-blue hover:underline">
                  Decide in focus mode →
                </Link>
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="mt-6 grid grid-cols-2 gap-3.5 short:mt-4">
        <ul className="flex flex-col rounded-tile bg-surface-2 px-5 py-2">
          {checks.map((item) => (
            <li
              key={item.text}
              className="flex items-center gap-3 border-b border-line py-3 text-[16px] last:border-b-0"
            >
              <span
                aria-hidden
                className={cn(
                  'grid size-6 shrink-0 place-items-center rounded-md text-[13px] font-bold',
                  item.done ? 'bg-green-tint text-green' : 'border border-line-strong bg-surface',
                )}
              >
                {item.done && '✓'}
              </span>
              <span className={item.done ? 'text-ink' : 'text-muted'}>
                {item.text}
                <span className="sr-only">{item.done ? ' (done)' : ' (not yet)'}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 rounded-tile bg-surface-2 px-6 py-5">
          <h2 className="text-[17px] font-semibold">{asSuggested.length} approved as suggested</h2>
          <p className="text-[15px] leading-relaxed text-body">{listSummary(asSuggested.map((f) => f.label))}</p>
          <button
            type="button"
            aria-expanded={showAll}
            aria-controls={listId}
            onClick={() => setShowAll((v) => !v)}
            className="mt-auto self-start text-[15px] font-semibold text-blue hover:underline"
          >
            {showAll ? 'Hide them' : `Show all ${asSuggested.length}`}
          </button>
        </div>
      </div>

      <div id={listId} hidden={!showAll} className="mt-4 border-t border-line pt-3">
        <h2 className="pb-2 text-[15px] font-semibold">Approved as suggested</h2>
        <dl className="grid grid-cols-3 gap-x-6 gap-y-2.5">
          {asSuggested.map((f) => (
            <div key={f.id} className="flex min-w-0 flex-col">
              <dt className="text-[13px] text-muted">
                {f.label} · page {f.sources[0]?.page}
              </dt>
              <dd className="truncate text-[14px] text-ink" title={f.value}>
                {f.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* A firm bottom edge: the rule and one line say what sending means. */}
      <div className="mt-auto pt-6 short:pt-4">
        <p className="border-t border-line pt-4 text-[15px] leading-snug text-muted">
          Only you can send. Each send goes in the audit log, and you can withdraw a referral until a provider replies.
        </p>
      </div>
    </Tile>
  )
}

function RecipientsPanel({ c }: { c: Case }) {
  const approve = useApproveCase(c.id)
  const recipients = recipientsFor(c)
  const [ticked, setTicked] = useState(
    () => new Set(recipients.filter((r) => r.defaultChecked).map((r) => r.provider.id)),
  )
  const confirmRef = useRef<HTMLHeadingElement>(null)
  const reasonId = useId()

  const discharge = effectiveDischarge(c)
  const blocker = c.status === 'agent' ? 'The agent is still working on this letter.' : sendBlocker(c)
  const n = ticked.size

  useEffect(() => {
    if (approve.isSuccess) confirmRef.current?.focus()
  }, [approve.isSuccess])

  if (alreadySent(c)) {
    const contacted = c.providers?.contacted ?? 0
    const replied = c.providers?.replied ?? 0
    return (
      <BluePanel>
        <div role="status" className="flex flex-1 flex-col gap-4">
          <span className="text-[15px] font-medium">Recipients</span>
          <h2 ref={confirmRef} tabIndex={-1} className="text-[34px] leading-tight font-bold tracking-[-0.035em]">
            Referral sent to {contacted} {contacted === 1 ? 'provider' : 'providers'}.
          </h2>
          <p className="text-[17px] leading-snug">
            {replied === 0
              ? 'You can withdraw it until a provider replies.'
              : `${replied} of ${contacted} have replied.`}
          </p>
        </div>
        <Link
          to="/"
          className="mt-auto rounded-control border border-ink bg-ink py-4 text-center text-[16px] font-semibold text-white hover:bg-ink-2"
        >
          Back to the overview
        </Link>
      </BluePanel>
    )
  }

  const toggle = (id: string) =>
    setTicked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <BluePanel>
      <span className="text-[15px] font-medium">Recipients</span>
      <h2 className="pt-1 text-[32px] leading-tight font-bold tracking-[-0.035em] short:pt-0.5 short:text-[28px]">
        {n} of {recipients.length} matching providers
      </h2>
      <p className="pt-1.5 text-[16px] leading-snug">
        {c.aftercare} within {RADIUS_KM} km that can admit by {proseDate(discharge)}
      </p>

      {/* Only the provider list scrolls, inside its card: what they will see and the send button stay in view. */}
      <div className="relative mt-3.5 min-h-0 shrink overflow-y-auto rounded-tile bg-surface short:mt-2.5">
        <fieldset className="px-4 py-1 text-ink">
          <legend className="sr-only">Send to</legend>
          <ul>
            {recipients.map(({ provider: p, daysLate }) => {
              const checked = ticked.has(p.id)
              return (
                <li key={p.id} className="border-b border-line last:border-b-0">
                  <label className="flex cursor-pointer gap-3 py-2.5 short:py-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(p.id)}
                      className="mt-0.5 size-5 shrink-0 accent-ink"
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[16px]">
                        <b className="font-semibold">{p.name}</b>
                        <span className="text-muted"> · {p.distanceKm} km</span>
                      </span>
                      <span className="text-[14px] text-body">
                        Free from {shortDate(p.availableFrom)} · {p.why.join(' · ')}
                      </span>
                      {daysLate > 0 && (
                        <span className="text-[14px] font-semibold text-red">{lateReason(daysLate, checked)}</span>
                      )}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
      </div>

      <h3 className="pt-4 text-[15px] font-medium short:pt-3">What they’ll see</h3>
      <ul className="flex flex-wrap gap-2 pt-2">
        {sharedFields(c).map((s) => (
          <li key={s.id} className="rounded-tag border border-white/70 px-2.5 py-0.5 text-[14px] font-semibold">
            {s.label}
          </li>
        ))}
      </ul>
      <p className="pt-2.5 text-[14px] leading-snug">
        Not shared: the full letter and contact details, until a provider accepts.
      </p>

      <div className="relative mt-auto flex flex-col gap-2 pt-4 short:pt-3">
        <DesignNote screen="approve" id="gate" className="-top-3 -right-3" />
        {blocker ? (
          <div className="flex items-center justify-between gap-4 rounded-control bg-ink py-2.5 pr-2.5 pl-4">
            <p className="text-[15px] leading-snug font-semibold text-white">Sending is locked. {blocker}</p>
            <Link
              to="/cases/$caseId"
              params={{ caseId: c.id }}
              className="shrink-0 rounded-control border border-white bg-white px-4 py-2.5 text-[15px] font-semibold whitespace-nowrap text-ink hover:bg-blue-tint"
            >
              Back to focus mode
            </Link>
          </div>
        ) : (
          <>
            {n === 0 && (
              <p id={reasonId} className="text-[15px] font-semibold">
                Tick at least one provider to send.
              </p>
            )}
            {approve.isError && (
              <p role="alert" className="rounded-control bg-surface px-4 py-2.5 text-[15px] font-semibold text-red">
                Not sent. {approve.error.message}
              </p>
            )}
            <div className="flex flex-col gap-2 short:flex-row">
              <button
                type="button"
                disabled={n === 0 || approve.isPending}
                aria-describedby={n === 0 ? reasonId : undefined}
                onClick={() => approve.mutate([...ticked])}
                className="rounded-control border border-ink bg-ink py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-ink-2 disabled:opacity-60 short:flex-1"
              >
                {approve.isPending ? 'Sending…' : sendLabel(n)}
              </button>
              <Link
                to="/cases/$caseId"
                params={{ caseId: c.id }}
                className="rounded-control border border-white/80 py-3 text-center text-[16px] font-semibold whitespace-nowrap text-white hover:bg-white/10 short:px-5 short:py-3.5"
              >
                Back to review
              </Link>
            </div>
          </>
        )}
      </div>
    </BluePanel>
  )
}

/** The one solid-blue emphasis block on this screen. Text on it is full white. */
function BluePanel({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Recipients"
      className="relative flex min-h-0 flex-col rounded-tile bg-blue px-7 pt-7 pb-6 text-white"
    >
      <DesignNote screen="approve" id="recipients" className="top-3 right-3" />
      {children}
    </section>
  )
}
