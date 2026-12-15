import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { resetStore } from '../../api/client'
import { casesQuery } from '../../api/queries'
import { formatClock } from '../../lib/dates'
import { demoNow } from '../../lib/demoClock'
import { setIntroOpen } from '../../lib/introCard'
import { toggleDesignNotes, useDesignNotes } from '../../lib/designNotesState'
import { useEffect } from 'react'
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

  // N toggles Design notes, unless a screen used the key first (focus mode: N is "None needed").
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable="true"]'))
        return
      // Runs after every other keydown handler, so a screen that claims N wins.
      queueMicrotask(() => {
        if (!e.defaultPrevented) toggleDesignNotes()
      })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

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
            className="rounded-tag bg-grey-tint px-2 py-0.5 text-[12.5px] font-semibold text-ink-2 hover:bg-line"
          >
            Concept
          </button>
        </Tooltip>
        {divider}
        <span className="text-sm text-muted">Ward 4B</span>
      </div>
      <nav aria-label="Main" className="flex gap-0.5">
        {nav.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            activeOptions={{ exact: item.to === '/' }}
            className="rounded-[10px] px-4 py-2 text-sm font-medium text-ink hover:bg-surface-2"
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
          aria-keyshortcuts="N"
          onClick={toggleDesignNotes}
          className={cn(
            'flex items-center gap-2 rounded-control border px-2.5 py-1.5 text-[13px] font-semibold',
            notesOn ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink hover:border-ink',
          )}
        >
          Design notes
          <kbd
            aria-hidden
            className={cn(
              'grid h-5 min-w-5 place-items-center rounded-md border px-1 font-sans text-[11.5px]',
              notesOn ? 'border-white/60' : 'border-line-strong text-muted',
            )}
          >
            N
          </kbd>
        </button>
        <button
          type="button"
          onClick={() => void resetDemo()}
          className="rounded-md px-1.5 py-1 text-[13px] text-muted underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink"
        >
          Reset demo
        </button>
        {divider}
        <span className="tabular text-sm text-muted">{formatClock(demoNow(cases))}</span>
        <span
          aria-label="Signed in as S. Keller"
          className="grid size-[38px] place-items-center rounded-full bg-ink text-xs font-bold text-white"
        >
          SK
        </span>
      </div>
    </header>
  )
}
