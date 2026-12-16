import { stateNotes } from '../../content/designNotes'
import { hasFailedPage } from '../../lib/pages'
import { DesignNote } from '../../components/ui/DesignNote'
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { caseQuery, casesQuery, useDecideField, useOverrideReason } from '../../api/queries'
import { Button } from '../../components/ui/Button'
import { Tile } from '../../components/ui/Tile'
import { NOW } from '../../data/cases'
import type { Case, Decision, ExtractedField, SourceRef } from '../../data/types'
import { focusQueueRoute } from '../../lib/caseLinks'
import { cn } from '../../lib/cn'
import { daysUntil } from '../../lib/dates'
import {
  decisionLabel,
  decisionsLeftText,
  decisionsRemaining,
  fieldCounts,
  needsDecision,
  reviewFields,
} from '../../lib/decisions'
import { FieldCard } from './FieldCard'
import { caseActions, currentSource, isReviewable, needsYouQueue, nextToReview, type FieldAction } from './fieldActions'
import { FocusQueue } from './FocusQueue'
import { SourcePanel } from './SourcePanel'
import { usePageTitle } from '../../lib/usePageTitle'

const route = getRouteApi('/cases/$caseId/')

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

/**
 * Focus mode: one case at a time, every option on a key, the source following
 * whichever field you are on. Approving here confirms your decisions and moves
 * on; nothing is sent until the final review.
 */
export function FocusPage() {
  const { caseId } = route.useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data: current } = useSuspenseQuery(caseQuery(caseId))
  usePageTitle('Focus mode', current.patient.name)
  const { data: list } = useSuspenseQuery(casesQuery())
  const [announcement, setAnnouncement] = useState('')

  // The single-case query is fresher than the list right after a decision.
  const cases = list.map((x) => (x.id === current.id ? current : x))
  const queue = needsYouQueue(cases)
  const next = nextToReview(cases, current.id)

  // Prefetch the neighbours so J, K and Enter feel instant.
  const i = queue.findIndex((c) => c.id === caseId)
  const neighbours = [queue[i - 1], queue[i + 1], next].flatMap((c) => (c ? [c.id] : [])).join(',')
  useEffect(() => {
    for (const id of neighbours.split(',').filter(Boolean)) void qc.prefetchQuery(caseQuery(id))
  }, [neighbours, qc])

  const goTo = (c: Case, message: string) => {
    setAnnouncement(message)
    void navigate({ to: focusQueueRoute(c), params: { caseId: c.id } })
  }

  const moveCase = (step: 1 | -1) => {
    const target = queue[i + step]
    if (!target) {
      setAnnouncement(step === 1 ? 'This is the last case in the queue.' : 'This is the first case in the queue.')
      return
    }
    goTo(target, `${target.patient.name}: ${target.summary}.`)
  }

  const approve = () => {
    if (next) {
      goTo(
        next,
        `${current.patient.name} approved. Next: ${next.patient.name}, ${decisionsLeftText(decisionsRemaining(next))}.`,
      )
    } else {
      setAnnouncement(`${current.patient.name} approved. Final review.`)
      void navigate({ to: '/cases/$caseId/approve', params: { caseId: current.id } })
    }
  }

  return (
    <div className="grid min-h-0 flex-1 grid-cols-[266px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-5 pt-1">
      {/* Dims everything but the case. */}
      <div aria-hidden className="fixed inset-0 -z-10 bg-canvas-dim" />
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <FocusQueue cases={cases} currentId={current.id} />

      {isReviewable(current) ? (
        <FocusCase
          key={current.id}
          c={current}
          next={next}
          stackDepth={Math.min(2, queue.length - 1)}
          announce={setAnnouncement}
          onMoveCase={moveCase}
          onApprove={approve}
        />
      ) : (
        <Tile className="flex flex-col items-start gap-4 self-start p-10">
          <h1 className="text-heading font-bold">{current.patient.name} has no fields to review</h1>
          <p className="max-w-[56ch] text-[16px] text-body">
            {current.summary}. Focus mode is for checking a discharge letter field by field.
          </p>
          {current.status !== 'atRisk' ? (
            <Button asChild>
              <Link to="/">Back to the overview</Link>
            </Button>
          ) : (
            <Button variant="primary" asChild>
              <Link to="/cases/$caseId/placement" params={{ caseId: current.id }}>
                Open the placement problem
              </Link>
            </Button>
          )}
        </Tile>
      )}
    </div>
  )
}

interface FocusCaseProps {
  c: Case
  next: Case | undefined
  stackDepth: number
  announce: (message: string) => void
  onMoveCase: (step: 1 | -1) => void
  onApprove: () => void
}

