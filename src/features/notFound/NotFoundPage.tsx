import { Link } from '@tanstack/react-router'
import { Button } from '../../components/ui/Button'
import { Tile } from '../../components/ui/Tile'
import { usePageTitle } from '../../lib/usePageTitle'

/** A link that leads nowhere: say so plainly, and offer the way back. */
export function NotFoundPage() {
  usePageTitle('Page not found')
  return (
    <Tile className="flex flex-1 flex-col justify-between p-12">
      <div className="flex flex-col gap-4">
        <span className="text-[15px] text-muted">404 · nothing at this address</span>
        <h1 className="max-w-[16ch] text-[72px] leading-[0.95] font-bold tracking-[-0.055em]">This page isn’t here.</h1>
        <p className="max-w-[52ch] text-[18px] leading-normal text-body">
          The link may be old, or the case may have a different name. Every case is on the overview, most urgent first.
        </p>
        <div className="flex gap-2.5 pt-3">
          <Button variant="primary" size="lg" asChild>
            <Link to="/">Back to the overview</Link>
          </Button>
          <Button size="lg" asChild>
            <Link to="/timeline">See who leaves when</Link>
          </Button>
          <Button size="lg" asChild>
            <Link to="/patterns">How it’s built: patterns</Link>
          </Button>
        </div>
      </div>
      <p className="border-t border-line pt-4 text-[14px] text-muted">
        Onward is a concept with fictional data. Nothing here is a real patient.
      </p>
    </Tile>
  )
}
