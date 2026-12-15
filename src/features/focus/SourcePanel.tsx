import { DesignNote } from '../../components/ui/DesignNote'
import type { Case, ExtractedField, SourceRef } from '../../data/types'

const before = [86, 96, 66]
const after = [92, 74, 88, 52, 80, 62]

/**
 * The letter page the field in focus came from, with the exact passage outlined.
 * The surrounding lines are a stand-in for the rest of the page.
 */
export function SourcePanel({ c, field, source }: { c: Case; field: ExtractedField | undefined; source?: SourceRef }) {
  const unreadable = field?.state === 'onHold' ? c.document.unreadablePages[0] : undefined

  return (
    <aside aria-label="Source" className="relative flex flex-col gap-5 bg-surface-2 px-9 py-11">
      <DesignNote screen="focus" id="evidence" className="top-3 right-3" />
      <div className="flex items-center justify-between">
        <span className="text-[15px] font-medium text-muted">Source</span>
        {source && (
          <span className="rounded-tag bg-blue-tint px-2.5 py-1 text-[15px] font-semibold text-blue">
            Page {source.page}
          </span>
        )}
        {unreadable && (
          <span className="rounded-tag bg-red-tint px-2.5 py-1 text-[15px] font-semibold text-red">
            Page {unreadable} unreadable
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2.5 rounded-card bg-surface p-5">
        {before.map((w, i) => (
          <span key={`b${i}`} aria-hidden className="h-[7px] rounded-full bg-line" style={{ width: `${w}%` }} />
        ))}
        {source ? (
          <blockquote
            lang="de"
            className="my-1.5 rounded-[10px] border-2 border-blue bg-surface px-3 py-2 text-[14px] leading-snug text-ink"
          >
            {source.quote}
          </blockquote>
        ) : (
          <p className="my-1.5 rounded-[10px] border-2 border-dashed border-line-strong px-3 py-2 text-[14px] leading-snug text-body">
            {unreadable
              ? `Page ${unreadable} could not be read. This field waits on it.`
              : `Not found on any of the ${c.document.pages} pages.`}
          </p>
        )}
        {after.map((w, i) => (
          <span key={`a${i}`} aria-hidden className="h-[7px] rounded-full bg-line" style={{ width: `${w}%` }} />
        ))}
      </div>

      <p className="text-[15px] leading-relaxed text-body">
        The source follows the field you’re on, so checking never means hunting through the PDF.
      </p>
    </aside>
  )
}
