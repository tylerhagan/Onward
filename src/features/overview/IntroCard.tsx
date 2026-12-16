import { Link } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { setIntroOpen, takeFocusRequest, useIntroOpen } from '../../lib/introCard'

const steps = [
  { to: '/cases/$caseId/placement', caseId: 'wagner', text: 'Wagner’s placement gap' },
  { to: '/cases/$caseId/placement', caseId: 'wagner', text: 'Simulate the withdrawn offer' },
  { to: '/cases/$caseId', caseId: 'muster', text: 'Decide Muster’s three fields and send' },
] as const

/**
 * A first-visit note, pinned bottom-left over the case table so it never covers the hero or "Start with".
 * Closing it is remembered; the Concept tag in the header opens it again.
 */
export function IntroCard() {
  const open = useIntroOpen()
  const ref = useRef<HTMLElement>(null)

  // Reopened from the header: move focus here so keyboard users land on it.
  useEffect(() => {
    if (open && takeFocusRequest()) ref.current?.focus()
  }, [open])

  if (!open) return null

  return (
    <aside
      ref={ref}
      tabIndex={-1}
      aria-labelledby="intro-title"
      className="fixed bottom-8 z-20 w-[360px] rounded-card border border-line bg-surface px-5 pt-4 pb-5 shadow-[0_18px_48px_-20px_rgba(11,11,12,.35)] focus:outline-none"
      style={{ left: 'max(32px, calc((100vw - 1440px) / 2 + 32px))' }}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id="intro-title" className="pt-1 text-[16px] leading-snug font-semibold">
          Onward is a concept: an agent that prepares discharge referrals, so coordinators can decide.
        </h2>
        <button
          type="button"
          aria-label="Close the introduction"
          onClick={() => setIntroOpen(false)}
          className="-mr-1.5 grid size-8 shrink-0 place-items-center rounded-control text-[18px] text-muted hover:bg-surface-2 hover:text-ink"
        >
          ×
        </button>
      </div>
      <ol className="flex flex-col gap-1 pt-3">
        {steps.map((s, i) => (
          <li key={s.text}>
            <Link
              to={s.to}
              params={{ caseId: s.caseId }}
              className="flex items-center gap-2.5 rounded-control px-2 py-1.5 text-[15px] font-medium hover:bg-surface-2"
            >
              <span
                aria-hidden
                className="grid size-6 shrink-0 place-items-center rounded-md bg-ink text-[12.5px] font-bold text-white"
              >
                {i + 1}
              </span>
              <span className="sr-only">Step {i + 1}: </span>
              {s.text}
            </Link>
          </li>
        ))}
      </ol>
      <p className="pt-3 text-[14px] leading-snug text-muted">
        Design notes, in the header, explain the choices behind each screen.{' '}
        <Link to="/patterns" className="font-semibold text-blue hover:underline">
          How it’s built: patterns
        </Link>
      </p>
    </aside>
  )
}
