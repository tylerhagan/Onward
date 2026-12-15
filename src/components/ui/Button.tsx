import { Slot } from '@radix-ui/react-slot'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'quiet'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  // Black by default, blue on hover: black means "your action".
  primary: 'bg-ink text-white border-ink hover:bg-blue hover:border-blue',
  secondary: 'bg-surface text-ink border-line-strong hover:border-ink',
  ghost: 'bg-canvas text-ink border-canvas hover:border-line-strong',
  quiet: 'bg-transparent text-blue border-transparent hover:bg-blue-tint',
}

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-[13.5px]',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3.5 text-[15px]',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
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
