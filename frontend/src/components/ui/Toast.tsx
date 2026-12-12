import { useEffect } from 'react'
import { X, CheckCircle, AlertTriangle, Info, AlertCircle } from 'lucide-react'
import { useToast } from '../../context/ToastContext'

const icons = {
  success: CheckCircle,
  warning: AlertTriangle,
  error: AlertCircle,
  info: Info,
}

const colors = {
  success: 'toast-success',
  warning: 'toast-warning',
  error: 'toast-error',
  info: 'toast-info',
}

export function ToastContainer() {
  const { toasts, hideToast } = useToast()

  useEffect(() => {
    const timers = toasts
      .filter(t => t.duration && t.duration > 0)
      .map(t => setTimeout(() => hideToast(t.id), t.duration))
    return () => timers.forEach(clearTimeout)
  }, [toasts, hideToast])

  if (toasts.length === 0) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-full max-w-sm" role="region" aria-live="polite" aria-label="Notifications">
      {toasts.map(toast => (
        <ToastItem key={toast.id} toast={toast} onClose={hideToast} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onClose }: { toast: { id: string; type: 'success' | 'warning' | 'error' | 'info'; title: string; message?: string }; onClose: (id: string) => void }) {
  const Icon = icons[toast.type]
  const colorClass = colors[toast.type]

  return (
    <div className={`${colorClass} flex items-start gap-3 p-4 rounded-xl shadow-xl animate-slide-up border`} role="alert">
      <div className="flex-shrink-0 mt-0.5">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm">{toast.title}</p>
        {toast.message && (
          <p className="mt-1 text-sm opacity-90">{toast.message}</p>
        )}
      </div>
      <button
        onClick={() => onClose(toast.id)}
        className="flex-shrink-0 p-1 rounded-lg hover:bg-white/10 transition-colors"
        aria-label="Dismiss notification"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  )
}