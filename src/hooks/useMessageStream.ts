/**
 * useMessageStream Hook
 * 
 * Unified hook that replaces both useInteractionEvents and useMessageState.
 * Provides a single, clean interface for message stream management with
 * event-driven updates and backend integration.
 */

import { useState, useEffect, useCallback, useRef } from 'react'
import { listen, type UnlistenFn } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { MessageStreamManager } from '@/lib/message-stream-manager'
import { streamUtils } from '@/lib/message-stream-utils'
import type {
  MessageStream,
  StreamConfig,
  UseMessageStreamResult,
  UserStreamItem,
  StreamItem,
  SystemStreamItem
} from '@/lib/message-stream-types'
import type {
  LLMContentEvent,
  LLMThoughtsEvent,
  ToolExecutionStartedEvent,
  ToolExecutionCompletedEvent,
  InteractionCompleteEvent,
  InteractionErrorEvent,
  InteractionCancelledEvent
} from '@/lib/interaction-types'

/**
 * Main hook for unified message stream management
 * 
 * @param conversationId - The conversation to manage
 * @param deskId - The desk context for the conversation
 * @param config - Optional stream configuration
 * @returns Complete stream management interface
 */
export function useMessageStream(
  conversationId: number,
  deskId: string
): UseMessageStreamResult {
  // Core state
  const [stream, setStream] = useState<MessageStream>({
    items: [],
    conversationId,
    deskId,
    isLoading: false
  })
  const [error, setError] = useState<string | null>(null)
  
  // Manager instance - stable across renders
  const managerRef = useRef<MessageStreamManager | null>(null)
  const unlistenersRef = useRef<UnlistenFn[]>([])
  const idGeneratorRef = useRef(streamUtils.idGenerator())

  // Initialize manager
  useEffect(() => {
    // Default config with sensible values
    const streamConfig: StreamConfig = {
      conversationId,
      deskId,
      autoScroll: true,
      maxItems: 1000
    }

    managerRef.current = new MessageStreamManager(streamConfig)
    
    // Subscribe to manager updates
    const unsubscribe = managerRef.current.addListener((updatedStream) => {
      setStream(updatedStream)
    })

    return () => {
      unsubscribe()
      managerRef.current = null
    }
  }, [conversationId, deskId])  // config removed - using defaults

  // Event listeners setup
  useEffect(() => {
    if (!managerRef.current) return

    const setupEventListeners = async () => {
      // Clean up existing listeners
      unlistenersRef.current.forEach(unlisten => unlisten())
      unlistenersRef.current = []

      try {
        // LLM content events
        const unlistenContent = await listen<LLMContentEvent>('llm-content-received', (event) => {
          if (event.payload.conversationId === conversationId) {
            managerRef.current?.handleLLMContentEvent(event.payload)
          }
        })
        unlistenersRef.current.push(unlistenContent)

        // LLM thoughts events
        const unlistenThoughts = await listen<LLMThoughtsEvent>('llm-thoughts-received', (event) => {
          if (event.payload.conversationId === conversationId) {
            managerRef.current?.handleLLMThoughtsEvent(event.payload)
          }
        })
        unlistenersRef.current.push(unlistenThoughts)

        // Tool execution events
        const unlistenToolStart = await listen<ToolExecutionStartedEvent>('tool-execution-started', (event) => {
          if (event.payload.conversationId === conversationId) {
            managerRef.current?.handleToolExecutionStartedEvent(event.payload)
          }
        })
        unlistenersRef.current.push(unlistenToolStart)

        const unlistenToolComplete = await listen<ToolExecutionCompletedEvent>('tool-execution-completed', (event) => {
          if (event.payload.conversationId === conversationId) {
            managerRef.current?.handleToolExecutionCompletedEvent(event.payload)
          }
        })
        unlistenersRef.current.push(unlistenToolComplete)

        // Interaction lifecycle events
        const unlistenComplete = await listen<InteractionCompleteEvent>('interaction-complete', (event) => {
          if (event.payload.conversationId === conversationId) {
            managerRef.current?.handleInteractionCompleteEvent(event.payload)
          }
        })
        unlistenersRef.current.push(unlistenComplete)

        const unlistenError = await listen<InteractionErrorEvent>('interaction-error', (event) => {
          if (event.payload.conversationId === conversationId) {
            managerRef.current?.handleInteractionErrorEvent(event.payload)
          }
        })
        unlistenersRef.current.push(unlistenError)
        
        const unlistenCancelled = await listen<InteractionCancelledEvent>('interaction-cancelled', (event) => {
          // Handle cancellation
          if (event.payload.conversationId === conversationId && managerRef.current) {
            // Mark any assistant messages as completed
            const stream = managerRef.current.getStream()
            stream.items.forEach(item => {
              if (item.type === 'assistant' && item.status === 'error') {
                managerRef.current?.updateItem(item.id, { status: 'completed' })
              }
            })
            
            // Add system message about cancellation
            const systemItem: SystemStreamItem = {
              id: idGeneratorRef.current.system(),
              type: 'system',
              content: 'User cancelled interaction',
              level: 'info',
              timestamp: new Date(),
              status: 'completed'
            }
            managerRef.current.addItem(systemItem)
            managerRef.current.setLoading(false)
          }
        })
        unlistenersRef.current.push(unlistenCancelled)

      } catch (error) {
        console.error('Failed to setup event listeners:', error)
        setError('Failed to initialize event listeners')
      }
    }

    setupEventListeners()

    return () => {
      unlistenersRef.current.forEach(unlisten => unlisten())
      unlistenersRef.current = []
    }
  }, [conversationId, deskId])

  // Send message function
  const sendMessage = useCallback(async (content: string, fileResourceIds?: string[]): Promise<void> => {
    if (!managerRef.current || !content.trim()) return
    
    let userMessage: UserStreamItem | null = null
    try {
      setError(null)
      managerRef.current.setLoading(true)

      // Build conversation history BEFORE adding the new message
      // This prevents the new message from being included twice
      const conversationHistory = buildConversationHistory()

      // Create user message with file resource IDs
      userMessage = managerRef.current.createUserMessage(
        content,
        idGeneratorRef.current.user(),
        fileResourceIds
      )
      
      // Add to stream immediately
      managerRef.current.addItem(userMessage)
      
      // Mark as sent
      managerRef.current.updateItem(userMessage.id, { status: 'completed' })
      
      // Log file attachments
      if (fileResourceIds && fileResourceIds.length > 0) {
        console.log(`📎 Sending ${fileResourceIds.length} files with message:`, fileResourceIds)
      }

      // Execute LLM interaction via backend - match backend parameter signature
      await invoke('execute_llm_interaction', {
        content: content,
        fileResourceIds: fileResourceIds || [],
        conversationId: conversationId,
        conversationHistory: conversationHistory,
        deskId: deskId
      })

    } catch (error) {
      console.error('Failed to send message:', error)
      // Mark the user message as failed instead of showing full-screen error
      if (userMessage) {
        managerRef.current?.updateItem(userMessage.id, { status: 'error' })
      }
      managerRef.current?.setLoading(false)
    }
  }, [conversationId, deskId])

  // Load conversation from database
  const loadConversation = useCallback(async (conversationId: number): Promise<void> => {
    if (!managerRef.current) return
    
    try {
      setError(null)
      managerRef.current.setLoading(true)

      // Load chat message items from database
      const chatMessageItems = await invoke<any[]>('load_chat_message_items', { 
        conversationId 
      })
      
      // Convert and load into stream
      managerRef.current.loadConversation(chatMessageItems)
      
      // Update config
      managerRef.current.updateConfig({ conversationId })

    } catch (error) {
      console.error('Failed to load conversation:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to load conversation'
      setError(errorMessage)
    } finally {
      managerRef.current?.setLoading(false)
    }
  }, [])

  // Clear stream
  const clearStream = useCallback((): void => {
    managerRef.current?.clearStream()
    setError(null)
  }, [])

  // Retry failed item
  const retryFailedItem = useCallback(async (itemId: string): Promise<void> => {
    if (!managerRef.current) return

    const item = managerRef.current.getItemById(itemId)
    if (!item || item.status !== 'error') return

    try {
      setError(null)
      
      // Update item status to loading
      managerRef.current.updateItem(itemId, { status: 'loading' })

      if (streamUtils.typeGuards.isUserStreamItem(item)) {
        // Retry user message (without files for now)
        await sendMessage(item.content, [])
      } else if (streamUtils.typeGuards.isToolExecutionStreamItem(item)) {
        // For tool executions, we'd need to retry the entire interaction
        // This would require more complex state management
        console.warn('Tool execution retry not implemented yet')
        managerRef.current.updateItem(itemId, { status: 'error' })
      }

    } catch (error) {
      console.error('Failed to retry item:', error)
      managerRef.current?.updateItem(itemId, { status: 'error' })
    }
  }, [sendMessage])

  // Helper to build conversation history for backend
  const buildConversationHistory = useCallback(() => {
    if (!managerRef.current) return []

    const stream = managerRef.current.getStream()
    const history: { role: 'user' | 'assistant'; content: string }[] = []

    // Convert stream items to conversation history
    stream.items.forEach(item => {
      if (streamUtils.typeGuards.isUserStreamItem(item)) {
        // Add timestamp to user messages in history
        const timestamp = item.timestamp ? new Date(item.timestamp).toISOString().replace('T', ' ').substring(0, 19) : new Date().toISOString().replace('T', ' ').substring(0, 19)
        const timestampedContent = `[${timestamp}] - ${item.content}`
        history.push({ role: 'user', content: timestampedContent })
      } else if (streamUtils.typeGuards.isAssistantStreamItem(item)) {
        history.push({ role: 'assistant', content: item.content })
      }
    })

    return history
  }, [])

  // Stream analysis helpers
  const getStreamStats = useCallback(() => {
    if (!managerRef.current) return null
    return managerRef.current.getStreamStats()
  }, [])


  // Stream filtering helpers
  const getItemsByType = useCallback(<T extends StreamItem>(type: T['type']): T[] => {
    if (!managerRef.current) return []
    return managerRef.current.getItemsByType(type)
  }, [])
  
  // Cancel the current interaction
  const cancelInteraction = useCallback(async () => {
    try {
      await invoke('cancel_llm_interaction', { conversationId })
    } catch (error) {
      console.error('Failed to cancel interaction:', error)
      // Ignore error - the interaction might have already completed
    }
  }, [conversationId])



  // Return the complete interface
  return {
    stream,
    sendMessage,
    loadConversation,
    clearStream,
    retryFailedItem,
    cancelInteraction,
    error,
    isLoading: stream.isLoading,
    
    // Additional utility functions
    getStreamStats,
    getItemsByType
  }
}

// Convenience hooks for specific use cases
export function useUserMessages(conversationId: number, deskId: string) {
  const { stream, getItemsByType } = useMessageStream(conversationId, deskId)
  return {
    userMessages: getItemsByType('user'),
    stream
  }
}

export function useAssistantMessages(conversationId: number, deskId: string) {
  const { stream, getItemsByType } = useMessageStream(conversationId, deskId)
  return {
    assistantMessages: getItemsByType('assistant'),
    stream
  }
}

export function useToolExecutions(conversationId: number, deskId: string) {
  const { stream, getItemsByType } = useMessageStream(conversationId, deskId)
  return {
    toolExecutions: getItemsByType('tool_execution'),
    stream
  }
}


