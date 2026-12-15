import { DesignNote } from '../../components/ui/DesignNote'
import { useEffect, useRef } from 'react'
import { Tag } from '../../components/ui/Tag'
import type { Case, ExtractedField } from '../../data/types'
import { cn } from '../../lib/cn'
import { needsDecision } from '../../lib/decisions'
import type { Passage } from '../../lib/pages'

interface LetterPanelProps {
  c: Case
  page: number
  passages: Passage[]
  /** The passage that belongs to the selected field, outlined in blue. */
  selected: Passage | undefined
  onPage: (page: number) => void
  onSelectPassage: (passage: Passage) => void
}

// Stand-in lines for the rest of the letter, so passages sit where text would be.
const fillers = [
  [88, 72, 80],
  [94, 86, 58],
  [90, 78],
  [84, 92, 66, 40],
  [96, 70],
  [86, 62, 90],
]
const unreadableLines = [74, 62, 80, 88, 82, 58, 90, 76, 54, 66, 60, 86, 78, 50, 92, 70, 62, 84, 56, 74]

/**
 * The letter, on the right as in focus mode: each passage the agent used is
 * numbered and clickable. Selected is blue, passages still waiting on a
 * decision are dashed grey, the rest stay quiet.
 */
export function LetterPanel({ c, page, passages, selected, onPage, onSelectPassage }: LetterPanelProps) {
  const { document: doc } = c
  const onPageNow = passages.filter((p) => p.page === page)
  const unreadable = doc.unreadablePages.includes(page)
  const skipped = doc.skippedPages?.includes(page)
  const refs = useRef(new Map<number, HTMLButtonElement>())
  const fieldOf = (id: string): ExtractedField | undefined => c.fields.find((f) => f.id === id)

  // Selecting a field scrolls its passage into view.
  const selectedN = selected?.page === page ? selected.n : undefined
  useEffect(() => {
    if (selectedN === undefined) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    refs.current.get(selectedN)?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
  }, [selectedN])

  return (
    <section
      aria-labelledby="letter-title"
      className="relative flex min-h-0 flex-col gap-4 rounded-tile bg-surface p-7"
    >
      <DesignNote screen="review" id="source" />
      <div className="flex items-center justify-between gap-4">
        <h2 id="letter-title" className="text-[17px] font-semibold">
          {doc.name}{' '}
          <span className="font-normal text-muted">
            · page {page} of {doc.pages}
          </span>
        </h2>
        <div role="group" aria-label="Pages" className="flex gap-1.5">
          {Array.from({ length: doc.pages }, (_, i) => i + 1).map((p) => {
            const bad = doc.unreadablePages.includes(p)
            return (
              <button
                key={p}
                type="button"
                aria-pressed={p === page}
                aria-label={bad ? `Page ${p}, unreadable` : `Page ${p}`}
                onClick={() => onPage(p)}
                className={cn(
                  'grid h-9 min-w-9 place-items-center rounded-full px-2.5 text-[15px] font-semibold transition-colors',
                  p === page ? 'bg-ink text-white' : 'bg-surface-2 text-ink hover:bg-line',
                )}
              >
                {bad ? `${p} ×` : p}
              </button>
            )
          })}
        </div>
      </div>

      <div
        tabIndex={onPageNow.length === 0 ? 0 : undefined}
        aria-label={`Page ${page} of the letter`}
        role="region"
        className="min-h-0 flex-1 relative overflow-y-auto rounded-card bg-surface-2 p-5"
      >
        <div className="relative flex min-h-full flex-col gap-2.5 rounded-[12px] bg-surface px-9 py-8 shadow-[0_1px_2px_rgba(11,11,12,0.06)]">
          {page === 1 && !unreadable && (
            <div className="flex flex-col gap-4 pb-3">
              <div className="flex justify-between text-[12.5px] text-muted">
                <span>Klinikum Musterstadt · {c.patient.department}</span>
                <span>Page 1</span>
              </div>
              <p lang="de" className="text-[22px] font-bold tracking-[-0.02em]">
                Entlassbrief
              </p>
            </div>
          )}

          {unreadable ? (
            <>
              <div aria-hidden className="flex flex-col gap-2.5 opacity-50 blur-[1.5px]">
                {unreadableLines.map((w, i) => (
                  <span key={i} className="h-[7px] rounded-full bg-line" style={{ width: `${w}%` }} />
                ))}
              </div>
              <div className="absolute inset-x-8 top-1/2 flex -translate-y-1/2 flex-col items-start gap-2.5 rounded-card bg-surface p-5 shadow-[0_8px_30px_rgba(11,11,12,0.12)]">
                <Tag tone="red">Unreadable</Tag>
                <p className="text-[15px] leading-snug text-body">
                  {doc.unreadableReason ?? 'Too faint to extract anything safely.'}
                  {skipped && ' You chose to go on without it.'}
                </p>
              </div>
            </>
          ) : (
            <>
              {onPageNow.map((p, i) => {
                const field = fieldOf(p.fieldId)
                const isSelected = selected?.n === p.n
                const unsure = !isSelected && field !== undefined && needsDecision(field)
                return (
                  <div key={p.n} className="flex flex-col gap-2.5">
                    {(fillers[i % fillers.length] ?? []).map((w, j) => (
                      <span key={j} aria-hidden className="h-[7px] rounded-full bg-line" style={{ width: `${w}%` }} />
                    ))}
                    <button
                      ref={(el) => {
                        if (el) refs.current.set(p.n, el)
                        else refs.current.delete(p.n)
                      }}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => onSelectPassage(p)}
                      className={cn(
                        'relative my-2 rounded-[10px] border px-4 py-2.5 text-left text-[15px] leading-snug text-ink transition-colors',
                        isSelected
                          ? 'border-blue bg-surface ring-1 ring-blue'
                          : unsure
                            ? 'border-dashed border-[#9a9ca3] bg-surface hover:border-ink'
                            : 'border-transparent bg-surface-2 hover:border-line-strong',
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'absolute -top-2.5 right-3 bg-surface px-1.5 text-[12.5px] leading-none font-semibold',
                          isSelected ? 'text-blue' : 'text-muted',
                        )}
                      >
                        {p.n}
                        {isSelected && ' · selected'}
                      </span>
                      <span className="sr-only">
                        Passage {p.n}, {field?.label ?? 'field'}:{' '}
                      </span>
                      <span lang="de">{p.quote}</span>
                    </button>
                  </div>
                )
              })}
              {[82, 90, 64, 76].map((w, j) => (
                <span key={`end${j}`} aria-hidden className="h-[7px] rounded-full bg-line" style={{ width: `${w}%` }} />
              ))}
            </>
          )}
        </div>
      </div>
    </section>
  )
}
