import { DesignNote } from '../../components/ui/DesignNote'
import { IntroCard } from './IntroCard'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { casesQuery, eventsQuery } from '../../api/queries'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import { Tile } from '../../components/ui/Tile'
import { NOW } from '../../data/cases'
import type { Case } from '../../data/types'
import { currentStepLabel, nextActionRoute } from '../../lib/caseLinks'
import { daysUntil, scheduleDay, shortDate, whenDay } from '../../lib/dates'
import { placementOf } from '../../lib/placement'
import { byUrgency, caseStatusMeta } from '../../lib/status'
import { usePageTitle } from '../../lib/usePageTitle'

/** Why a case is in the hero list, short enough to keep each line to one row: "2-day gap", "offer withdrawn". */
function heroReason(c: Case) {
  if (c.placement?.state === 'withdrawn') return 'offer withdrawn'
  const p = placementOf(c)
  if (p.kind === 'offer' && p.gapDays > 0) return `${p.gapDays}-day gap`
  return c.summary.toLowerCase()
}

const placementTag = (c: Case) => {
  const p = placementOf(c)
  if (p.kind === 'confirmed')
    return (
      <Tag className="py-0.5 text-label" tone="green">
        Confirmed
      </Tag>
    )
  if (p.kind === 'offer' && p.gapDays > 0)
    return (
      <Tag className="py-0.5 text-label" tone="red">
        {p.gapDays}-day gap
      </Tag>
    )
  if (p.kind === 'offer')
    return (
      <Tag className="py-0.5 text-label" tone="grey">
        Offer
      </Tag>
    )
  return (
    <Tag className="py-0.5 text-label" tone="grey">
      Not sent
    </Tag>
  )
}

const leavesIn = (c: Case) => {
  const d = daysUntil(c.dischargeOn, NOW)
  return d === 1 ? '1 day' : `${d} days`
}

