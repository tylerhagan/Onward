import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Logo } from '../../components/ui/Logo'
import { usePageTitle } from '../../lib/usePageTitle'

/** The write-up of this project. The link stays hidden until there is one. */
export const CASE_STUDY_URL = 'https://tylerhagan.co.uk/work/onward'
const PORTFOLIO_URL = 'https://tylerhagan.co.uk'

/** A screenshot of the overview. Replace public/overview.png to update it; if the file is missing the slot stays hidden. */
const OVERVIEW_SHOT = '/overview.png'
const OVERVIEW_ALT =
  'The Onward overview on a desktop. A blue panel says three cases need you, led by M. Wagner, who leaves Thursday with a 2-day gap. Below it the discharge queue lists six patients, most urgent first, with the agent’s log in the margin beside it.'

type CopyState = 'idle' | 'copied' | 'failed'

/**
 * Shown instead of the app below 900px wide. The prototype's screens put the letter beside the decisions,
 * which needs a desktop, so a phone gets the idea, a screenshot of the overview and a way to send the link onwards.
 */
export function PhonePage() {
  usePageTitle()
  const [shot, setShot] = useState<'loading' | 'ready' | 'missing'>('loading')
  const [copy, setCopy] = useState<CopyState>('idle')
  const link = window.location.href

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setCopy('copied')
    } catch {
      setCopy('failed')
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[520px] flex-col gap-3 px-4 pt-5 pb-6">
      <header className="flex items-center gap-2.5 px-2 pb-1">
        <Logo height={26} />
        <span className="rounded-tag bg-grey-tint px-2 py-0.5 text-label font-semibold text-ink-2">Concept</span>
      </header>

      <main className="flex flex-col gap-3">
        <section className="rounded-tile bg-surface px-6 pt-6 pb-7">
          <p className="text-body text-muted">Prototype · hospital discharge management</p>
          <h1 className="pt-2 text-heading leading-[1.05] font-bold tracking-[-0.04em]">
            An agent that prepares discharge referrals, so coordinators can decide.
          </h1>
        </section>

        {/* The one blue emphasis block on this screen. Text on it is full white. */}
        <section aria-label="The core idea" className="rounded-tile bg-blue px-6 pt-6 pb-7 text-white">
          <p className="text-title leading-[0.98] font-bold tracking-[-0.05em]">The agent proposes, people decide.</p>
          <p className="pt-4 text-body leading-snug">
            It reads the letter, flags what it isn’t sure of and drafts the referral. Nothing reaches a provider until
            the coordinator approves it.
          </p>
        </section>

        {shot !== 'missing' && (
          <figure hidden={shot !== 'ready'} className="flex flex-col gap-2">
            <a href={OVERVIEW_SHOT} className="block overflow-hidden rounded-tile border border-line bg-surface">
              <img
                src={OVERVIEW_SHOT}
                alt={OVERVIEW_ALT}
                width={1283}
                height={1026}
                onLoad={() => setShot('ready')}
                onError={() => setShot('missing')}
                className="block h-auto w-full"
              />
              <span className="sr-only"> (opens full size)</span>
            </a>
            <figcaption className="px-2 text-small text-muted">The overview on a desktop. Tap to open full size.</figcaption>
          </figure>
        )}

        <section aria-labelledby="desktop-title" className="flex flex-col gap-4 rounded-tile bg-surface px-6 pt-6 pb-6">
          <div className="flex flex-col gap-2">
            <h2 id="desktop-title" className="text-heading leading-tight font-bold tracking-[-0.03em]">
              Best on a desktop
            </h2>
            <p className="text-body leading-snug text-copy">
              Onward puts the discharge letter beside the decisions it needs, which takes a wide screen. Open this link
              on a laptop or desktop to try it.
            </p>
          </div>
          <Button variant="primary" size="lg" onClick={copyLink} className="w-full justify-center">
            {copy === 'copied' ? 'Link copied' : 'Copy link'}
          </Button>
          <p role="status" className="text-small leading-snug text-muted empty:hidden">
            {copy === 'copied' && 'Paste it into an email or message to yourself.'}
            {copy === 'failed' && (
              <>
                Couldn’t copy. The link is <span className="font-semibold break-all text-ink">{link}</span>
              </>
            )}
          </p>
          <div className="flex flex-col gap-1.5 border-t border-line pt-4 text-body">
            {CASE_STUDY_URL && (
              <a href={CASE_STUDY_URL} className="text-copy underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
                Read the case study
              </a>
            )}
            <a href={PORTFOLIO_URL} className="text-copy underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
              Tyler Hagan, portfolio
            </a>
          </div>
        </section>
      </main>

      <footer className="px-2 pt-1 text-small text-muted">Concept by Tyler Hagan · fictional data</footer>
    </div>
  )
}
