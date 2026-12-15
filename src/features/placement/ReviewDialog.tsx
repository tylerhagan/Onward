import { useEffect, useId, useRef } from 'react'
import { Button } from '../../components/ui/Button'
import { Tag } from '../../components/ui/Tag'
import type { PlacementOption } from '../../data/types'
import { permissionFor, permissionLabel } from '../../lib/permissions'

interface ReviewDialogProps {
  option: PlacementOption | null
  pending: boolean
  error: string | null
  onApprove: (option: PlacementOption) => void
  onClose: () => void
}

/**
 * Exactly what approving an option does, step by step, each with the
 * permission that makes it the coordinator's call. Native <dialog>, so focus
 * is trapped and Escape closes it.
 */
export function ReviewDialog({ option, pending, error, onApprove, onClose }: ReviewDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (option && !d.open) d.showModal()
    if (!option && d.open) d.close()
  }, [option])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[560px] max-w-[calc(100vw-40px)] rounded-tile bg-surface p-0 text-ink backdrop:bg-ink/40"
    >
      {option && (
        <div className="flex flex-col gap-4 p-7">
          <div className="flex flex-col gap-1">
            <span className="text-[14px] text-muted">Review before anything is sent</span>
            <h2 id={titleId} className="text-[28px] leading-tight font-bold tracking-[-0.035em]">
              {option.title}
            </h2>
            <p className="text-[15px] text-body">{option.detail}</p>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-[15px] font-semibold">Approving this will</h3>
            <ul className="flex flex-col gap-2">
              {option.steps.map((s) => (
                <li
                  key={s.text}
                  className="flex items-start justify-between gap-4 rounded-control bg-surface-2 px-4 py-3 text-[15px]"
                >
                  <span>{s.text}</span>
                  <Tag tone="ink" className="text-[13px]">
                    {permissionLabel[permissionFor(s.action)]}
                  </Tag>
                </li>
              ))}
            </ul>
            <p className="text-[14px] text-muted">
              {option.cost} The agent does only what is listed; everything else stays a draft.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-control bg-red-tint px-4 py-2.5 text-[15px] font-semibold text-red">
              Not approved. {error}
            </p>
          )}

          <div className="flex justify-end gap-2.5">
            <Button type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" variant="primary" disabled={pending} onClick={() => onApprove(option)}>
              {pending ? 'Approving…' : option.confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  )
}
