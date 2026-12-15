import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import type { Tone } from '../../lib/status'

const tones: Record<Tone, string> = {
  ink: 'bg-[#e4e6eb] text-ink', // needs you: soft, with a dot, so black stays for actions
  red: 'bg-red-tint text-red',
  blue: 'bg-blue-tint text-blue',
  green: 'bg-green-tint text-green',
  grey: 'bg-grey-tint text-ink-2',
}

interface TagProps {
  tone: Tone
  children: ReactNode
  /** A small dot, used for live agent states. */
  live?: boolean
  className?: string
}

/** A coloured word on a soft tint. The product's only status shape. */
export function Tag({ tone, children, live, className }: TagProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-tag px-2.5 py-1 text-[13.5px] font-semibold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {(live || tone === 'ink') && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
