import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'

type BadgeVariant =
  | 'default'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'
  | 'outline'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: 'sm' | 'md'
  dot?: boolean
  dotColor?: string
  children?: ReactNode
}

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-brand-500/15 text-brand-400 border border-brand-500/30',
  success: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
  danger: 'bg-red-500/15 text-red-400 border border-red-500/30',
  info: 'bg-blue-500/15 text-blue-400 border border-blue-500/30',
  neutral: 'bg-surface-700 text-surface-400 border border-surface-600',
  outline: 'bg-transparent text-surface-400 border border-surface-600',
}

const lightOverrides: Record<BadgeVariant, string> = {
  default: 'bg-brand-500/15 text-brand-600 border border-brand-500/30',
  success: 'bg-emerald-500/15 text-emerald-600 border border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-600 border border-amber-500/30',
  danger: 'bg-red-500/15 text-red-600 border border-red-500/30',
  info: 'bg-blue-500/15 text-blue-600 border border-blue-500/30',
  neutral: 'bg-surface-100 text-surface-600 border border-surface-300',
  outline: 'bg-transparent text-surface-500 border border-surface-300',
}

const sizeClasses = {
  sm: 'px-2 py-0.5 text-[10px]',
  md: 'px-2.5 py-0.5 text-xs',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'outline'
  size?: 'sm' | 'md'
  dot?: boolean
  dotColor?: string
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      children,
      variant = 'default',
      size = 'md',
      dot = false,
      dotColor,
      className = '',
      ...props
    },
    ref,
  ) => {
    return (
      <span
        ref={ref}
        className={`
          inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium
          ${sizeClasses[size]} ${variantClasses[variant]} ${className}
        `}
        {...props}
      >
        {dot && (
          <span
            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: dotColor || 'currentColor' }}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    )
  }
)

Badge.displayName = 'Badge'