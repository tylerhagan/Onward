import { DesignNote } from '../../components/ui/DesignNote'
import { usePageTitle } from '../../lib/usePageTitle'
import { useSuspenseQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { clearClosedGap, closedGapFor } from '../../lib/closedGaps'
import { Link } from '@tanstack/react-router'
import { casesQuery } from '../../api/queries'
import { Tag } from '../../components/ui/Tag'
import { Tile } from '../../components/ui/Tile'
import { NOW } from '../../data/cases'
import type { Case } from '../../data/types'
import { currentStepLabel, nextActionRoute } from '../../lib/caseLinks'
import { cn } from '../../lib/cn'
import { dayOfMonth, proseDate, scheduleRange, shortDate, weekdayShort } from '../../lib/dates'
import { decisionsRemaining } from '../../lib/decisions'
import { placementOf } from '../../lib/placement'
import { byUrgency, caseStatusMeta, type Tone } from '../../lib/status'
import {
  dayPct,
  isWeekend,
  nowUnits,
  rowGeometry,
  timelineRange,
  toPct,
  weekdayLong,
  type RowGeometry,
  type TimelineRange,
} from './geometry'

const PATIENT_COL = 'grid-cols-[250px_minmax(0,1fr)]'

/** The word beside a discharge node: what is happening to this case, in its status tone. */
function statusLabel(c: Case): { tone: Tone; text: string } {
  const p = placementOf(c)
  switch (c.status) {
    case 'atRisk':
      return {
        tone: 'red',
        text:
          p.kind === 'offer' && p.gapDays > 0
            ? `Offer starts ${shortDate(p.admitOn)} · ${p.gapDays}-day gap →`
            : 'No place yet →',
      }
    case 'blocked':
      return { tone: 'red', text: `Blocked, page ${c.document.unreadablePages.join(', ')}` }
    case 'check': {
      const n = decisionsRemaining(c)
      return { tone: 'ink', text: n === 0 ? 'Ready to send' : `Check ${n} ${n === 1 ? 'field' : 'fields'}` }
    }
    case 'agent':
      return { tone: 'blue', text: c.summary }
    case 'sent':
      return { tone: 'grey', text: 'Waiting on providers' }
    case 'placed':
      return { tone: 'green', text: 'Placed' }
  }
}

const nodeTone: Record<Tone, string> = {
  ink: 'border-ink text-ink bg-surface',
  red: 'border-red text-red bg-surface',
  blue: 'border-blue text-blue bg-surface',
  green: 'border-green text-green bg-surface',
  grey: 'border-muted text-muted bg-surface',
}

/** What a screen reader hears for a row, since the bar itself is drawn. */
function describe(c: Case, g: RowGeometry) {
  const parts = [
    `${c.patient.name}, ${c.patient.age}.`,
    `In hospital since ${proseDate(c.admittedOn)}, leaves ${weekdayLong(c.dischargeOn)} ${proseDate(c.dischargeOn)}.`,
  ]
  if (g.offer && g.gap) parts.push(`Offer from ${proseDate(g.offer.admitOn)}, a ${g.gap.days}-day gap after discharge.`)
  else if (g.offer) parts.push(`Offer from ${proseDate(g.offer.admitOn)}, not confirmed.`)
  parts.push(`${statusLabel(c).text.replace(' →', '')}.`)
  return parts.join(' ')
}

export function TimelinePage() {
  const { data: cases } = useSuspenseQuery(casesQuery())
  usePageTitle('Who leaves when')
  const range = timelineRange(cases, NOW)
  const first = range.days[0]
  const last = range.days.at(-1)

  const atRisk = cases.filter((c) => c.status === 'atRisk')
  const needsDecision = cases.filter((c) => caseStatusMeta[c.status].needsYou && c.status !== 'atRisk')
  const onTrack = cases.length - atRisk.length - needsDecision.length

  const rangeLabel = first && last ? scheduleRange(first, last) : ''

  return (
    <Tile className="flex min-h-0 flex-1 flex-col px-7 pt-6 pb-5 short:pt-5 short:pb-4">
      <header className="flex items-start justify-between gap-8 pb-5 short:pb-3">
        <div className="flex flex-col gap-1">
          <span className="text-[15px] text-muted">
            {rangeLabel} · {cases.length} patients
          </span>
          <h1 className="text-[72px] leading-[0.95] font-bold tracking-[-0.055em] short:text-[60px]">
            Who leaves when<span className="text-blue">.</span>
          </h1>
        </div>
        <dl className="flex gap-2.5">
          <CountTile label="At risk" value={atRisk.length} className="bg-red-tint text-red" />
          <CountTile label="Needs a decision" value={needsDecision.length} className="bg-[#e4e6eb] text-ink" />
          <CountTile label="On track" value={onTrack} className="bg-surface-2 text-ink" />
        </dl>
      </header>

      <Chart cases={cases} range={range} />

      <Footer cases={cases} />
    </Tile>
  )
}

function CountTile({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className={cn('flex min-w-[128px] flex-col gap-1 rounded-tile px-4 pt-3 pb-3.5', className)}>
      <dt className="text-[14px] font-medium">{label}</dt>
      <dd className="text-[44px] leading-none font-bold tracking-[-0.04em] short:text-[36px]">{value}</dd>
    </div>
  )
}

function Chart({ cases, range }: { cases: Case[]; range: TimelineRange }) {
  const nowPct = toPct(nowUnits(NOW, range), range)
  const today = NOW.toDateString()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Day header */}
      <div className={cn('grid rounded-card bg-surface-2', PATIENT_COL)}>
        <span className="px-6 pt-3.5 text-[14px] text-muted short:pt-2.5">Patient</span>
        <div className="relative flex">
          {range.days.map((d) => {
            const isToday = d.toDateString() === today
            return (
              <div
                key={d.toISOString()}
                className={cn('flex-1 px-2.5 pt-3.5 pb-3 short:pt-2.5 short:pb-2', isToday ? 'text-blue' : '')}
              >
                <div className={cn('text-[14px]', isToday ? 'font-medium' : 'text-muted')}>{weekdayShort(d)}</div>
                <div className="text-[22px] leading-tight font-medium tracking-[-0.02em]">{dayOfMonth(d)}</div>
              </div>
            )
          })}
          <span
            className="absolute bottom-0 -translate-x-1/2 translate-y-1/3 rounded-md bg-blue px-1.5 py-0.5 text-[11px] font-semibold text-white"
            style={{ left: `${nowPct}%` }}
          >
            Now
          </span>
        </div>
      </div>

      {/* Rows over the day grid. The days run down to a firm rule, so spare height reads as open calendar. */}
      <div className="relative flex-1 border-b-2 border-ink">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-[250px] flex">
          {range.days.map((d) => (
            <div key={d.toISOString()} className={cn('flex-1 border-l border-line', isWeekend(d) && 'bg-[#f3f4f6]')} />
          ))}
          <div className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-blue" style={{ left: `${nowPct}%` }} />
        </div>

        <DesignNote screen="timeline" id="offer" className="top-[150px] right-2" />
        <ol aria-label="Patients, admission to planned discharge" className="relative flex flex-col">
          {cases.map((c) => (
            <Row key={c.id} c={c} range={range} />
          ))}
        </ol>
      </div>
    </div>
  )
}

