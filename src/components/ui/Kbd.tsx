import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** A keyboard key hint. Every focus-mode action has one. */
export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-md border border-b-2 border-[#c9cbd1] bg-surface px-1.5 font-sans text-caption font-semibold text-ink',
        className,
      )}
    >
      {children}
    </kbd>
  )
}
