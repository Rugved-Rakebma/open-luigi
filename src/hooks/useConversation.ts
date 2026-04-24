import { useState, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { createConversationForDesk } from '@/lib/api'
import { classifyError } from '@/lib/errors'

interface Conversation {
  id: number
  title: string
  deskId: string
  createdAt: string
  messageCount: number
}


interface UseConversationReturn {
  conversation: Conversation | null
  createConversation: (deskId: string) => Promise<number>
  loadConversation: (id: number) => Promise<void>
  updateTitle: (id: number, title: string) => Promise<void>
  isCreating: boolean
  isLoading: boolean
}

export function useConversation(): UseConversationReturn {
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const createConversation = useCallback(async (deskId: string): Promise<number> => {
    setIsCreating(true)
    try {
      const newConv = await createConversationForDesk(deskId)
      
      // Load the full conversation details
      await loadConversation(newConv.id)
      
      return newConv.id
    } catch (error) {
      console.error('Failed to create conversation:', error)
      const { type, message } = classifyError(error)
      const enhancedError = new Error(message) as Error & { type: typeof type }
      enhancedError.type = type
      throw enhancedError
    } finally {
      setIsCreating(false)
    }
  }, [])

  const loadConversation = useCallback(async (id: number) => {
    setIsLoading(true)
    try {
      const conv = await invoke<Conversation>('get_conversation', { id })
      setConversation(conv)
    } catch (error) {
      console.error('Failed to load conversation:', error)
      setConversation(null)
      const { type, message } = classifyError(error)
      const enhancedError = new Error(message) as Error & { type: typeof type }
      enhancedError.type = type
      throw enhancedError
    } finally {
      setIsLoading(false)
    }
  }, [])

  const updateTitle = useCallback(async (id: number, title: string) => {
    try {
      await invoke('update_conversation_title', { id, title })
      
      // Update local state
      setConversation(prev => 
        prev ? { ...prev, title } : null
      )
    } catch (error) {
      console.error('Failed to update conversation title:', error)
      const { type, message } = classifyError(error)
      const enhancedError = new Error(message) as Error & { type: typeof type }
      enhancedError.type = type
      throw enhancedError
    }
  }, [])

  return {
    conversation,
    createConversation,
    loadConversation,
    updateTitle,
    isCreating,
    isLoading
  }
}