function Row({ c, range }: { c: Case; range: TimelineRange }) {
  const g = rowGeometry(c, range, NOW)
  const label = statusLabel(c)
  const tone = caseStatusMeta[c.status].tone
  const risk = c.status === 'atRisk'
  // A gap the coordinator just closed plays closing once, then the row is in its usual end state.
  const reduce = useReducedMotion()
  const [closing, setClosing] = useState(() => {
    const from = closedGapFor(c.id)
    return from && !reduce ? { pct: dayPct(from, range), day: Number(from.slice(8)) } : null
  })
  useEffect(() => {
    clearClosedGap(c.id)
  }, [c.id])

  return (
    <li
      data-testid={`row-${c.id}`}
      className={cn('relative grid h-[67px] items-center border-b border-line short:h-[60px]', PATIENT_COL)}
    >
      <div className="flex min-w-0 flex-col">
        <Link
          to={nextActionRoute(c)}
          params={{ caseId: c.id }}
          className="text-[19px] leading-tight font-semibold tracking-[-0.02em] after:absolute after:inset-0 after:rounded-card hover:text-blue focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-blue"
        >
          <span aria-hidden>
            {c.patient.name} <span className="font-normal text-muted">{c.patient.age}</span>
          </span>
          <span className="sr-only">{describe(c, g)}</span>
        </Link>
        <span aria-hidden className="truncate text-[14px] text-muted">
          {c.aftercare} · {currentStepLabel(c)}
        </span>
      </div>

      <div aria-hidden className="relative h-full">
        {/* Time so far */}
        <div
          className={cn(
            'absolute top-1/2 flex h-[22px] -translate-y-1/2 items-center bg-ink pl-2.5 text-[12.5px] font-semibold whitespace-nowrap text-white',
            !g.clipped && 'rounded-l-full',
          )}
          style={{ left: `${g.startPct}%`, width: `${g.nowPct - g.startPct}%` }}
        >
          {g.clipped && `← since ${shortDate(c.admittedOn)}`}
        </div>
        {/* Remaining stay */}
        <div
          className={cn('absolute top-1/2 h-[22px] -translate-y-1/2', risk ? 'bg-red-tint' : 'bg-canvas-dim')}
          style={{ left: `${g.nowPct}%`, width: `${Math.max(0, g.endPct - g.nowPct)}%` }}
        />

        {g.gap && (
          <div
            data-testid="gap-line"
            className="absolute top-1/2 h-0 -translate-y-1/2 border-t-2 border-dashed border-red"
            style={{ left: `${g.gap.fromPct}%`, width: `${g.gap.toPct - g.gap.fromPct}%` }}
          />
        )}
        {g.offer && (
          <span
            data-testid="offer"
            className="absolute top-1/2 grid size-[28px] -translate-1/2 place-items-center rounded-full border-2 border-dashed border-red bg-surface text-[12.5px] font-bold text-red"
            style={{ left: `${g.offer.pct}%` }}
          >
            {Number(g.offer.admitOn.slice(8))}
          </span>
        )}

        {closing && <GapClosing fromPct={closing.pct} day={closing.day} toPct={g.endPct} onDone={() => setClosing(null)} />}

        {/* Discharge node */}
        <span
          data-testid="discharge"
          className={cn(
            'absolute top-1/2 grid size-[32px] -translate-1/2 place-items-center rounded-full border-2 text-[13.5px] font-bold',
            risk ? 'border-red bg-red text-white' : nodeTone[tone],
          )}
          style={{ left: `${g.endPct}%` }}
        >
          {Number(c.dischargeOn.slice(8))}
        </span>

        <span
          data-testid="status-label"
          className={cn('absolute top-1/2 -translate-y-1/2', g.labelBefore && '-translate-x-full')}
          style={{
            left: `calc(${g.offer && !g.labelBefore ? Math.max(g.endPct, g.offer.pct) : g.endPct}% ${g.labelBefore ? '- 24px' : '+ 24px'})`,
          }}
        >
          <Tag tone={label.tone} className="text-[15px]">
            {label.text}
          </Tag>
        </span>
      </div>
    </li>
  )
}