function FocusCase({ c, next, stackDepth, announce, onMoveCase, onApprove }: FocusCaseProps) {
  const reduceMotion = useReducedMotion()
  const decide = useDecideField(c.id)
  const overrideReason = useOverrideReason(c.id)
  const fields = reviewFields(c)
  const actions = caseActions(c)
  const counts = fieldCounts(c)
  const remaining = decisionsRemaining(c)
  const decided = fields.length - remaining
  const leavesIn = daysUntil(c.dischargeOn, NOW)

  const [activeId, setActiveId] = useState(() => (fields.find(needsDecision) ?? fields[0])?.id)
  const [inputFor, setInputFor] = useState<{ fieldId: string; action: Extract<FieldAction, { kind: 'input' }> } | null>(
    null,
  )
  const [preview, setPreview] = useState<SourceRef | null>(null)
  const cardRefs = useRef(new Map<string, HTMLElement>())
  const approveRef = useRef<HTMLButtonElement>(null)

  const active = fields.find((f) => f.id === activeId) ?? fields[0]

  const focusField = (id: string) => {
    setActiveId(id)
    cardRefs.current.get(id)?.focus()
  }

  /** After a decision: the next field still open, wrapping round; when none, the approve button. */
  const advanceFrom = (updated: Case, fieldId: string) => {
    const open = reviewFields(updated)
    const i = open.findIndex((f) => f.id === fieldId)
    const target = [...open.slice(i + 1), ...open.slice(0, i + 1)].find(needsDecision)
    if (target) focusField(target.id)
    // The button is still disabled until this render commits, so focus it afterwards.
    else setFocusApprove(true)
  }

  const [focusApprove, setFocusApprove] = useState(false)
  useEffect(() => {
    if (focusApprove && remaining === 0) {
      approveRef.current?.focus()
      setFocusApprove(false)
    }
  }, [focusApprove, remaining])

  const submit = (field: ExtractedField, decision: Decision) => {
    if (decide.isPending) return
    setInputFor(null)
    decide.mutate(
      { fieldId: field.id, decision },
      {
        onSuccess: (updated) => {
          const left = decisionsRemaining(updated)
          const stillOpen = decision.kind === 'deferred' ? ' Still open.' : ''
          announce(`${field.label}: ${decisionLabel(decision)}.${stillOpen} ${decisionsLeftText(left)}.`)
          advanceFrom(updated, field.id)
        },
        onError: () => announce(`Couldn't save the decision on ${field.label.toLowerCase()}. Try again.`),
      },
    )
  }

  const run = (field: ExtractedField, action: FieldAction) => {
    setActiveId(field.id)
    if (action.kind === 'input') setInputFor({ fieldId: field.id, action })
    else submit(field, action.decision)
  }

  const tryApprove = () => {
    if (remaining > 0) {
      const first = fields.find(needsDecision)
      announce(`${decisionsLeftText(remaining)}.${first ? ` Next: ${first.label}.` : ''}`)
      if (first) focusField(first.id)
      return
    }
    onApprove()
  }

  /** Number keys run across the case; letters act on the field in focus, else the first open field that has them. */
  const findAction = (key: string): [ExtractedField, FieldAction] | null => {
    const candidates = active ? [active, ...fields.filter((f) => f !== active && needsDecision(f)), ...fields] : fields
    const ordered = /^\d$/.test(key) ? fields : candidates
    for (const f of ordered) {
      const a = actions.get(f.id)?.find((x) => x.key === key)
      if (a) return [f, a]
    }
    return null
  }

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    const target = e.target instanceof HTMLElement ? e.target : null
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
    const key = e.key.length === 1 ? e.key.toUpperCase() : e.key

    if (key === 'J' || key === 'K') {
      e.preventDefault()
      onMoveCase(key === 'J' ? 1 : -1)
      return
    }
    if (key === 'Enter') {
      // Buttons and links handle Enter themselves.
      if (target?.closest('button, a, summary')) return
      e.preventDefault()
      tryApprove()
      return
    }
    const found = findAction(key)
    if (found) {
      e.preventDefault()
      run(...found)
    }
  })

  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKeyDown(e)
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // The source follows focus: a hovered or focused option first, then what was chosen, then the suggestion.
  const source = currentSource(active, active ? (actions.get(active.id) ?? []) : [], preview)

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-3">
      <div className="flex shrink-0 items-center justify-between gap-6 px-1 text-[15px] text-muted">
        <div className="flex items-center gap-4">
          <span id="decided-count">
            Field decisions · {decided} of {fields.length} decided
          </span>
          <span aria-hidden className="flex gap-1">
            {fields.map((f) => (
              <span key={f.id} className={cn('h-1 w-7 rounded-full', needsDecision(f) ? 'bg-[#c4c8d1]' : 'bg-ink')} />
            ))}
          </span>
        </div>
        <span>
          {next
            ? `Next case: ${next.patient.name}, ${lowerFirst(next.summary)}`
            : 'No other case is waiting on field decisions'}
        </span>
      </div>

      {/* Clip only the slide-in, not the shadow: the margin stays inside the page padding. */}
      <div className="relative flex min-h-0 flex-col overflow-x-clip pb-6 [overflow-clip-margin:20px]">
        {/* The next cases, stacked behind this one. */}
        {stackDepth >= 2 && (
          <div aria-hidden className="absolute inset-x-10 bottom-0 h-16 rounded-b-tile bg-surface/45" />
        )}
        {stackDepth >= 1 && (
          <div aria-hidden className="absolute inset-x-5 bottom-3 h-16 rounded-b-tile bg-surface/70" />
        )}

        <motion.section
          aria-labelledby="focus-case-title"
          initial={{ opacity: 0, x: reduceMotion ? 0 : 32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="relative grid min-h-0 grid-cols-[minmax(0,1fr)_340px] grid-rows-[minmax(0,1fr)] overflow-hidden rounded-[28px] bg-surface shadow-[0_24px_60px_-28px_rgba(11,11,12,.28)]"
        >
          <div className="flex min-h-0 min-w-0 flex-col gap-3 px-7 pt-6 pb-5 short:pt-5 short:pb-4">
            <header className="flex shrink-0 items-start justify-between gap-6">
              <div className="flex flex-col gap-1.5">
                <span className="text-[15px] text-muted">
                  {c.aftercare} · Case {c.reference}
                </span>
                <h1
                  id="focus-case-title"
                  className="text-[60px] leading-[0.95] font-bold tracking-[-0.055em] short:text-[52px]"
                >
                  {c.patient.name}
                  <span className="font-normal text-muted">, {c.patient.age}</span>
                </h1>
              </div>
              <div className="flex flex-col items-end rounded-tile bg-surface-2 px-5 pt-3 pb-3.5">
                <span className="text-[15px] text-muted">Leaves in</span>
                <span className="text-[40px] leading-none font-bold tracking-[-0.045em]">
                  {leavesIn === 1 ? '1 day' : `${leavesIn} days`}
                </span>
              </div>
            </header>

            {/* Scrolls on short screens; header and approve stay put. */}
            <div className="-mx-1 flex min-h-0 flex-col gap-2 relative overflow-y-auto p-1">
              <DesignNote screen="focus" id="reasons" className="top-3 right-28" />
              {fields.map((f) => (
                <FieldCard
                  key={f.id}
                  field={f}
                  actions={actions.get(f.id) ?? []}
                  active={f.id === active?.id}
                  inputOpen={inputFor?.fieldId === f.id ? inputFor.action : null}
                  cardRef={(el) => {
                    if (el) cardRefs.current.set(f.id, el)
                    else cardRefs.current.delete(f.id)
                  }}
                  onActivate={() => setActiveId(f.id)}
                  onAction={(a) => run(f, a)}
                  onSubmitInput={(d) => submit(f, d)}
                  onCancelInput={() => {
                    setInputFor(null)
                    focusField(f.id)
                  }}
                  onPreviewSource={setPreview}
                  onReason={(reason) => overrideReason.mutate({ fieldId: f.id, reason })}
                />
              ))}
            </div>

            <footer className="relative flex shrink-0 items-center justify-between gap-6 pt-1">
              <DesignNote
                screen="focus"
                id="defer"
                className="-top-4 right-0"
                replaceWith={hasFailedPage(c) ? stateNotes.failure : undefined}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {/* The count lives in the progress line above; this says why Approve is locked. Wraps, never runs under the buttons. */}
                <p id="approve-reason" className="text-[15px] leading-snug text-body">
                  {remaining === 0 ? (
                    <>
                      <b className="font-semibold text-ink">All decided.</b> The other {counts.confident} fields are
                      ready.
                    </>
                  ) : (
                    'Decide the rest to approve.'
                  )}
                </p>
                {decide.isError && (
                  <p role="alert" className="text-sm font-medium text-red">
                    That decision wasn’t saved. Try again.
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
                <Button variant="ghost" asChild>
                  <Link to="/cases/$caseId/review" params={{ caseId: c.id }}>
                    Open full review
                  </Link>
                </Button>
                <Button
                  ref={approveRef}
                  variant="primary"
                  disabled={remaining > 0}
                  aria-describedby="decided-count approve-reason"
                  aria-keyshortcuts="Enter"
                  onClick={tryApprove}
                  className="disabled:border-[#a9abb2] disabled:bg-[#a9abb2] disabled:opacity-100"
                >
                  {next ? 'Approve and next' : 'Approve and go to final review'}
                  <kbd
                    aria-hidden
                    className="inline-flex h-[22px] min-w-[24px] items-center justify-center rounded-md border border-white/60 px-1 font-sans text-[13px]"
                  >
                    ↵
                  </kbd>
                </Button>
              </div>
            </footer>
          </div>

          <SourcePanel c={c} field={active} source={source} />
        </motion.section>
      </div>
    </div>
  )
}
