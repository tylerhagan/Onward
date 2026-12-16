import { Slot } from '@radix-ui/react-slot'
import type { ComponentProps } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'quiet'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  // Black means "your action". Hover is a shade lighter, never blue: blue means the agent.
  primary: 'bg-ink text-white border-ink hover:bg-ink-2 hover:border-ink-2',
  secondary: 'bg-surface text-ink border-line-strong hover:border-ink',
  ghost: 'bg-canvas text-ink border-canvas hover:border-line-strong',
  quiet: 'bg-transparent text-blue border-transparent hover:bg-blue-tint',
}

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-small',
  md: 'px-4 py-2.5 text-small',
  lg: 'px-5 py-3.5 text-body',
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant
  size?: Size
  /** Render the child (e.g. a router Link) with button styles. */
  asChild?: boolean
}

export function Button({ variant = 'secondary', size = 'md', asChild, className, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return (
    <Comp
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-control border font-semibold transition-colors',
        'disabled:pointer-events-none disabled:opacity-30',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}
