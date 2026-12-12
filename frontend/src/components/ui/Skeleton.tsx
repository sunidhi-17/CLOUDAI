interface SkeletonProps {
  variant?: 'text' | 'circular' | 'rectangular' | 'card'
  width?: string | number
  height?: string | number
  className?: string
}

export function Skeleton({
  variant = 'text',
  width,
  height,
  className = '',
}: SkeletonProps) {
  const baseStyles = 'animate-pulse bg-surface-700 rounded'

  const variantStyles = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
    card: 'rounded-xl',
  }

  const sizeStyles = {
    width: width ? `w-${width}` : 'w-full',
    height: height ? `h-${height}` : variant === 'text' ? 'h-4' : 'h-20',
  }

  return (
    <div
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles.width} ${sizeStyles.height} ${className}`}
      aria-hidden="true"
    />
  )
}

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`glass-card rounded-xl ${className}`} aria-hidden="true">
      <div className="p-4 space-y-3">
        <Skeleton variant="rectangular" width="3/4" height="1.5rem" />
        <Skeleton variant="text" width="1/2" />
        <Skeleton variant="text" width="1/3" />
        <div className="pt-2 space-y-2">
          <Skeleton variant="text" width="1/4" />
          <Skeleton variant="text" width="1/3" />
        </div>
      </div>
    </div>
  )
}

export function SkeletonTable({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
  return (
    <div className="table-container" aria-hidden="true">
      <table className="table">
        <thead>
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i}><Skeleton variant="text" width="80%" /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, row) => (
            <tr key={row}>
              {Array.from({ length: columns }).map((_, col) => (
                <td key={col}><Skeleton variant="text" width="80%" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SkeletonFindingCard({ className = '' }: { className?: string }) {
  return (
    <div className={`glass-card rounded-xl p-5 ${className}`} aria-hidden="true">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton variant="text" width="60px" height="1.25rem" />
            <Skeleton variant="text" width="80px" height="1.25rem" />
            <Skeleton variant="text" width="100px" height="1.25rem" />
          </div>
          <Skeleton variant="text" width="60%" height="1.25rem" />
          <Skeleton variant="text" width="40%" height="0.875rem" />
        </div>
        <Skeleton variant="rectangular" width="60px" height="2.5rem" />
      </div>
      <Skeleton variant="rectangular" width="100%" height="3rem" className="rounded-lg" />
      <Skeleton variant="rectangular" width="100%" height="3rem" className="rounded-lg mt-2" />
    </div>
  )
}