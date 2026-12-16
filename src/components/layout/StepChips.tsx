import type { Step } from '../../data/types'
import { cn } from '../../lib/cn'

/** The agent's four steps. The current one is black; a failed one is red. */
export function StepChips({ steps }: { steps: Step[] }) {
  return (
    <ol aria-label="Agent progress" className="flex gap-1.5">
      {steps.map((step, i) => {
        const current = step.state === 'current'
        const blocked = step.state === 'blocked'
        return (
          <li
            key={step.id}
            aria-current={current ? 'step' : undefined}
            className={cn(
              'flex items-center gap-2.5 rounded-control py-2 pr-3.5 pl-2',
              current ? 'bg-ink text-white' : blocked ? 'bg-red-tint text-red' : 'bg-surface-2 text-ink',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'grid size-[26px] place-items-center rounded-lg text-caption font-bold',
                current ? 'bg-blue text-white' : 'bg-surface',
              )}
            >
              {step.state === 'done' ? '✓' : blocked ? '×' : i + 1}
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-small font-semibold">{step.label}</span>
              <span className={cn('text-caption', current ? 'text-white/75' : blocked ? 'text-red' : 'text-muted')}>
                {step.detail}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}
