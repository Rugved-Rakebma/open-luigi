import { useEffect, useState, useRef, useMemo } from 'react'
import { MessageStream } from './MessageStream'
import { StreamChatInput } from './StreamChatInput'
import { PromptSuggestions } from './PromptSuggestions'
import { useMessageStream } from '@/hooks/useMessageStream'
import { useConversation } from '@/hooks/useConversation'
import { useAutoScroll } from '@/hooks/useAutoScroll'
import { ChatErrorBanner } from '@/components/ui/ChatErrorBanner'
import { EditableTitle } from '@/components/ui/EditableTitle'
import { useError } from '@/contexts/ErrorContext'
import { useDesk } from '@/contexts/DeskContext'
import { classifyError } from '@/lib/errors'
import { format } from 'date-fns'
import { listen } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { getHelpDeskResourceIds } from '@/lib/api'
import type { StreamItem } from '@/lib/message-stream-types'
import type { ConversationUpdatedEvent } from '@/lib/interaction-types'

export type { StreamItem }

interface ChatInterfaceProps {
  deskId: string
  conversationId: number  // Required - MainLayout ensures this is never null
}

export function ChatInterface({ deskId, conversationId }: ChatInterfaceProps) {
  const { showError } = useError()
  const { state } = useDesk()
  const [conversationResources, setConversationResources] = useState<any[]>([])
  const [helpDeskResources, setHelpDeskResources] = useState<any[]>([])
  const [inputValue, setInputValue] = useState('')
  const inputRef = useRef<{ setValue: (value: string) => void } | null>(null)

  // Extract workflowStarters and conversationStarters from the current desk's enrichedData
  const { workflowStarters, conversationStarters } = useMemo(() => {
    const currentDesk = state.desks.find(d => d.id === deskId)
    if (!currentDesk?.enrichedData) {
      return { workflowStarters: undefined, conversationStarters: undefined }
    }

    try {
      const config = JSON.parse(currentDesk.enrichedData)
      // Ensure both arrays are actually arrays before returning
      return {
        workflowStarters: Array.isArray(config.workflowStarters) ? config.workflowStarters as string[] : undefined,
        conversationStarters: Array.isArray(config.conversationStarters) ? config.conversationStarters as string[] : undefined
      }
    } catch (e) {
      console.warn('Failed to parse enrichedData for desk:', deskId, e)
      return { workflowStarters: undefined, conversationStarters: undefined }
    }
  }, [state.desks, deskId])

  // Use unified message stream for clean state management
  // conversationId is guaranteed to be valid by MainLayout
  const messageStream = useMessageStream(conversationId, deskId)
  const conversationHook = useConversation()
  
  const { stream, sendMessage, loadConversation: loadStreamMessages, cancelInteraction, error: streamError } = messageStream
  const { conversation, loadConversation, updateTitle } = conversationHook
  
  // Auto-scroll hook - scrolls when messages change
  const messageCount = stream.items.length
  const { scrollRef, scrollToEnd } = useAutoScroll([messageCount])

  // Merge Help Desk resources with conversation resources (with deduplication)
  const allResources = useMemo(() => {
    const seenIds = new Set<string>()
    const unique: any[] = []

    // Add Help Desk resources first
    for (const resource of helpDeskResources) {
      if (!seenIds.has(resource.id)) {
        unique.push(resource)
        seenIds.add(resource.id)
      }
    }

    // Add conversation resources (skipping duplicates)
    for (const resource of conversationResources) {
      if (!seenIds.has(resource.id)) {
        unique.push(resource)
        seenIds.add(resource.id)
      }
    }

    return unique
  }, [helpDeskResources, conversationResources])

  // Check if this is the Help Desk and fetch its resource IDs
  const isHelpDesk = useMemo(() => {
    const currentDesk = state.desks.find(d => d.id === deskId)
    return currentDesk?.name === 'Help Desk'
  }, [state.desks, deskId])

  useEffect(() => {
    if (isHelpDesk) {
      // Fetch Help Desk resources (full objects, not just IDs)
      getHelpDeskResourceIds()
        .then(async (ids) => {
          console.log('📚 Loading Help Desk resources:', ids.length, 'files')
          // Fetch all resources in parallel
          const resources = await Promise.all(
            ids.map(id => invoke<any>('get_resource', { resourceId: id }))
          )
          setHelpDeskResources(resources)
        })
        .catch((error) => {
          console.error('Failed to load Help Desk resources:', error)
          setHelpDeskResources([])
        })
    } else {
      // Clear Help Desk resources for other desks
      setHelpDeskResources([])
    }
  }, [isHelpDesk])

  useEffect(() => {
    if (conversationId) {
      loadStreamMessages(conversationId).then(() => {
        // Scroll to end after loading old conversation
        setTimeout(() => scrollToEnd('smooth'), 100)
      })
      loadConversation(conversationId)
      
      // Load associated resources
      invoke<any[]>('get_conversation_resources', { conversationId })
        .then((resources) => {
          setConversationResources(resources)
        })
        .catch(() => {
        })
    }
    // Stream automatically clears on conversation change
  }, [conversationId])  // Don't include functions in deps - they have stable references


  // Listen for conversation updates
  useEffect(() => {
    let unlisten: (() => void) | undefined

    const setupListener = async () => {
      unlisten = await listen<ConversationUpdatedEvent>('conversation-updated', (event) => {
        if (event.payload.conversationId === conversationId) {
          // Reload conversation to get updated metadata
          loadConversation(conversationId)
        }
      })
    }

    setupListener()

    return () => {
      if (unlisten) unlisten()
    }
  }, [conversationId, loadConversation])

  const handleSendMessage = async (content: string, fileResourceIds?: string[]) => {
    if (!content.trim() || stream.isLoading) return

    // conversationId is guaranteed to be valid at this point

    try {
      // 1. Use unified message stream with file resource IDs
      await (sendMessage as any)(content, fileResourceIds)
      
      // Force scroll to end when user sends a message
      scrollToEnd('smooth')

      // 2. Update conversation title if first message and title is still "New Chat"
      if (stream.items.length <= 2 && conversation?.title === 'New Chat') {
        const title = content.slice(0, 50) + (content.length > 50 ? '...' : '')
        await updateTitle(conversationId, title)
      }
    } catch (error) {
      const { type, message } = classifyError(error)
      showError(type, message)
    }
  }


  const handleSelectPrompt = (prompt: string) => {
    setInputValue(prompt)
    // If we have a ref to the input component, set its value directly
    if (inputRef.current) {
      inputRef.current.setValue(prompt)
    }
  }

  // Check if this is a new conversation (no messages)
  const isNewConversation = stream.items.length === 0

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="border-b">
        <div className="max-w-5xl mx-auto px-8 py-4">
          <div className="flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <EditableTitle
                value={conversation?.title || 'New Chat'}
                onChange={(newTitle) => updateTitle(conversationId, newTitle)}
                textSize="lg"
                className=""
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex flex-col justify-center min-w-0 flex-shrink-0 text-right">
                <span className="text-xs text-muted-foreground">
                  {conversation?.createdAt ? format(new Date(conversation.createdAt), 'MMM d, yyyy') : ''}
                </span>
                <span className="text-xs text-muted-foreground">
                  {conversation?.messageCount || 0} messages
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-8 py-4">
          <MessageStream
          stream={stream}
          config={{ autoScroll: true }}
          onItemRetry={(_itemId) => {
            // Handle retry logic if needed
          }}
          />
        </div>
      </div>

      {/* Input Area */}
      <div>
        <div className="max-w-5xl mx-auto px-8 py-4">
          <ChatErrorBanner />
        {streamError && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <p className="text-sm text-red-700 dark:text-red-300">
              Stream error: {streamError}
            </p>
          </div>
        )}
        <PromptSuggestions
          onSelectPrompt={handleSelectPrompt}
          isVisible={isNewConversation}
          workflowStarters={workflowStarters}
          conversationStarters={conversationStarters}
        />
        <StreamChatInput
          ref={inputRef}
          stream={stream}
          onSendMessage={handleSendMessage}
          onCancelInteraction={cancelInteraction}
          deskId={deskId}
          conversationId={conversationId}
          disabled={stream.isLoading}
          placeholder="Type your message..."
          initialResources={allResources}
          value={inputValue}
          onValueChange={setInputValue}
        />
        </div>
      </div>

    </div>
  )
}