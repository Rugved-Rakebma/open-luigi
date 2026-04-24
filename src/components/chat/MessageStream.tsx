/**
 * MessageStream Component
 * 
 * Unified message stream display component that replaces MessageList.
 * Renders all stream items (user, assistant, tool executions, system messages)
 * in a single, chronological stream with optimized performance.
 */

import React, { useMemo } from 'react'
import { StreamItem } from './StreamItem'
import { streamUtils } from '@/lib/message-stream-utils'
import type { 
  MessageStream as MessageStreamType, 
  StreamItem as StreamItemType,
  StreamConfig
} from '@/lib/message-stream-types'

interface MessageStreamProps {
  stream: MessageStreamType
  config?: StreamConfig
  className?: string
  onItemClick?: (item: StreamItemType) => void
  onItemRetry?: (itemId: string) => void
}

export const MessageStream = React.memo(({
  stream,
  config = {},
  className = '',
  onItemClick,
  onItemRetry
}: MessageStreamProps) => {

  // Optimize stream items for rendering
  const optimizedStream = useMemo(() => {
    return streamUtils.performance.optimizeStream(stream, config)
  }, [stream, config])

  // Filter out empty assistant messages (no content, only tool calls)
  const itemsToRender = useMemo(() => {
    return optimizedStream.items.filter(item => {
      // Hide assistant messages that have no content and no thoughts
      if (item.type === 'assistant' && 
          (!item.content || item.content.trim() === '') && 
          (!item.thoughts || item.thoughts.trim() === '')) {
        return false
      }
      return true
    })
  }, [optimizedStream.items])

  // Handle item actions
  const handleItemClick = (item: StreamItemType) => {
    onItemClick?.(item)
  }

  const handleItemRetry = (itemId: string) => {
    onItemRetry?.(itemId)
  }

  // Render empty state - just return empty div since PromptSuggestions handles this
  if (stream.items.length === 0) {
    return <div className={className} />
  }

  // Render loading state
  if (stream.isLoading && stream.items.length === 0) {
    return (
      <div className={`flex items-center justify-center min-h-[400px] ${className}`}>
        <div className="text-center text-muted-foreground">
          <div className="animate-spin text-2xl mb-4">🔄</div>
          <p>Loading conversation...</p>
        </div>
      </div>
    )
  }

  // Render error state
  if (stream.error) {
    return (
      <div className={`flex items-center justify-center min-h-[400px] ${className}`}>
        <div className="text-center text-red-500 dark:text-red-400">
          <div className="text-4xl mb-4">❌</div>
          <p className="text-lg font-medium mb-2">Error loading conversation</p>
          <p className="text-sm">{stream.error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`space-y-4 p-4 overflow-x-hidden ${className}`}>
      {itemsToRender.map((item, index) => (
        <div key={item.id} data-message-id={item.id} data-message-index={index}>
          <StreamItem
            item={item}
            onClick={() => handleItemClick(item)}
            onRetry={() => handleItemRetry(item.id)}
          />
        </div>
      ))}
    </div>
  )
})

MessageStream.displayName = 'MessageStream'

// Performance monitoring component (development only)
export const MessageStreamStats = React.memo(({ stream }: { stream: MessageStreamType }) => {
  if (typeof process !== 'undefined' && process.env.NODE_ENV !== 'development') return null

  const stats = streamUtils.analysis.analyzeStream(stream)

  return (
    <div className="fixed bottom-20 right-4 bg-card/90 text-foreground text-xs p-2 rounded border border-border">
      <div>Total: {stats.totalItems}</div>
      <div>Users: {stats.userMessages}</div>
      <div>Assistant: {stats.assistantMessages}</div>
      <div>Tools: {stats.toolExecutions}</div>
      <div>Loading: {stats.loadingItems}</div>
      <div>Errors: {stats.errorItems}</div>
    </div>
  )
})

MessageStreamStats.displayName = 'MessageStreamStats'

// Specialized stream components for specific use cases
export const UserMessageStream = React.memo(({ stream, ...props }: MessageStreamProps) => {
  const userOnlyStream = useMemo(() => ({
    ...stream,
    items: stream.items.filter(streamUtils.typeGuards.isUserStreamItem)
  }), [stream])

  return <MessageStream stream={userOnlyStream} {...props} />
})

export const ToolExecutionStream = React.memo(({ stream, ...props }: MessageStreamProps) => {
  const toolOnlyStream = useMemo(() => ({
    ...stream,
    items: stream.items.filter(streamUtils.typeGuards.isToolExecutionStreamItem)
  }), [stream])

  return <MessageStream stream={toolOnlyStream} {...props} />
})

// Export default
export default MessageStream