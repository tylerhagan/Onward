import { stateNotes } from '../../content/designNotes'
import { DesignNote } from '../../components/ui/DesignNote'
import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  caseQuery,
  useApproveConfident,
  useDecideField,
  useOverrideReason,
  useRetryPage,
  useSkipPage,
} from '../../api/queries'
import { CaseBar } from '../../components/layout/CaseBar'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import { Tile } from '../../components/ui/Tile'
import type { Case, Decision, ExtractedField, SourceRef } from '../../data/types'
import { cn } from '../../lib/cn'
import { decisionLabel, decisionsLeftText, decisionsRemaining, needsDecision, sendBlocker } from '../../lib/decisions'
import {
  confidentToApprove,
  failedPage,
  hasFailedPage,
  joinAnd,
  passagesOf,
  readySummary,
  samePassage,
  type Passage,
} from '../../lib/pages'
import { FieldCard } from '../focus/FieldCard'
import { caseActions, currentSource, type FieldAction } from '../focus/fieldActions'
import { LetterPanel } from './LetterPanel'
import { usePageTitle } from '../../lib/usePageTitle'

const route = getRouteApi('/cases/$caseId/review')

export function ReviewPage() {
  const { caseId } = route.useParams()
  const { data: c } = useSuspenseQuery(caseQuery(caseId))
  usePageTitle('Full review', c.patient.name)
  return <Review key={c.id} c={c} />
}

type InputAction = Extract<FieldAction, { kind: 'input' }>

/**
 * Board 04: every field at once, fields on the left and the letter on the
 * right. When a page failed (board 05), the page leads with what happened and
 * what can still be done.
 */
function Review({ c }: { c: Case }) {
  const failed = failedPage(c)
  const [view, setView] = useState<'problem' | 'fields'>(failed === undefined ? 'fields' : 'problem')
  const showProblem = failed !== undefined && view === 'problem'

  const decide = useDecideField(c.id)
  const overrideReason = useOverrideReason(c.id)
  const actions = caseActions(c)
  const passages = passagesOf(c)
  const [announcement, setAnnouncement] = useState('')

  const firstOpen = c.fields.find(needsDecision) ?? c.fields[0]
  const [selectedId, setSelectedId] = useState(firstOpen?.id)
  const [pinned, setPinned] = useState<SourceRef | null>(null)
  const [preview, setPreview] = useState<SourceRef | null>(null)
  const [manualPage, setManualPage] = useState<number | null>(failed ?? null)
  const [inputFor, setInputFor] = useState<{ fieldId: string; action: InputAction } | null>(null)
  const rowRefs = useRef(new Map<string, HTMLElement>())
  const registerRow = (id: string, el: HTMLElement | null) => {
    if (el) rowRefs.current.set(id, el)
    else rowRefs.current.delete(id)
  }

  const selected = c.fields.find((f) => f.id === selectedId)
  const source = preview ?? pinned ?? currentSource(selected, selected ? (actions.get(selected.id) ?? []) : [], null)
  const selectedPassage = source ? passages.find((p) => samePassage(p, source)) : undefined
  const page = manualPage ?? source?.page ?? 1

  /** Select a field from the list: its passage follows. */
  const selectField = (id: string) => {
    if (id === selectedId) return
    setSelectedId(id)
    setPinned(null)
    setManualPage(null)
  }

  /** Select a passage in the letter: its field follows, and the list scrolls to it. */
  const selectPassage = (p: Passage) => {
    setSelectedId(p.fieldId)
    setPinned({ page: p.page, quote: p.quote })
    setManualPage(null)
    const field = c.fields.find((f) => f.id === p.fieldId)
    if (field) setAnnouncement(`Selected ${field.label}, from passage ${p.n}.`)
    if (view === 'problem' && field?.state !== 'onHold') setView('fields')
  }

  useEffect(() => {
    if (!pinned || !selectedId) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    rowRefs.current.get(selectedId)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [pinned, selectedId])

  const submit = (field: ExtractedField, decision: Decision) => {
    if (decide.isPending) return
    setInputFor(null)
    decide.mutate(
      { fieldId: field.id, decision },
      {
        onSuccess: (updated) => {
          const stillOpen = decision.kind === 'deferred' ? ' Still open.' : ''
          setAnnouncement(
            `${field.label}: ${decisionLabel(decision)}.${stillOpen} ${decisionsLeftText(decisionsRemaining(updated))}.`,
          )
        },
        onError: () => setAnnouncement(`Couldn't save the decision on ${field.label.toLowerCase()}. Try again.`),
      },
    )
  }

  const run = (field: ExtractedField, action: FieldAction) => {
    selectField(field.id)
    if (action.kind === 'input') setInputFor({ fieldId: field.id, action })
    else submit(field, action.decision)
  }

  const cardFor = (f: ExtractedField) => (
    <FieldCard
      key={f.id}
      look="review"
      field={f}
      actions={actions.get(f.id) ?? []}
      active={f.id === selectedId}
      inputOpen={inputFor?.fieldId === f.id ? inputFor.action : null}
      cardRef={(el) => registerRow(f.id, el)}
      onActivate={() => selectField(f.id)}
      onAction={(a) => run(f, a)}
      onSubmitInput={(d) => submit(f, d)}
      onCancelInput={() => setInputFor(null)}
      onPreviewSource={(s) => {
        setPreview(s)
        if (s) setManualPage(null)
      }}
      onReason={(reason) => overrideReason.mutate({ fieldId: f.id, reason })}
    />
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3.5">
      <CaseBar c={c} />
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_580px] grid-rows-[minmax(0,1fr)] gap-3.5">
        {showProblem ? (
          <ProblemView
            c={c}
            page={failed}
            onReviewReady={() => setView('fields')}
            onRead={(updated) => {
              setView('fields')
              setManualPage(null)
              const next = updated.fields.find(needsDecision)
              setSelectedId(next?.id)
              setPinned(null)
              setAnnouncement(
                `Page ${failed} read. ${decisionsLeftText(decisionsRemaining(updated))}.${next ? ` Next: ${next.label}.` : ''}`,
              )
            }}
            onSkipped={() => {
              setView('fields')
              setAnnouncement(`Going on without page ${failed}. The held fields stay open for you.`)
            }}
          />
        ) : (
          <FieldsView
            c={c}
            selectedId={selectedId}
            cardFor={cardFor}
            registerRow={registerRow}
            onSelectRow={(f) => {
              setSelectedId(f.id)
              setPinned(f.sources[0] ?? null)
              setManualPage(null)
            }}
            onShowProblem={failed !== undefined ? () => setView('problem') : undefined}
            announce={setAnnouncement}
          />
        )}
        <LetterPanel
          c={c}
          page={page}
          passages={passages}
          selected={selectedPassage}
          onPage={setManualPage}
          onSelectPassage={selectPassage}
        />
      </div>
    </div>
  )
}

