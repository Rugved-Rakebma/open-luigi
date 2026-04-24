import { AlertCircle } from 'lucide-react'

interface InlineErrorProps {
  message?: string
  show?: boolean
  className?: string
}

export function InlineError({ message, show = true, className = '' }: InlineErrorProps) {
  if (!message || !show) {
    return null
  }

  return (
    <div className={`flex items-center gap-2 text-sm mt-1 ${className}`} style={{ color: 'var(--color-destructive)' }}>
      <AlertCircle className="h-4 w-4 flex-shrink-0" />
      <span>{message}</span>
    </div>
  )
}

interface FieldErrorProps {
  error?: string
  touched?: boolean
  className?: string
}

export function FieldError({ error, touched = true, className }: FieldErrorProps) {
  return (
    <InlineError 
      message={error} 
      show={touched && !!error} 
      className={className}
    />
  )
}