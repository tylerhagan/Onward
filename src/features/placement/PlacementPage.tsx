import { PagePlaceholder } from '../../components/layout/PagePlaceholder'

export function PlacementPage() {
  return (
    <PagePlaceholder
      title="Wagner leaves Thursday. The only offer starts Saturday."
      board="08 Wagner: closing the gap, then 09 Offer withdrawn"
      notes={[
        'Proactive: the agent found the gap itself and prepared options ranked by: covers discharge day, fewest moves, distance.',
        'Each option says what it costs and exactly what it needs from the coordinator; one is marked Suggested.',
        'A trail of what the agent did (and that it sent nothing), plus its permissions on this case.',
        'Recovery state: the offer is withdrawn, the agent cancels its own draft (nothing to undo) and replans in under a minute.',
      ]}
    />
  )
}