export function OverviewPage() {
  const { data: cases } = useSuspenseQuery(casesQuery())
  const { data: events } = useSuspenseQuery(eventsQuery())
  usePageTitle('Overview')

  const queue = [...cases].sort(byUrgency)
  const needsYou = queue.filter((c) => caseStatusMeta[c.status].needsYou)
  const working = queue.filter((c) => c.status === 'agent')
  const [first] = needsYou

  const byDischarge = [...cases].sort((a, b) => a.dischargeOn.localeCompare(b.dischargeOn))
  const confirmed = cases.filter((c) => placementOf(c).kind === 'confirmed').length

  return (
    <div className="grid min-h-0 flex-1 grid-cols-12 grid-rows-[292px_minmax(0,1fr)] gap-3.5">
      <IntroCard />
      {/* Hero: what needs the coordinator, in one glance */}
      <Tile className="relative col-span-6 flex flex-col justify-between !bg-blue p-7 text-white">
        <DesignNote screen="overview" id="urgency" />
        <div className="flex items-center justify-between">
          <span className="text-body font-medium text-white">Good afternoon, Sandra</span>
          <span className="rounded-tag border border-white/50 px-2.5 py-1 text-small font-semibold">Needs you</span>
        </div>
        <div className="flex items-end gap-7">
          <span
            className="text-hero leading-[0.76] font-bold tracking-[-0.07em]"
            aria-label={`${needsYou.length} cases need you`}
          >
            {needsYou.length}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-3 pb-0.5">
            <ol className="text-body leading-snug text-white">
              {needsYou.map((c, i) => (
                <li key={c.id} data-testid="hero-line" className="grid grid-cols-[22px_1fr] gap-2 py-1">
                  <span className="font-bold opacity-70">{i + 1}</span>
                  <span>
                    <b>{c.patient.name}</b> · leaves {whenDay(c.dischargeOn, NOW)}, {heroReason(c)}
                  </span>
                </li>
              ))}
            </ol>
            {first && (
              <div className="flex items-center gap-3.5">
                <Button
                  size="md"
                  className="border-white bg-white text-ink hover:border-ink hover:bg-ink hover:text-white"
                  asChild
                >
                  <Link to={nextActionRoute(first)} params={{ caseId: first.id }}>
                    Start with {first.patient.name.split(' ').at(-1)} →
                  </Link>
                </Button>
                <span className="text-label text-white">Ordered by discharge risk, then date</span>
              </div>
            )}
          </div>
        </div>
      </Tile>

      <Tile className="col-span-3 flex flex-col justify-between px-6 py-7">
        <div className="flex items-center justify-between">
          <span className="text-label font-medium text-muted">Agent working</span>
          <span aria-hidden className="size-2 rounded-full bg-blue shadow-[0_0_0_4px_rgba(31,92,255,.18)]" />
        </div>
        <span className="text-display leading-[0.8] font-bold tracking-[-0.06em]">{working.length}</span>
        <ul className="border-t border-line pt-3 text-body leading-snug">
          {working.map((c) => (
            <li key={c.id}>
              {c.summary.replace('Agent ', '').replace(/^./, (m) => m.toUpperCase())} · {c.patient.name}
            </li>
          ))}
        </ul>
      </Tile>

      <Tile className="col-span-3 flex flex-col overflow-hidden px-[22px] pt-5 pb-2">
        <div className="flex items-baseline justify-between gap-3 pb-2">
          <span data-testid="places-label" className="whitespace-nowrap text-label font-medium text-muted">
            Places by discharge day
          </span>
          <span data-testid="places-count" className="text-small whitespace-nowrap text-muted">
            <b className="text-subheading tracking-[-0.03em] text-ink">{confirmed}</b> of {cases.length} confirmed
          </span>
        </div>
        <ul>
          {byDischarge.map((c) => (
            <li
              key={c.id}
              className="grid grid-cols-[52px_1fr_auto] items-center gap-2.5 border-t border-line py-[5px] text-small"
            >
              <span className="text-muted">{scheduleDay(c.dischargeOn)}</span>
              <span className="font-semibold">{c.patient.name}</span>
              {placementTag(c)}
            </li>
          ))}
        </ul>
      </Tile>

      {/* Queue */}
      <Tile className="relative col-span-9 flex flex-col overflow-hidden px-7 py-6">
        <DesignNote screen="overview" id="tones" />
        <div className="flex items-center justify-between pb-3">
          <h1 className="text-heading font-bold">Discharge queue</h1>
          <span className="text-label text-muted">Most urgent first · needs you highlighted</span>
        </div>
        <table className="w-full border-separate border-spacing-y-1.5 text-left">
          <thead>
            <tr className="text-label text-muted">
              <th className="w-10 px-3 py-2 font-medium">No.</th>
              <th className="px-3 py-2 font-medium">Patient</th>
              <th className="w-24 px-3 py-2 font-medium">Discharge</th>
              <th className="w-24 px-3 py-2 font-medium whitespace-nowrap">Leaves in</th>
              <th className="px-3 py-2 font-medium">Aftercare</th>
              <th className="w-28 px-3 py-2 font-medium">Step</th>
              <th className="px-3 py-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {queue.map((c, i) => {
              const meta = caseStatusMeta[c.status]
              return (
                <tr key={c.id} className={meta.needsYou ? '[&>td]:bg-surface-2' : ''}>
                  <td className="tabular rounded-l-card px-3 py-[15px] text-label text-subtle">
                    {String(i + 1).padStart(2, '0')}
                  </td>
                  <td className="px-3 py-[15px] text-body font-semibold tracking-[-0.02em]">
                    {meta.needsYou ? (
                      <Link to={nextActionRoute(c)} params={{ caseId: c.id }} className="hover:text-blue">
                        {c.patient.name}
                      </Link>
                    ) : (
                      c.patient.name
                    )}{' '}
                    <span className="font-normal text-muted">{c.patient.age}</span>
                  </td>
                  <td className="tabular px-3 py-[15px] text-body tracking-[-0.02em]">{shortDate(c.dischargeOn)}</td>
                  <td
                    className={`px-3 py-[15px] text-small ${c.status === 'atRisk' ? 'font-semibold text-red' : 'text-copy'}`}
                  >
                    {leavesIn(c)}
                  </td>
                  <td className="px-3 py-[15px] text-body">{c.aftercare}</td>
                  <td className="px-3 py-[15px] text-small text-copy">{currentStepLabel(c)}</td>
                  <td className="rounded-r-card px-3 py-[15px]">
                    <Tag tone={meta.tone} live={c.status === 'agent'}>
                      {c.summary}
                      {meta.needsYou && ' →'}
                    </Tag>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Tile>

      {/* Agent log: commentary in the margin, straight on the canvas, so it never competes with the work in tiles. */}
      <section
        aria-labelledby="agent-log-title"
        aria-live="polite"
        className="relative col-span-3 flex flex-col overflow-hidden p-6"
      >
        <DesignNote screen="overview" id="log" />
        <div className="flex items-baseline justify-between pb-3">
          <h2 id="agent-log-title" className="text-subheading font-bold tracking-[-0.03em]">
            Agent log
          </h2>
          <span className="rounded-tag bg-blue-tint px-2.5 py-1 text-label font-semibold text-blue">Live</span>
        </div>
        <ol>
          {events.slice(0, 5).map((e) => (
            <li key={e.id} className="grid grid-cols-[46px_1fr] gap-2.5 border-t border-line-strong py-3">
              <span className="tabular text-label text-muted">{e.at}</span>
              <span className="text-small leading-snug text-ink">{e.text}</span>
            </li>
          ))}
        </ol>
        <p className="mt-auto border-t border-line-strong pt-3 text-label leading-normal text-muted">
          Nothing reaches a provider without your approval.
        </p>
      </section>
    </div>
  )
}
