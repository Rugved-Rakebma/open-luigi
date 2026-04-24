// Error Types and Centralized Error Management System

export enum ErrorType {
  NETWORK = 'network',
  AUTHENTICATION = 'authentication', 
  VALIDATION = 'validation',
  API_KEY = 'api_key',
  RATE_LIMIT = 'rate_limit',
  DATABASE = 'database',
  UNKNOWN = 'unknown'
}

export enum ErrorSeverity {
  LOW = 'low',
  MEDIUM = 'medium', 
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface AppError {
  id: string
  type: ErrorType
  severity: ErrorSeverity
  message: string
  details?: string
  timestamp: Date
  dismissible?: boolean
  retryable?: boolean
  onRetry?: () => void
}

export interface ErrorState {
  errors: AppError[]
  showError: (type: ErrorType, message: string, options?: Partial<AppError>) => string
  dismissError: (id: string) => void
  clearErrors: (type?: ErrorType) => void
  retryError: (id: string) => void
}

// Error message templates
export const ERROR_MESSAGES = {
  [ErrorType.NETWORK]: {
    CONNECTION_FAILED: 'Unable to connect to the server. Please check your internet connection.',
    TIMEOUT: 'Request timed out. Please try again.',
    OFFLINE: 'You appear to be offline. Please check your internet connection.'
  },
  [ErrorType.AUTHENTICATION]: {
    LOGIN_FAILED: 'Login failed. Please check your credentials and try again.',
    SESSION_EXPIRED: 'Your session has expired. Please log in again.',
    UNAUTHORIZED: 'You are not authorized to perform this action.'
  },
  [ErrorType.VALIDATION]: {
    REQUIRED_FIELD: 'This field is required.',
    INVALID_EMAIL: 'Please enter a valid email address.',
    INVALID_FORMAT: 'Invalid format. Please check your input.'
  },
  [ErrorType.API_KEY]: {
    MISSING: 'API key is required. Please add your Anthropic API key in Settings.',
    INVALID: 'Invalid API key. Please check your Anthropic API key in Settings.',
    QUOTA_EXCEEDED: 'API quota exceeded. Please check your Anthropic account.',
    UNAUTHORIZED: 'API key unauthorized. Please verify your Anthropic API key.'
  },
  [ErrorType.RATE_LIMIT]: {
    EXCEEDED: 'Rate limit exceeded. Please wait a moment before trying again.',
    DAILY_LIMIT: 'Daily API limit reached. Please try again tomorrow.'
  },
  [ErrorType.DATABASE]: {
    CONNECTION_FAILED: 'Database connection failed. Please restart the application.',
    SAVE_FAILED: 'Failed to save data. Please try again.',
    LOAD_FAILED: 'Failed to load data. Please refresh and try again.'
  },
  [ErrorType.UNKNOWN]: {
    GENERIC: 'An unexpected error occurred. Please try again.'
  },
  // LLM-specific error messages
  LLM: {
    CONTEXT_TOO_LONG: 'This conversation has become too long. Please start a new conversation.',
    SERVICE_OVERLOADED: 'Claude is experiencing high demand. Please try again in a few moments.',
    ANTHROPIC_RATE_LIMIT: "You're sending messages too quickly. Please wait a moment.",
    ANTHROPIC_INVALID_KEY: 'Your API key is invalid. Please check your settings.'
  }
} as const

// Error classification helpers
export function classifyError(error: unknown): { type: ErrorType; message: string } {
  if (typeof error === 'string') {
    // Check for specific error patterns in string messages
    const lowerError = error.toLowerCase()
    
    if (lowerError.includes('api key') || lowerError.includes('unauthorized')) {
      return { type: ErrorType.API_KEY, message: error }
    }
    
    if (lowerError.includes('rate limit') || lowerError.includes('quota')) {
      return { type: ErrorType.RATE_LIMIT, message: error }
    }
    
    if (lowerError.includes('network') || lowerError.includes('connection') || lowerError.includes('failed to fetch')) {
      return { type: ErrorType.NETWORK, message: 'A network error occurred. Please check your connection.' }
    }
    
    if (lowerError.includes('database') || lowerError.includes('sqlite')) {
      return { type: ErrorType.DATABASE, message: error }
    }
    
    if (lowerError.includes('authentication') || lowerError.includes('login') || lowerError.includes('not authenticated')) {
      return { type: ErrorType.AUTHENTICATION, message: 'An authentication error occurred. Please log in again.' }
    }
    
    if (lowerError.includes('invalid') || lowerError.includes('input')) {
      return { type: ErrorType.VALIDATION, message: error }
    }
    
    return { type: ErrorType.UNKNOWN, message: 'An unexpected error occurred. Please try again.' }
  }
  
  if (error instanceof Error) {
    return classifyError(error.message)
  }
  
  return { 
    type: ErrorType.UNKNOWN, 
    message: 'An unexpected error occurred. Please try again.'
  }
}

// Error severity mapping
export function getErrorSeverity(type: ErrorType): ErrorSeverity {
  switch (type) {
    case ErrorType.DATABASE:
      return ErrorSeverity.MEDIUM
    case ErrorType.API_KEY:
    case ErrorType.AUTHENTICATION:
      return ErrorSeverity.HIGH
    case ErrorType.NETWORK:
    case ErrorType.RATE_LIMIT:
      return ErrorSeverity.MEDIUM
    case ErrorType.VALIDATION:
      return ErrorSeverity.LOW
    default:
      return ErrorSeverity.MEDIUM
  }
}

// Error display location mapping
export function getErrorDisplayLocation(type: ErrorType): 'toast' | 'banner' | 'inline' {
  switch (type) {
    case ErrorType.DATABASE:
    case ErrorType.NETWORK:
    case ErrorType.RATE_LIMIT:
      return 'toast' // App-level errors at top
    case ErrorType.API_KEY:
    case ErrorType.AUTHENTICATION:
      return 'banner' // Chat-level errors above input
    case ErrorType.VALIDATION:
      return 'inline' // Form-level errors inline
    default:
      return 'toast'
  }
}

// Generate unique error ID
export function generateErrorId(): string {
  return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

// Create standardized error object
export function createError(
  type: ErrorType,
  message: string,
  options: Partial<AppError> = {}
): AppError {
  return {
    id: generateErrorId(),
    type,
    severity: getErrorSeverity(type),
    message,
    timestamp: new Date(),
    dismissible: true,
    retryable: false,
    ...options
  }
}