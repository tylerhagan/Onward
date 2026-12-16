import * as Popover from '@radix-ui/react-popover'
import { designNotes, type DesignNoteScreen, type DesignNoteText } from '../../content/designNotes'
import { cn } from '../../lib/cn'
import { useDesignNotes } from '../../lib/designNotesState'

interface DesignNoteProps {
  screen: DesignNoteScreen
  id: string
  /** Where the marker sits on its anchor, which must be positioned (relative). Replaces the default, top-right. */
  className?: string
  /** A state note (see stateNotes) shown in this note's place, under the same number. */
  replaceWith?: DesignNoteText
}

/**
 * A numbered marker for one design note, anchored to the element it describes. Shown only while
 * Design notes are on. Ink, not blue: blue belongs to the agent and to links.
 */
export function DesignNote({ screen, id, className, replaceWith }: DesignNoteProps) {
  const on = useDesignNotes()
  const notes = designNotes[screen]
  const index = notes.findIndex((n) => n.id === id)
  const note = notes[index] && (replaceWith ?? notes[index])
  if (!on || !note) return null
  const n = index + 1

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`Design note ${n}: ${note.title}`}
        className={cn(
          'absolute z-10 grid size-7 place-items-center rounded-full bg-ink text-[13px] font-bold text-white shadow-[0_0_0_3px_#fff] hover:bg-ink-2 data-[state=open]:bg-ink-2',
          className ?? 'top-2 right-2',
        )}
      >
        {n}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={16}
          aria-label={`Design note ${n}`}
          className="z-50 w-[340px] rounded-card bg-ink px-5 pt-4 pb-5 text-white shadow-[0_18px_48px_-20px_rgba(11,11,12,.45)]"
        >
          <p className="text-[13px] text-white">Design note {n}</p>
          <p className="pt-1 text-[16px] leading-snug font-semibold">{note.title}</p>
          <p className="pt-2 text-[14.5px] leading-relaxed text-white">{note.text}</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
