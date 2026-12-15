import { PagePlaceholder } from '../../components/layout/PagePlaceholder'

export function ApprovePage() {
  return (
    <PagePlaceholder
      title="Check what you changed."
      board="06 Approval gate"
      notes={[
        'Left: a table of changed fields (suggested struck through, your value in a blue tag, the source).',
        'Right: a blue panel with “14 matching providers” at heading size, the criteria, a checklist and the send button.',
        'Sending is only possible when no field is in check or on hold (the API enforces this too).',
      ]}
    />
  )
}
