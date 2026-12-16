import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { resetStore } from '../../api/client'
import { casesQuery } from '../../api/queries'
import { formatClock } from '../../lib/dates'
import { atTime, demoNow, useClockOverride } from '../../lib/demoClock'
import { setIntroOpen } from '../../lib/introCard'
import { toggleDesignNotes, useDesignNotes } from '../../lib/designNotesState'
import { cn } from '../../lib/cn'
import { Logo } from '../ui/Logo'
import { Tooltip } from '../ui/Tooltip'

const nav = [
  { to: '/', label: 'Overview' },
  { to: '/timeline', label: 'Timeline' },
  { to: '/cases', label: 'Cases' },
  { to: '/agent', label: 'Agent' },
] as const

const divider = <span aria-hidden className="h-4 border-l border-line" />

export function AppHeader() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const { data: cases } = useQuery(casesQuery())
  const notesOn = useDesignNotes()
  const clockOverride = useClockOverride()

  /** Back to the example data: clears the saved demo state and every cached query. */
  const resetDemo = async () => {
    resetStore()
    await navigate({ to: '/' })
    await qc.resetQueries()
  }

  return (
    <header className="flex h-[58px] shrink-0 items-center justify-between rounded-[18px] bg-surface pr-2.5 pl-5">
      <div className="flex items-center gap-3">
        <Link to="/" aria-label="Onward, overview" className="flex text-[#191919]">
          <Logo height={24} />
        </Link>
        <Tooltip content="Concept by Tyler Hagan · fictional data · Reset demo, top right, starts over">
          <button
            type="button"
            onClick={() => {
              setIntroOpen(true)
              void navigate({ to: '/' })
            }}
            className="rounded-tag bg-grey-tint px-2 py-0.5 text-label font-semibold text-ink-2 hover:bg-line"
          >
            Concept
          </button>
        </Tooltip>
        {divider}
        <span className="text-small text-muted">Ward 4B</span>
      </div>
      <nav aria-label="Main" className="flex gap-0.5">
        {nav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === '/' }}
            className="rounded-[10px] px-4 py-2 text-small font-medium text-ink hover:bg-surface-2"
            activeProps={{ className: 'bg-ink !text-white font-semibold hover:!bg-ink', 'aria-current': 'page' }}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-pressed={notesOn}
          onClick={toggleDesignNotes}
          className={cn(
            'flex items-center rounded-control border px-2.5 py-1.5 text-label font-semibold',
            notesOn ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink hover:border-ink',
          )}
        >
          Design notes
        </button>
        <button
          type="button"
          onClick={() => void resetDemo()}
          className="rounded-md px-1.5 py-1 text-label text-muted underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink"
        >
          Reset demo
        </button>
        {divider}
        <span className="tabular text-small text-muted">{formatClock(clockOverride ? atTime(clockOverride) : demoNow(cases))}</span>
        <span
          aria-label="Signed in as S. Keller"
          className="grid size-[38px] place-items-center rounded-full bg-ink text-caption font-bold text-white"
        >
          SK
        </span>
      </div>
    </header>
  )
}
