import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Logo } from '../../components/ui/Logo'
import { usePageTitle } from '../../lib/usePageTitle'

/** The write-up of this project. The link stays hidden until there is one. */
export const CASE_STUDY_URL = ''
const PORTFOLIO_URL = 'https://tylerhagan.co.uk'

/** Optional screen recording. Drop a file at public/demo.mp4 and it appears; without one the slot stays hidden. */
const DEMO_VIDEO = '/demo.mp4'

type CopyState = 'idle' | 'copied' | 'failed'

/**
 * Shown instead of the app below 900px wide. The prototype's screens put the letter beside the decisions,
 * which needs a desktop, so a phone gets the idea, an optional video and a way to send the link onwards.
 */
export function PhonePage() {
  usePageTitle()
  const [video, setVideo] = useState<'loading' | 'ready' | 'missing'>('loading')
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
        <span className="rounded-tag bg-grey-tint px-2 py-0.5 text-[12.5px] font-semibold text-ink-2">Concept</span>
      </header>

      <main className="flex flex-col gap-3">
        <section className="rounded-tile bg-surface px-6 pt-6 pb-7">
          <p className="text-[15px] text-muted">Prototype · hospital discharge management</p>
          <h1 className="pt-2 text-[30px] leading-[1.05] font-bold tracking-[-0.04em]">
            An agent that prepares discharge referrals, so coordinators can decide.
          </h1>
        </section>

        {/* The one blue emphasis block on this screen. Text on it is full white. */}
        <section aria-label="The core idea" className="rounded-tile bg-blue px-6 pt-6 pb-7 text-white">
          <p className="text-[42px] leading-[0.98] font-bold tracking-[-0.05em]">The agent proposes, people decide.</p>
          <p className="pt-4 text-[16px] leading-snug">
            It reads the letter, flags what it isn’t sure of and drafts the referral. Nothing reaches a provider until
            the coordinator approves it.
          </p>
        </section>

        {video !== 'missing' && (
          <figure hidden={video !== 'ready'} className="overflow-hidden rounded-tile bg-ink">
            <video
              src={DEMO_VIDEO}
              controls
              muted
              playsInline
              preload="metadata"
              aria-label="Screen recording of the prototype"
              onLoadedMetadata={() => setVideo('ready')}
              onError={() => setVideo('missing')}
              className="block aspect-video w-full"
            />
            <figcaption className="px-5 py-3 text-[14px] text-white">A short walk through the prototype.</figcaption>
          </figure>
        )}

        <section aria-labelledby="desktop-title" className="flex flex-col gap-4 rounded-tile bg-surface px-6 pt-6 pb-6">
          <div className="flex flex-col gap-2">
            <h2 id="desktop-title" className="text-[24px] leading-tight font-bold tracking-[-0.03em]">
              Best on a desktop
            </h2>
            <p className="text-[16px] leading-snug text-body">
              Onward puts the discharge letter beside the decisions it needs, which takes a wide screen. Open this link
              on a laptop or desktop to try it.
            </p>
          </div>
          <Button variant="primary" size="lg" onClick={copyLink} className="w-full justify-center">
            {copy === 'copied' ? 'Link copied' : 'Copy link'}
          </Button>
          <p role="status" className="text-[14px] leading-snug text-muted empty:hidden">
            {copy === 'copied' && 'Paste it into an email or message to yourself.'}
            {copy === 'failed' && (
              <>
                Couldn’t copy. The link is <span className="font-semibold break-all text-ink">{link}</span>
              </>
            )}
          </p>
          <div className="flex flex-col gap-1.5 border-t border-line pt-4 text-[15px]">
            {CASE_STUDY_URL && (
              <a href={CASE_STUDY_URL} className="text-body underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
                Read the case study
              </a>
            )}
            <a href={PORTFOLIO_URL} className="text-body underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink">
              Tyler Hagan, portfolio
            </a>
          </div>
        </section>
      </main>

      <footer className="px-2 pt-1 text-[13.5px] text-muted">Concept by Tyler Hagan · fictional data</footer>
    </div>
  )
}
