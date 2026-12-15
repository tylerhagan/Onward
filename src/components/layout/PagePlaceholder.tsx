import { Tile } from '../ui/Tile'

/**
 * Temporary stand-in for screens not built yet. Each names the canvas board
 * it should be built from, so whoever picks it up knows the target.
 */
export function PagePlaceholder({ title, board, notes }: { title: string; board: string; notes: string[] }) {
  return (
    <Tile className="flex flex-1 flex-col gap-4 p-10">
      <span className="text-[13px] font-medium text-muted">Not built yet · canvas board “{board}”</span>
      <h1 className="text-title font-bold">{title}</h1>
      <ul className="max-w-[64ch] list-disc space-y-1 pl-5 text-[15px] text-body">
        {notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </Tile>
  )
}
