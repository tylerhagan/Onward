import { Tag } from '../../components/ui/Tag'
import { permissionLabel, permissionTone, type Permission } from '../../lib/permissions'

/** What the agent may do with an action: On its own (blue, the agent), Asks you (needs you), Never (red). */
export function PermissionTag({ level }: { level: Permission }) {
  return (
    <Tag tone={permissionTone[level]} className="whitespace-nowrap">
      {permissionLabel[level]}
    </Tag>
  )
}
