import { X, AlertTriangle, RefreshCw, Settings } from 'lucide-react'
import { useError } from '../../contexts/ErrorContext'
import { ErrorType, getErrorDisplayLocation } from '../../lib/errors'

export function ChatErrorBanner() {
  const { errors, dismissError, retryError, clearErrors } = useError()
  
  // Filter errors that should be displayed as chat banners
  const bannerErrors = errors.filter(error => 
    getErrorDisplayLocation(error.type) === 'banner'
  )

  if (bannerErrors.length === 0) {
    return null
  }

  // Show the most recent error
  const currentError = bannerErrors[bannerErrors.length - 1]

  const getErrorAction = () => {
    switch (currentError.type) {
      case ErrorType.API_KEY:
        return (
          <button
            onClick={() => {
              // This will be handled by navigation context later
              console.log('Navigate to settings')
              dismissError(currentError.id)
            }}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium 
                     rounded transition-colors"
            style={{ 
              backgroundColor: 'var(--color-primary)', 
              color: 'var(--color-primary-foreground)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.8'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1'
            }}
          >
            <Settings className="h-4 w-4" />
            Settings
          </button>
        )
      case ErrorType.RATE_LIMIT:
        return (
          <span className="text-xs px-2 py-1" style={{ color: 'var(--color-warning)' }}>
            Please wait before trying again
          </span>
        )
      default:
        return currentError.retryable ? (
          <button
            onClick={() => retryError(currentError.id)}
            className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium 
                     rounded transition-colors"
            style={{ 
              backgroundColor: 'var(--color-primary)', 
              color: 'var(--color-primary-foreground)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.8'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1'
            }}
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        ) : null
    }
  }

  return (
    <div className="rounded-lg p-3 mb-4" style={{ 
      backgroundColor: 'var(--color-warning-background)', 
      borderColor: 'var(--color-warning)', 
      borderWidth: '1px' 
    }}>
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-4 w-4 flex-shrink-0" style={{ color: 'var(--color-warning)' }} />
        
        <div className="flex-1 min-w-0">
          <p className="text-sm" style={{ color: 'var(--color-warning-foreground)' }}>
            {currentError.message}
          </p>
          
          {currentError.details && (
            <p className="text-xs mt-1" style={{ color: 'var(--color-warning-foreground)', opacity: '0.8' }}>
              {currentError.details}
            </p>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {getErrorAction()}
          
          {bannerErrors.length > 1 && (
            <button
              onClick={() => clearErrors()}
              className="text-xs px-2 py-1 transition-colors"
              style={{ color: 'var(--color-warning)', opacity: '0.8' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0.8'
              }}
            >
              Clear all ({bannerErrors.length})
            </button>
          )}
          
          {currentError.dismissible && (
            <button
              onClick={() => dismissError(currentError.id)}
              className="transition-colors"
              style={{ color: 'var(--color-warning)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '0.8'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '1'
              }}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      
      {bannerErrors.length > 1 && (
        <div className="text-xs mt-2" style={{ color: 'var(--color-warning)', opacity: '0.8' }}>
          {bannerErrors.length - 1} more error{bannerErrors.length > 2 ? 's' : ''} pending
        </div>
      )}
    </div>
  )
}