import { useState, useEffect, useCallback } from 'react'
import { getPromptsForDesk } from '@/lib/api'
import type { Prompt } from '@/lib/desk-types'
import { useError } from '@/contexts/ErrorContext'
import { classifyError } from '@/lib/errors'

interface UsePromptsReturn {
  prompts: Prompt[]
  isLoading: boolean
  error: string | null
  searchPrompts: (query: string) => Prompt[]
  refreshPrompts: () => Promise<void>
}

export function usePrompts(deskId: string): UsePromptsReturn {
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { showError } = useError()

  const loadPrompts = useCallback(async () => {
    if (!deskId) return

    try {
      setIsLoading(true)
      setError(null)
      const loadedPrompts = await getPromptsForDesk(deskId)
      setPrompts(loadedPrompts)
    } catch (err) {
      const { type, message } = classifyError(err)
      setError(message)
      showError(type, message)
    } finally {
      setIsLoading(false)
    }
  }, [deskId, showError])

  useEffect(() => {
    loadPrompts()
  }, [loadPrompts])

  const searchPrompts = useCallback((query: string): Prompt[] => {
    if (!query) return prompts

    const lowerQuery = query.toLowerCase()
    return prompts.filter(prompt => 
      prompt.title.toLowerCase().includes(lowerQuery) ||
      prompt.content.toLowerCase().includes(lowerQuery)
    )
  }, [prompts])

  const refreshPrompts = useCallback(async () => {
    await loadPrompts()
  }, [loadPrompts])

  return {
    prompts,
    isLoading,
    error,
    searchPrompts,
    refreshPrompts
  }
}