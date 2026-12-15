import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { resetStore } from '../../api/client'
import { Logo } from '../ui/Logo'

const nav = [
  { to: '/', label: 'Overview' },
  { to: '/timeline', label: 'Timeline' },
  { to: '/cases', label: 'Cases' },
  { to: '/agent', label: 'Agent' },
] as const

export function AppHeader() {
  const qc = useQueryClient()
  const navigate = useNavigate()

  /** Back to the example data: clears the saved demo state and every cached query. */
  const resetDemo = async () => {
    resetStore()
    await navigate({ to: '/' })
    await qc.resetQueries()
  }

  return (
    <header className="flex h-[58px] shrink-0 items-center justify-between rounded-[18px] bg-surface pr-2.5 pl-5">
      <div className="flex items-center gap-3.5">
        <Link to="/" aria-label="Onward, overview" className="flex text-[#191919]">
          <Logo height={24} />
        </Link>
        <span className="border-l border-line pl-3.5 text-sm text-muted">Ward 4B · Concept</span>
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
          onClick={() => void resetDemo()}
          className="rounded-md px-1.5 py-1 text-[13px] text-muted underline-offset-2 hover:text-ink hover:underline"
        >
          Reset demo
        </button>
        <span aria-hidden className="h-4 border-l border-line" />
        <span className="tabular text-sm text-muted">Tue 15 Dec · 14:06</span>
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
