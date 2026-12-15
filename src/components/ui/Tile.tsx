import type { HTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

/** The white rounded panel every screen is built from. */
export function Tile({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn('rounded-tile bg-surface', className)} {...props} />
}