interface FieldsViewProps {
  c: Case
  selectedId: string | undefined
  cardFor: (f: ExtractedField) => ReactNode
  registerRow: (id: string, el: HTMLElement | null) => void
  onSelectRow: (f: ExtractedField) => void
  onShowProblem?: () => void
  announce: (message: string) => void
}

function FieldsView({ c, selectedId, cardFor, registerRow, onSelectRow, onShowProblem, announce }: FieldsViewProps) {
  const approveAll = useApproveConfident(c.id)
  const failed = failedPage(c)
  const onHold = c.fields.filter((f) => f.state === 'onHold')
  const conflicting = c.fields.filter((f) => f.state === 'check')
  const missing = c.fields.filter((f) => f.state === 'missing')
  const confident = c.fields.filter((f) => f.state === 'confident')
  const toApprove = confidentToApprove(c)
  const remaining = decisionsRemaining(c)
  const reviewable = c.fields.filter((f) => f.state !== 'confident')
  const ready = c.fields.length - remaining
  const blocker = sendBlocker(c)
  const footId = useId()

  return (
    <Tile className="relative flex min-h-0 flex-col overflow-hidden">
      <DesignNote screen="review" id="groups" replaceWith={hasFailedPage(c) ? stateNotes.failure : undefined} />
      <h1 className="sr-only">Full review of {c.patient.name}’s letter</h1>
      <div className="flex min-h-0 flex-1 flex-col gap-6 relative overflow-y-auto px-9 pt-7 pb-6">
        {failed !== undefined && onShowProblem && (
          <div className="flex items-center justify-between gap-4 rounded-card bg-red-tint px-5 py-3.5">
            <p className="text-[15px] text-ink">
              <b className="font-semibold">Page {failed} couldn’t be read.</b> {onHold.length} fields are on hold.
            </p>
            <Button size="sm" onClick={onShowProblem} className="whitespace-nowrap">
              See what you can do
            </Button>
          </div>
        )}

        {onHold.length > 0 && (
          <Section title="On hold" note={`${onHold.length} ${onHold.length === 1 ? 'field' : 'fields'}`}>
            {onHold.map(cardFor)}
          </Section>
        )}
        {conflicting.length > 0 && (
          <Section title="Needs your check" note={`${conflicting.length} conflicting`}>
            {conflicting.map(cardFor)}
          </Section>
        )}
        {missing.length > 0 && (
          <Section title="Missing" note={`${missing.length} not found`}>
            {missing.map(cardFor)}
          </Section>
        )}

        <Section
          title="Ready to approve"
          note={`${confident.length} extracted`}
          action={
            toApprove.length > 0 ? (
              <Button
                size="sm"
                disabled={approveAll.isPending}
                onClick={() =>
                  approveAll.mutate(undefined, {
                    onSuccess: () => announce(`Approved ${toApprove.length} fields as the agent extracted them.`),
                    onError: () => announce('Couldn’t approve them. Try again.'),
                  })
                }
              >
                {approveAll.isPending ? 'Approving…' : `Approve all ${toApprove.length}`}
              </Button>
            ) : (
              <Tag tone="green">All {confident.length} approved</Tag>
            )
          }
        >
          <ul className="flex flex-col">
            {confident.map((f) => (
              <li
                key={f.id}
                ref={(el) => registerRow(f.id, el)}
                className={cn(
                  'grid grid-cols-[28px_180px_minmax(0,1fr)_auto] items-center gap-3 rounded-control border-t border-line px-2 py-2.5 text-[15px]',
                  f.id === selectedId && 'border-transparent bg-surface-2',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'grid size-6 place-items-center rounded-md text-[13px] font-bold',
                    f.decision ? 'bg-green text-white' : 'bg-green-tint text-green',
                  )}
                >
                  ✓
                </span>
                <span className="font-semibold">{f.label}</span>
                <span className="truncate text-body">
                  {f.value}
                  {f.decision && <span className="sr-only"> (approved)</span>}
                </span>
                {f.sources[0] && (
                  <button
                    type="button"
                    onClick={() => onSelectRow(f)}
                    aria-label={`${f.label}: show the passage on page ${f.sources[0].page}`}
                    className="text-[14.5px] font-medium text-blue hover:underline"
                  >
                    Page {f.sources[0].page}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <div className="relative flex shrink-0 items-center justify-between gap-6 border-t border-line px-9 py-4">
        <DesignNote screen="review" id="modes" className="top-2 left-1.5" />
        <div className="flex flex-col gap-2">
          <p id={footId} className="text-[15px] text-body">
            <b className="font-semibold text-ink">
              {remaining === 0
                ? 'All decided.'
                : `${remaining} ${remaining === 1 ? 'decision' : 'decisions'} remaining.`}
            </b>{' '}
            {ready} of {c.fields.length} fields ready.
            {blocker && <span className="sr-only"> {blocker}</span>}
          </p>
          <div aria-hidden className="flex gap-1.5">
            {reviewable.map((f) => (
              <span key={f.id} className={cn('h-1.5 w-14 rounded-full', needsDecision(f) ? 'bg-line' : 'bg-ink')} />
            ))}
          </div>
        </div>
        <div className="flex shrink-0 gap-2.5">
          <Button variant="ghost" asChild>
            <Link to="/cases/$caseId" params={{ caseId: c.id }}>
              {remaining > 0 ? `Focus on the ${remaining}` : 'Focus mode'}
            </Link>
          </Button>
          {remaining > 0 ? (
            <Button
              variant="primary"
              disabled
              aria-describedby={footId}
              className="disabled:border-[#a9abb2] disabled:bg-[#a9abb2] disabled:opacity-100"
            >
              Continue to final review →
            </Button>
          ) : (
            <Button variant="primary" asChild>
              <Link to="/cases/$caseId/approve" params={{ caseId: c.id }}>
                Continue to final review →
              </Link>
            </Button>
          )}
        </div>
      </div>
    </Tile>
  )
}

function Section({
  title,
  note,
  action,
  children,
}: {
  title: string
  note: string
  action?: ReactNode
  children: ReactNode
}) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id={id} className="text-[24px] font-bold tracking-[-0.03em]">
          {title}
        </h2>
        <div className="flex items-center gap-3">
          <span className="text-[15px] text-muted">{note}</span>
          {action}
        </div>
      </div>
      {children}
    </section>
  )
}

interface ProblemViewProps {
  c: Case
  page: number
  onReviewReady: () => void
  onRead: (updated: Case) => void
  onSkipped: () => void
}

/** Board 05: one page failed. Only the fields that depend on it wait; everything else can be reviewed now. */
function ProblemView({ c, page, onReviewReady, onRead, onSkipped }: ProblemViewProps) {
  const retry = useRetryPage(c.id)
  const skip = useSkipPage(c.id)
  const [uploadNote, setUploadNote] = useState(false)
  const onHold = c.fields.filter((f) => f.state === 'onHold')
  const ready = c.fields.filter((f) => f.state === 'confident')
  const readPages = Array.from({ length: c.document.pages }, (_, i) => i + 1).filter(
    (p) => !c.document.unreadablePages.includes(p),
  )
  const headingRef = useRef<HTMLHeadingElement>(null)
  const busy = retry.isPending || skip.isPending
  const error = retry.error ?? skip.error

  return (
    <Tile className="flex min-h-0 flex-col gap-5 relative overflow-y-auto px-9 pt-7 pb-6 short:gap-4 short:pt-6">
      {/* The problem view stands in for the field list, so it carries that slot's note. */}
      <DesignNote screen="review" id="groups" replaceWith={stateNotes.failure} />
      <div className="flex flex-col gap-3.5 rounded-tile bg-red-tint px-8 py-6 short:gap-3 short:py-5">
        <div className="flex items-start justify-between gap-4">
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-[44px] leading-[1.02] font-bold tracking-[-0.045em] focus:outline-none short:text-[38px]"
          >
            Page {page} couldn’t be read.
          </h1>
          {retry.isPending ? (
            <Tag tone="blue" live className="mt-2 whitespace-nowrap">
              Agent reading page {page}
            </Tag>
          ) : (
            <Tag tone="red" className="mt-2 whitespace-nowrap">
              Step 1 · reading
            </Tag>
          )}
        </div>
        <p className="max-w-[62ch] text-[17px] leading-normal text-body">
          Pages {joinAnd(readPages)} were extracted. {onHold.length} fields may depend on page {page}, so they’re on
          hold rather than guessed. Everything else can be reviewed now.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="primary" size="lg" disabled={busy} onClick={() => setUploadNote(true)}>
            Upload clearer copy
          </Button>
          <Button
            size="lg"
            disabled={busy}
            onClick={() => retry.mutate(undefined, { onSuccess: (updated) => onRead(updated) })}
          >
            {retry.isPending ? `Reading page ${page}…` : `Retry page ${page}`}
          </Button>
          <Button
            variant="ghost"
            size="lg"
            disabled={busy}
            onClick={() => skip.mutate(undefined, { onSuccess: () => onSkipped() })}
          >
            Continue without it
          </Button>
        </div>
        <p className="text-[14px] text-muted">
          Demo: uploading isn’t built, and a retry always succeeds so you can see the held fields come back.
        </p>
        {uploadNote && (
          <p role="status" className="text-[15px] text-ink">
            Uploading isn’t part of this demo. Try “Retry page {page}” to see a successful read.
          </p>
        )}
        {error && (
          <p role="alert" className="text-[15px] font-semibold text-red">
            {error.message}
          </p>
        )}
      </div>

      <section aria-labelledby="on-hold-title" className="flex flex-col">
        <div className="flex items-baseline justify-between pb-2">
          <h2 id="on-hold-title" className="text-[24px] font-bold tracking-[-0.03em]">
            On hold
          </h2>
          <span className="text-[15px] text-muted">{onHold.length} fields</span>
        </div>
        <table className="w-full text-left text-[15.5px]">
          <thead className="sr-only">
            <tr>
              <th scope="col">Field</th>
              <th scope="col">Why it waits</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {onHold.map((f) => (
              <tr key={f.id} className="border-t border-line">
                <th scope="row" className="w-[26%] py-2.5 pr-4 font-semibold">
                  {f.label}
                </th>
                <td className="py-2.5 pr-4 text-body">{f.reason}</td>
                <td className="py-2.5 text-right">
                  <Tag tone="grey" className="whitespace-nowrap">
                    Waiting on page {page}
                  </Tag>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="flex items-center justify-between gap-6 rounded-tile bg-surface-2 px-6 py-5">
        <p className="text-[16px] text-body">
          <b className="font-semibold text-ink">
            {ready.length} {ready.length === 1 ? 'field is' : 'fields are'} ready.
          </b>{' '}
          {readySummary(ready)}
        </p>
        <Button onClick={onReviewReady} className="whitespace-nowrap">
          Review {ready.length} now →
        </Button>
      </div>

      <p className="mt-auto text-[15px] leading-relaxed text-muted">
        A failed page never fails the whole case. Keep working on what’s solid; the gap stays visible until it’s fixed
        or knowingly skipped.
      </p>
    </Tile>
  )
}
