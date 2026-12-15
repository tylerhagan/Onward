import { PagePlaceholder } from '../../components/layout/PagePlaceholder'

export function AgentPermissionsPage() {
  return (
    <PagePlaceholder
      title="What the agent may do."
      board="10 What the agent may do"
      notes={[
        'Three columns: On its own (blue), Asks you first (ink), Never (red), each item with a one-line why.',
        'Rule of thumb: the agent works alone only where a mistake is cheap to undo and no data leaves the hospital.',
        'Footer: every action is logged, with the latest entry and a link to the audit log.',
        'Source of truth for these rules: AGENT_PERMISSIONS in src/lib/permissions.ts.',
      ]}
    />
  )
}
