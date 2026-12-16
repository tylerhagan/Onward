import { motion } from 'motion/react'
import { useId, type Ref } from 'react'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import type { PlacementOption } from '../../data/types'
import { optionOutcome } from '../../lib/replan'
import { cn } from '../../lib/cn'

interface OptionCardProps {
  option: PlacementOption
  rank: number
  suggested: boolean
  /** When the coordinator already approved it (for options that don't place the patient). */
  approvedAt?: string
  compact?: boolean
  onOpen: (option: PlacementOption) => void
  /** Its provider withdrew: dimmed, tagged, about to leave the list. */
  withdrawn?: boolean
  /** The new top option after a replan: it arrives last, once the others have settled. */
  arriving?: boolean
  /** No movement: prefers-reduced-motion, so changes are an instant swap. */
  still?: boolean
  /** The top option's heading takes focus when a replan lands. */
  focusTarget?: boolean
  /** For AnimatePresence's popLayout, which measures the card as it leaves. */
  ref?: Ref<HTMLLIElement>
}

const ease = [0.2, 0.8, 0.2, 1] as const

/** One way to close the gap: what it is, what it costs, and exactly what it needs from you. */
export function OptionCard({
  option,
  rank,
  suggested,
  approvedAt,
  compact,
  onOpen,
  withdrawn,
  arriving,
  still,
  focusTarget,
  ref,
}: OptionCardProps) {
  const titleId = useId()
  return (
    <motion.li
      ref={ref}
      layout={still ? false : 'position'}
      initial={still ? false : { opacity: 0, y: arriving ? -14 : 0 }}
      animate={{
        opacity: withdrawn ? 0.5 : 1,
        y: 0,
        transition: still ? { duration: 0 } : { delay: arriving ? 0.2 : 0, duration: 0.3, ease },
      }}
      exit={still ? undefined : { opacity: 0, transition: { duration: 0.2 } }}
      transition={{ layout: { duration: 0.4, ease } }}
      aria-labelledby={titleId}
      className={cn(
        'grid grid-cols-[36px_minmax(0,1fr)_auto] items-start gap-x-4 rounded-tile px-6',
        compact ? 'py-3' : 'py-3.5',
        suggested ? 'border-2 border-blue bg-[#f7f9ff]' : 'border border-line bg-surface',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'mt-0.5 grid size-9 place-items-center rounded-control text-[15px] font-bold',
          suggested ? 'bg-blue text-white' : 'bg-surface-2 text-ink',
        )}
      >
        {rank}
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <h3
          id={titleId}
          tabIndex={focusTarget ? -1 : undefined}
          data-focus-target={focusTarget ? option.id : undefined}
          className="flex items-center gap-2.5 text-[20px] leading-tight font-bold tracking-[-0.03em]">
          <span>
            <span className="sr-only">Option {rank}: </span>
            {option.title}
          </span>
          {withdrawn && (
            <Tag tone="red" className="py-0.5 text-[13px] tracking-normal">
              Withdrawn
            </Tag>
          )}
          {suggested && (
            <span className="rounded-md bg-blue-tint px-1.5 py-0.5 text-[13px] font-semibold tracking-normal text-blue">
              Suggested
            </span>
          )}
        </h3>
        <ul aria-label="Outcome" className="flex flex-wrap gap-1.5 pt-0.5">
          {optionOutcome(option).map((t) => (
            <li key={t.label}>
              <Tag tone={t.tone} className="py-0.5 text-[13px]">
                {t.label}
              </Tag>
            </li>
          ))}
        </ul>
        <p className="pt-0.5 text-[14px] leading-snug text-body">{option.detail}</p>
        <p className="text-[13.5px] leading-snug text-muted">
          {option.cost} <b className="font-semibold text-ink">{option.needs}</b>
        </p>
      </div>
      <div className="pt-0.5">
        {approvedAt ? (
          <Tag tone="grey">Approved at {approvedAt}</Tag>
        ) : (
          <Button
            variant={suggested ? 'primary' : 'secondary'}
            aria-describedby={titleId}
            onClick={() => onOpen(option)}
            className="whitespace-nowrap"
          >
            {option.openLabel}
            {suggested && ' →'}
          </Button>
        )}
      </div>
    </motion.li>
  )
}