/**
 * The gap closing: the dashed red line shortens to nothing as the offer's circle slides onto discharge day
 * and turns solid, a place rather than an offer. About 500 ms; skipped with prefers-reduced-motion.
 */
function GapClosing({ fromPct, toPct, day, onDone }: { fromPct: number; toPct: number; day: number; onDone: () => void }) {
  const ease = [0.2, 0.8, 0.2, 1] as const
  return (
    <>
      <motion.div
        data-testid="gap-closing"
        className="absolute top-1/2 h-0 -translate-y-1/2 border-t-2 border-dashed border-red"
        style={{ left: `${toPct}%` }}
        initial={{ width: `${fromPct - toPct}%` }}
        animate={{ width: '0%' }}
        transition={{ duration: 0.5, ease }}
      />
      <motion.span
        className="absolute top-1/2 grid size-[28px] -translate-1/2 place-items-center rounded-full border-2 border-dashed border-red bg-surface text-[12.5px] font-bold text-red"
        initial={{ left: `${fromPct}%` }}
        animate={{ left: `${toPct}%` }}
        transition={{ duration: 0.5, ease }}
        onAnimationComplete={onDone}
      >
        {day}
        <motion.span
          className="absolute -inset-[2px] grid place-items-center rounded-full border-2 border-green bg-green-tint text-green"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2, delay: 0.3 }}
        >
          {day}
        </motion.span>
      </motion.span>
    </>
  )
}

function Footer({ cases }: { cases: Case[] }) {
  const urgent = cases.filter((c) => c.status === 'atRisk').sort(byUrgency)[0]
  const p = urgent ? placementOf(urgent) : null
  const offers = urgent?.providers?.offers.filter((o) => !o.confirmed).length ?? 0

  return (
    <footer className="relative flex flex-wrap items-center justify-between gap-x-5 gap-y-2 pt-4 text-[15px] text-body">
      <DesignNote screen="timeline" id="one-action" className="-top-3 -left-3" />
      <ul aria-label="Key" className="flex shrink-0 items-center gap-5 whitespace-nowrap">
        <li className="flex shrink-0 items-center gap-2">
          <span aria-hidden className="h-2.5 w-7 rounded-full bg-ink" />
          Time in hospital so far
        </li>
        <li className="flex shrink-0 items-center gap-2">
          <span aria-hidden className="h-2.5 w-7 rounded-full bg-canvas-dim" />
          Remaining stay
        </li>
        <li className="flex shrink-0 items-center gap-2">
          <span aria-hidden className="size-4 rounded-full border-2 border-ink" />
          Planned discharge
        </li>
        <li className="flex shrink-0 items-center gap-2">
          <span aria-hidden className="size-4 rounded-full border-2 border-dashed border-red" />
          Offer, not confirmed
        </li>
      </ul>

      {urgent ? (
        <p data-testid="risk-callout">
          <b className="font-semibold text-red">{urgent.patient.name}</b> leaves {weekdayLong(urgent.dischargeOn)},{' '}
          {p?.kind === 'offer' && p.gapDays > 0
            ? `but the ${offers === 1 ? 'only' : 'earliest'} offer starts ${weekdayLong(p.admitOn)}. `
            : 'with no place confirmed. '}
          <Link
            to={nextActionRoute(urgent)}
            params={{ caseId: urgent.id }}
            className="font-semibold text-blue hover:underline"
          >
            {p?.kind === 'offer' && p.gapDays > 0 ? 'Find a bridging place →' : 'Find a place →'}
          </Link>
        </p>
      ) : (
        <p>No discharge is at risk.</p>
      )}
    </footer>
  )
}
