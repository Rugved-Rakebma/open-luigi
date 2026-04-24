import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { 
  AppError, 
  ErrorType, 
  ErrorState, 
  createError, 
  classifyError
} from '../lib/errors'

const ErrorContext = createContext<ErrorState | undefined>(undefined)

interface ErrorProviderProps {
  children: ReactNode
}

export function ErrorProvider({ children }: ErrorProviderProps) {
  const [errors, setErrors] = useState<AppError[]>([])

  const showError = useCallback((
    type: ErrorType, 
    message: string, 
    options: Partial<AppError> = {}
  ): string => {
    const error = createError(type, message, options)
    
    setErrors(prev => {
      // Prevent duplicate errors of the same type and message
      const isDuplicate = prev.some(
        e => e.type === error.type && e.message === error.message
      )
      
      if (isDuplicate) {
        return prev
      }
      
      // Limit total errors to prevent memory issues
      const newErrors = [...prev, error]
      return newErrors.slice(-10) // Keep only last 10 errors
    })
    
    return error.id
  }, [])

  const dismissError = useCallback((id: string) => {
    setErrors(prev => prev.filter(error => error.id !== id))
  }, [])

  const clearErrors = useCallback((type?: ErrorType) => {
    if (type) {
      setErrors(prev => prev.filter(error => error.type !== type))
    } else {
      setErrors([])
    }
  }, [])

  const retryError = useCallback((id: string) => {
    const error = errors.find(e => e.id === id)
    if (error?.retryable && error?.onRetry) {
      error.onRetry()
      dismissError(id)
    }
  }, [errors, dismissError])

  const value: ErrorState = {
    errors,
    showError,
    dismissError,
    clearErrors,
    retryError
  }

  return (
    <ErrorContext.Provider value={value}>
      {children}
    </ErrorContext.Provider>
  )
}

export function useError(): ErrorState {
  const context = useContext(ErrorContext)
  if (!context) {
    throw new Error('useError must be used within an ErrorProvider')
  }
  return context
}

// Convenience hook for handling async operations with error management
export function useErrorHandler() {
  const { showError } = useError()
  
  const handleError = useCallback((error: unknown) => {
    const { type, message } = classifyError(error)
    return showError(type, message)
  }, [showError])
  
  const withErrorHandling = useCallback(<T extends any[], R>(
    fn: (...args: T) => Promise<R>
  ) => {
    return async (...args: T): Promise<R | null> => {
      try {
        return await fn(...args)
      } catch (error) {
        handleError(error)
        return null
      }
    }
  }, [handleError])
  
  return { handleError, withErrorHandling }
}