import { Link } from '@tanstack/react-router'
import { Kbd } from '../../components/ui/Kbd'
import { Tag } from '../../components/ui/Tag'
import type { Case } from '../../data/types'
import { focusQueueRoute } from '../../lib/caseLinks'
import { cn } from '../../lib/cn'
import { decisionsRemaining } from '../../lib/decisions'
import { placementOf } from '../../lib/placement'
import { byUrgency, caseStatusMeta, type Tone } from '../../lib/status'

/** The short status word a queue row carries. Same tones as everywhere else. */
function queueStatus(c: Case): { tone: Tone; label: string } {
  if (c.status === 'atRisk') {
    const p = placementOf(c)
    return { tone: 'red', label: p.kind === 'offer' && p.gapDays > 0 ? `${p.gapDays}-day gap` : 'At risk' }
  }
  if (c.status === 'check') {
    const left = decisionsRemaining(c)
    return left === 0 ? { tone: 'green', label: 'Ready' } : { tone: 'ink', label: `${left} left` }
  }
  const meta = caseStatusMeta[c.status]
  return { tone: meta.tone, label: meta.label }
}

const shortcuts = [
  { keys: ['J', 'K'], sep: '', label: 'Move between cases' },
  { keys: ['1', '4'], sep: '–', label: 'Pick an option' },
  { keys: ['D'], sep: '', label: 'Defer and remind me' },
  { keys: ['↵'], sep: '', label: 'Approve and next' },
]

/** Focus mode's queue: every case, most urgent first. No tile, so the case card stays the only surface. */
export function FocusQueue({ cases, currentId }: { cases: Case[]; currentId: string }) {
  const queue = [...cases].sort(byUrgency)
  const needYou = queue.filter((c) => caseStatusMeta[c.status].needsYou).length

  return (
    <nav aria-labelledby="focus-queue-title" className="flex min-h-0 flex-col">
      <div className="flex items-baseline justify-between px-3 pt-1 pb-4">
        <h2 id="focus-queue-title" className="text-heading font-bold tracking-[-0.035em]">
          Focus queue
        </h2>
        <span className="text-small text-muted">{needYou} need you</span>
      </div>

      <ul className="flex flex-col gap-1">
        {queue.map((c) => {
          const current = c.id === currentId
          const status = queueStatus(c)
          const row = cn(
            'flex items-center justify-between gap-3 rounded-[14px] px-3 py-3 text-body font-semibold',
            current ? 'bg-ink text-white' : 'text-ink',
          )
          const tag = current ? (
            <span className="rounded-tag bg-white/15 px-2.5 py-1 text-small font-semibold text-white">
              {status.label}
            </span>
          ) : (
            <Tag tone={status.tone}>{status.label}</Tag>
          )
          return (
            <li key={c.id}>
              {caseStatusMeta[c.status].needsYou ? (
                <Link
                  to={focusQueueRoute(c)}
                  params={{ caseId: c.id }}
                  aria-current={current ? 'page' : undefined}
                  className={cn(row, !current && 'hover:bg-white/50')}
                >
                  {c.patient.name}
                  {tag}
                </Link>
              ) : (
                <div className={row}>
                  {c.patient.name}
                  {tag}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <dl aria-label="Keyboard shortcuts" className="mt-auto flex flex-col gap-2.5 border-t border-[#c4c8d1] px-2 pt-4">
        {shortcuts.map((s) => (
          <div key={s.label} className="flex items-center gap-1.5 text-small text-copy">
            <dt className="flex items-center gap-1">
              {s.keys.map((k, i) => (
                <span key={k} className="flex items-center gap-1">
                  {i > 0 && s.sep && <span aria-hidden>{s.sep}</span>}
                  <Kbd>{k}</Kbd>
                </span>
              ))}
            </dt>
            <dd>{s.label}</dd>
          </div>
        ))}
      </dl>
    </nav>
  )
}
