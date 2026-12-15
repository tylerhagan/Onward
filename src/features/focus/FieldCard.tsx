import { useId, useState, type Ref } from 'react'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import type { Decision, ExtractedField, SourceRef } from '../../data/types'
import { cn } from '../../lib/cn'
import { fieldStateMeta, type Tone } from '../../lib/status'
import { displayValue } from '../../lib/dates'
import { isChosen, suggestionLead, type FieldAction } from './fieldActions'

/** The tag in a field card's corner: its review state until decided, then what was decided. */
function fieldTag(f: ExtractedField): { tone: Tone; label: string } {
  const d = f.decision
  if (!d) return fieldStateMeta[f.state]
  if (d.kind === 'deferred') return { tone: 'ink', label: `Deferred · ${d.remindAt}` }
  if (d.kind === 'noneNeeded') return { tone: 'green', label: 'Decided · none needed' }
  const v = displayValue(d.value)
  return { tone: 'green', label: v.length <= 14 ? `Decided · ${v}` : 'Decided' }
}

interface FieldCardProps {
  field: ExtractedField
  actions: FieldAction[]
  active: boolean
  /** The action whose text input is open (edit or add), if any. */
  inputOpen: Extract<FieldAction, { kind: 'input' }> | null
  cardRef: Ref<HTMLElement>
  onActivate: () => void
  onAction: (action: FieldAction) => void
  onSubmitInput: (decision: Decision) => void
  onCancelInput: () => void
  onPreviewSource: (source: SourceRef | null) => void
  /**
   * Focus mode marks the active field with a fill and shows each option's key.
   * The full review outlines the selected field in blue, to match its passage
   * in the letter, and leaves keys out.
   */
  look?: 'focus' | 'review'
}

/** One field that needs a person: the agent's suggestion with its reason, then every option on a key. */
export function FieldCard({
  field,
  actions,
  active,
  inputOpen,
  cardRef,
  onActivate,
  onAction,
  onSubmitInput,
  onCancelInput,
  onPreviewSource,
  look = 'focus',
}: FieldCardProps) {
  const review = look === 'review'
  const titleId = useId()
  const tag = fieldTag(field)
  const lead = suggestionLead(field)
  const reason = lead ? field.suggestion?.reason : field.reason

  return (
    <article
      ref={cardRef}
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-current={review && active ? true : undefined}
      onFocus={onActivate}
      className={cn(
        'flex flex-col gap-2 rounded-tile border p-5 transition-colors',
        // The fill marks the active field. Focus on the card itself stays quiet,
        // so the only strong blue in a card is the selected option.
        'focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-[#b9bdc6]',
        review
          ? active
            ? 'border-blue bg-[#f7f9ff] ring-1 ring-blue'
            : cn(
                'bg-surface',
                field.state === 'missing' && !field.decision ? 'border-dashed border-line-strong' : 'border-line',
              )
          : active
            ? 'border-transparent bg-surface-2'
            : 'border-line bg-surface',
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id={titleId} className="text-[22px] leading-tight font-bold tracking-[-0.03em]">
          {field.label}
        </h2>
        <Tag tone={tag.tone} className="text-[14px]">
          {tag.label}
        </Tag>
      </div>

      <p className="text-[15px] leading-normal text-body">
        {lead && <b className="font-semibold text-ink">{lead} </b>}
        {reason}
      </p>

      <div className="flex flex-wrap gap-2 pt-0.5">
        {actions.map((a) => {
          const chosen = isChosen(a, field.decision)
          const source = a.kind === 'decide' ? a.source : undefined
          return (
            <button
              key={a.key}
              type="button"
              aria-keyshortcuts={review ? undefined : a.key}
              aria-pressed={a.kind === 'decide' ? chosen : undefined}
              onClick={() => onAction(a)}
              onFocus={() => source && onPreviewSource(source)}
              onBlur={() => source && onPreviewSource(null)}
              onMouseEnter={() => source && onPreviewSource(source)}
              onMouseLeave={() => source && onPreviewSource(null)}
              className={cn(
                'flex items-center gap-2.5 rounded-control border bg-surface py-2 pr-3.5 text-[15px] font-medium text-ink transition-colors',
                review ? 'pl-3.5' : 'pl-2.5',
                chosen ? 'border-blue ring-1 ring-blue' : 'border-line-strong hover:border-ink',
              )}
            >
              {!review && (
                <kbd
                  aria-hidden
                  className={cn(
                    'inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-md border px-1.5 font-sans text-[12.5px] font-semibold',
                    chosen ? 'border-blue text-blue' : 'border-[#c9cbd1] text-ink',
                  )}
                >
                  {a.key}
                </kbd>
              )}
              {a.label}
              {a.kind === 'decide' && a.suggested && (
                <span className="rounded-md bg-blue-tint px-1.5 py-0.5 text-[13px] font-semibold text-blue">
                  Suggested
                </span>
              )}
            </button>
          )
        })}
      </div>

      {inputOpen && (
        <ValueForm
          key={inputOpen.key}
          label={`${inputOpen.mode === 'edit' ? 'Edit' : 'Add'} ${field.label.toLowerCase()}`}
          initial={inputOpen.initial}
          onCancel={onCancelInput}
          onSubmit={(value) =>
            onSubmitInput(inputOpen.mode === 'edit' ? { kind: 'edited', value } : { kind: 'added', value })
          }
        />
      )}
    </article>
  )
}

function ValueForm({
  label,
  initial,
  onSubmit,
  onCancel,
}: {
  label: string
  initial: string
  onSubmit: (value: string) => void
  onCancel: () => void
}) {
  const [value, setValue] = useState(initial)
  const inputId = useId()
  return (
    <form
      className="flex flex-wrap items-end gap-2.5"
      onSubmit={(e) => {
        e.preventDefault()
        const v = value.trim()
        if (v) onSubmit(v)
      }}
    >
      <div className="flex min-w-64 flex-1 flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-medium text-muted">
          {label}
        </label>
        <input
          id={inputId}
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              onCancel()
            }
          }}
          className="rounded-control border border-line-strong bg-surface px-3.5 py-2.5 text-[16px] text-ink"
        />
      </div>
      <Button type="submit" variant="primary" disabled={!value.trim()}>
        Save
      </Button>
      <Button type="button" variant="secondary" onClick={onCancel}>
        Cancel
      </Button>
    </form>
  )
}
