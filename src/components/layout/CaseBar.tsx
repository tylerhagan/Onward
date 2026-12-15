import { Link } from '@tanstack/react-router'
import type { Case } from '../../data/types'
import { Button } from '../ui/Button'
import { Tile } from '../ui/Tile'
import { StepChips } from './StepChips'

export function CaseBar({ c }: { c: Case }) {
  return (
    <Tile className="flex shrink-0 items-center justify-between py-3.5 pr-4 pl-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/" aria-label="Back to overview">
            ←
          </Link>
        </Button>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[26px] leading-tight font-bold tracking-[-0.035em]">
            {c.patient.name}
            <span className="font-normal text-muted">, {c.patient.age}</span>
          </h1>
          <span className="text-[13px] text-muted">
            {c.aftercare} · {c.patient.department} · Case {c.reference}
          </span>
        </div>
      </div>
      <StepChips steps={c.steps} />
    </Tile>
  )
}
