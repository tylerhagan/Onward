import type { SourceRef } from '../../data/types'

/** Where a value came from: "Page 2", pointing at the exact passage. Blue, because it's a link. */
export function SourceLink({ label, source, onSelect }: { label: string; source: SourceRef; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${label}: show the passage on page ${source.page}`}
      className="text-[14.5px] font-medium whitespace-nowrap text-blue hover:underline"
    >
      Page {source.page}
    </button>
  )
}
