import { useEffect } from 'react'
import { X, AlertTriangle, AlertCircle, Info, RefreshCw } from 'lucide-react'
import { useError } from '../../contexts/ErrorContext'
import { AppError, ErrorSeverity, getErrorDisplayLocation } from '../../lib/errors'

interface ErrorToastProps {
  position?: 'top' | 'bottom'
  autoHide?: boolean
  autoHideDelay?: number
}

export function ErrorToast({ 
  position = 'top', 
  autoHide = true, 
  autoHideDelay = 5000 
}: ErrorToastProps) {
  const { errors, dismissError, retryError } = useError()
  
  // Filter errors that should be displayed as toasts
  const toastErrors = errors.filter(error => 
    getErrorDisplayLocation(error.type) === 'toast'
  )

  return (
    <div className={`fixed ${position === 'top' ? 'top-4' : 'bottom-4'} right-4 z-50 space-y-2`}>
      {toastErrors.map(error => (
        <ToastItem 
          key={error.id}
          error={error}
          onDismiss={() => dismissError(error.id)}
          onRetry={() => retryError(error.id)}
          autoHide={autoHide}
          autoHideDelay={autoHideDelay}
        />
      ))}
    </div>
  )
}

interface ToastItemProps {
  error: AppError
  onDismiss: () => void
  onRetry: () => void
  autoHide: boolean
  autoHideDelay: number
}

function ToastItem({ error, onDismiss, onRetry, autoHide, autoHideDelay }: ToastItemProps) {
  useEffect(() => {
    if (autoHide && error.dismissible) {
      const timer = setTimeout(onDismiss, autoHideDelay)
      return () => clearTimeout(timer)
    }
  }, [autoHide, autoHideDelay, error.dismissible, onDismiss])

  const getSeverityStyles = (severity: ErrorSeverity) => {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
        return 'bg-red-900/90 border-red-600 text-red-100'
      case ErrorSeverity.HIGH:
        return 'bg-orange-900/90 border-orange-600 text-orange-100'
      case ErrorSeverity.MEDIUM:
        return 'bg-yellow-900/90 border-yellow-600 text-yellow-100'
      case ErrorSeverity.LOW:
        return 'bg-blue-900/90 border-blue-600 text-blue-100'
      default:
        return 'bg-gray-900/90 border-gray-600 text-gray-100'
    }
  }

  const getSeverityIcon = (severity: ErrorSeverity) => {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
      case ErrorSeverity.HIGH:
        return <AlertTriangle className="h-5 w-5 flex-shrink-0" />
      case ErrorSeverity.MEDIUM:
        return <AlertCircle className="h-5 w-5 flex-shrink-0" />
      default:
        return <Info className="h-5 w-5 flex-shrink-0" />
    }
  }

  return (
    <div 
      className={`
        min-w-80 max-w-md p-4 rounded-lg border backdrop-blur-sm
        transform transition-all duration-300 ease-in-out
        ${getSeverityStyles(error.severity)}
        animate-in slide-in-from-right-2 duration-300
      `}
    >
      <div className="flex items-start gap-3">
        {getSeverityIcon(error.severity)}
        
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">
            {error.message}
          </p>
          
          {error.details && (
            <p className="text-xs mt-1 opacity-80">
              {error.details}
            </p>
          )}
          
          <div className="flex items-center gap-2 mt-2">
            {error.retryable && (
              <button
                onClick={onRetry}
                className="text-xs px-2 py-1 rounded bg-white/20 hover:bg-white/30 
                         transition-colors flex items-center gap-1"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            )}
            
            <span className="text-xs opacity-60">
              {error.timestamp.toLocaleTimeString()}
            </span>
          </div>
        </div>
        
        {error.dismissible && (
          <button
            onClick={onDismiss}
            className="text-white/70 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}