import { useSuspenseQuery } from '@tanstack/react-query'
import { getRouteApi } from '@tanstack/react-router'
import { caseQuery } from '../../api/queries'
import { PagePlaceholder } from '../../components/layout/PagePlaceholder'

const route = getRouteApi('/cases/$caseId/')

export function FocusPage() {
  const { caseId } = route.useParams()
  const { data: c } = useSuspenseQuery(caseQuery(caseId))
  return (
    <PagePlaceholder
      title={`Focus: ${c.patient.name}`}
      board="03 Focus mode"
      notes={[
        'Dimmed page (canvas-dim), queue on the left with no tile, one case card with the next two stacked behind it.',
        'Each open field is a card with its reason and options; every option has a key (1–4, E, A, N).',
        'The source panel shows the exact passage for the field in focus and follows focus as you move.',
        'J/K move between cases, Enter approves and moves to the next case with a short slide.',
      ]}
    />
  )
}
