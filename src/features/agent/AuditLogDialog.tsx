import { useEffect, useId, useRef } from 'react'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import type { AgentEvent, Case } from '../../data/types'
import { permissionFor, permissionLabel, permissionTone } from '../../lib/permissions'

interface AuditLogDialogProps {
  open: boolean
  events: AgentEvent[]
  cases: Case[]
  onClose: () => void
}

/**
 * Every agent event today, newest first: when, on which case, what it did and
 * the permission it acted under. Native <dialog>, so focus is trapped and
 * Escape closes it.
 */
export function AuditLogDialog({ open, events, cases, onClose }: AuditLogDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const agentCount = events.filter((e) => e.actor === 'Agent').length
  const patient = (caseId: string) => cases.find((c) => c.id === caseId)?.patient.name ?? caseId

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[960px] max-w-[calc(100vw-40px)] rounded-tile bg-surface p-0 text-ink backdrop:bg-ink/40"
    >
      {open && (
        <div className="flex max-h-[calc(100vh-80px)] flex-col gap-4 p-7">
          <div className="flex items-start justify-between gap-6">
            <div className="flex flex-col gap-1">
              <h2 id={titleId} className="text-[28px] leading-tight font-bold tracking-[-0.035em]">
                Audit log
              </h2>
              <p className="text-[15px] text-body">
                Everything the agent did today, newest first, and the permission it acted under. {agentCount}{' '}
                {agentCount === 1 ? 'agent entry' : 'agent entries'}, plus the reasons you gave.
              </p>
              <p className="text-[14px] text-muted">
                Reasons are reviewed by the ward lead. They don’t retrain the agent on their own.
              </p>
            </div>
            <Button type="button" onClick={onClose}>
              Close
            </Button>
          </div>

          <div tabIndex={0} aria-label="Audit log entries" className="relative min-h-0 overflow-y-auto rounded-card">
            <table className="w-full border-collapse text-left text-[14.5px]">
              <thead className="sticky top-0 bg-surface text-[13px] text-muted">
                <tr>
                  <th scope="col" className="w-[64px] py-2 pr-3 font-medium">
                    Time
                  </th>
                  <th scope="col" className="w-[72px] py-2 pr-3 font-medium">
                    Who
                  </th>
                  <th scope="col" className="w-[110px] py-2 pr-3 font-medium">
                    Case
                  </th>
                  <th scope="col" className="py-2 pr-3 font-medium">
                    What happened
                  </th>
                  <th scope="col" className="w-[230px] py-2 pr-3 font-medium">
                    Action
                  </th>
                  <th scope="col" className="w-[110px] py-2 font-medium">
                    Permission
                  </th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => {
                  const level = e.actor === 'Agent' ? permissionFor(e.action) : null
                  return (
                    <tr key={e.id} className="border-t border-line align-baseline">
                      <td className="tabular py-2.5 pr-3 text-muted">{e.at}</td>
                      <td className="py-2.5 pr-3 font-semibold">{e.actor}</td>
                      <td className="py-2.5 pr-3 font-semibold whitespace-nowrap">{patient(e.caseId)}</td>
                      <td className="py-2.5 pr-3 leading-snug">{e.text}</td>
                      <td className="py-2.5 pr-3 text-body">
                        {e.actor === 'Agent' ? e.action : <span className="text-muted">Your decision</span>}
                      </td>
                      <td className="py-2.5">
                        {level && (
                          <Tag tone={permissionTone[level]} className="whitespace-nowrap">
                            {permissionLabel[level]}
                          </Tag>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </dialog>
  )
}
