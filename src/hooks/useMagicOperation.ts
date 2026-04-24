import { useState } from 'react'
import { 
  executeMagicOperation,
  executeMagicOperationAdvanced,
  MagicOperationType 
} from '@/lib/magic-operations'

export interface UseMagicOperationOptions {
  onSuccess?: (result: string) => void
  onError?: (error: Error) => void
  // Advanced options for using better models
  useAdvancedModel?: boolean
  model?: 'claude-opus-4' | 'claude-sonnet-4' | 'claude-3-7-sonnet'
  temperature?: number
  maxTokens?: number
}

export function useMagicOperation(
  operationType: MagicOperationType,
  deskId: string,
  options?: UseMagicOperationOptions
) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const execute = async (context: Record<string, any>): Promise<string | null> => {
    setIsLoading(true)
    setError(null)
    
    try {
      let result: string
      
      // Use advanced operation if specified or for dashboard generation
      if (options?.useAdvancedModel || operationType === 'PreviewAsDash') {
        console.log(`[MagicOp] Using advanced model for ${operationType}`)
        result = await executeMagicOperationAdvanced(
          operationType, 
          context, 
          deskId,
          {
            model: options?.model || (operationType === 'PreviewAsDash' ? 'claude-opus-4' : 'claude-sonnet-4'),
            temperature: options?.temperature,
            maxTokens: options?.maxTokens || (operationType === 'PreviewAsDash' ? 6000 : undefined)
          }
        )
      } else {
        result = await executeMagicOperation(operationType, context, deskId)
      }
      
      if (options?.onSuccess) {
        options.onSuccess(result)
      }
      
      return result
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred'
      setError(errorMessage)
      
      if (options?.onError && err instanceof Error) {
        options.onError(err)
      }
      
      return null
    } finally {
      setIsLoading(false)
    }
  }

  return {
    execute,
    isLoading,
    error,
    clearError: () => setError(null)
  }
}