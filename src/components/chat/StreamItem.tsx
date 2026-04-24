/**
 * StreamItem Component
 * 
 * Unified component for rendering all stream item types (user, assistant, tool execution, system).
 * Provides a consistent interface while delegating to specialized components for each type.
 */

import React from 'react'
import { streamUtils } from '@/lib/message-stream-utils'
import type { StreamItem as StreamItemType } from '@/lib/message-stream-types'

// Import specialized components
import { UserStreamItem } from './UserStreamItem'
import { AssistantStreamItem } from './AssistantStreamItem'
import { ToolExecutionStreamItem } from './ToolExecutionStreamItem'
import { SystemStreamItem } from './SystemStreamItem'

interface StreamItemProps {
  item: StreamItemType
  onClick?: () => void
  onRetry?: () => void
  className?: string
}

export const StreamItem = React.memo(({
  item,
  onClick,
  onRetry,
  className = ''
}: StreamItemProps) => {
  // Add status classes for consistent styling
  const statusClasses = {
    sending: 'opacity-75 animate-pulse',
    loading: 'opacity-75',
    streaming: 'opacity-90',
    completed: 'opacity-100',
    error: 'opacity-90 border-red-200 dark:border-red-800'
  }

  const baseClasses = `
    transition-all duration-200 
    ${statusClasses[item.status]}
    ${className}
  `

  // Render appropriate component based on item type
  const renderStreamItem = () => {
    switch (item.type) {
      case 'user':
        return (
          <UserStreamItem
            item={item}
            onClick={onClick}
            onRetry={onRetry}
          />
        )
      
      case 'assistant':
        return (
          <AssistantStreamItem
            item={item}
            onClick={onClick}
          />
        )
      
      case 'tool_execution':
        return (
          <ToolExecutionStreamItem
            item={item}
            onClick={onClick}
            onRetry={onRetry}
          />
        )
      
      case 'system':
        return (
          <SystemStreamItem
            item={item}
            onClick={onClick}
            onRetry={onRetry}
          />
        )
      
      default:
        return (
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              Unknown item type: {(item as any).type}
            </p>
          </div>
        )
    }
  }

  return (
    <div 
      className={baseClasses}
      data-stream-item-id={item.id}
      data-stream-item-type={item.type}
      data-stream-item-status={item.status}
    >
      {renderStreamItem()}
      
      {/* Debug info in development */}
      {typeof process !== 'undefined' && process.env.NODE_ENV === 'development' && (
        <div className="text-xs text-muted-foreground mt-1 font-mono">
          {item.type} • {item.status} • {item.id}
        </div>
      )}
    </div>
  )
})

StreamItem.displayName = 'StreamItem'

// Specialized wrapper components for type-specific rendering
export const UserStreamItemWrapper = React.memo(({ item, ...props }: StreamItemProps) => {
  if (!streamUtils.typeGuards.isUserStreamItem(item)) return null
  return <StreamItem item={item} {...props} />
})

export const AssistantStreamItemWrapper = React.memo(({ item, ...props }: StreamItemProps) => {
  if (!streamUtils.typeGuards.isAssistantStreamItem(item)) return null
  return <StreamItem item={item} {...props} />
})

export const ToolExecutionStreamItemWrapper = React.memo(({ item, ...props }: StreamItemProps) => {
  if (!streamUtils.typeGuards.isToolExecutionStreamItem(item)) return null
  return <StreamItem item={item} {...props} />
})

export const SystemStreamItemWrapper = React.memo(({ item, ...props }: StreamItemProps) => {
  if (!streamUtils.typeGuards.isSystemStreamItem(item)) return null
  return <StreamItem item={item} {...props} />
})

// Utility component for rendering status indicators
export const StreamItemStatusIndicator = React.memo(({ 
  status, 
  className = '' 
}: { 
  status: StreamItemType['status']
  className?: string 
}) => {
  const statusConfig = {
    sending: { label: 'Sending', dotColor: 'bg-blue-500 animate-pulse' },
    loading: { label: 'Loading', dotColor: 'bg-blue-500 animate-pulse' },
    streaming: { label: 'Streaming', dotColor: 'bg-blue-500 animate-pulse' },
    completed: { label: 'Completed', dotColor: 'bg-green-500' },
    error: { label: 'Error', dotColor: 'bg-red-500' }
  }

  const config = statusConfig[status]
  
  return (
    <div className={`inline-flex items-center ${className}`} title={config.label}>
      <div className={`w-2 h-2 rounded-full ${config.dotColor}`}></div>
    </div>
  )
})

StreamItemStatusIndicator.displayName = 'StreamItemStatusIndicator'

// Utility component for timestamp display
export const StreamItemTimestamp = React.memo(({ 
  timestamp, 
  className = '' 
}: { 
  timestamp: Date
  className?: string 
}) => {
  const formatTime = (date: Date) => {
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    if (diff < 60000) { // Less than 1 minute
      return 'Just now'
    } else if (diff < 3600000) { // Less than 1 hour
      return `${Math.floor(diff / 60000)}m ago`
    } else if (diff < 86400000) { // Less than 1 day
      return `${Math.floor(diff / 3600000)}h ago`
    } else {
      return date.toLocaleDateString()
    }
  }

  return (
    <time 
      className={`text-xs text-muted-foreground ${className}`}
      dateTime={timestamp.toISOString()}
      title={timestamp.toLocaleString()}
    >
      {formatTime(timestamp)}
    </time>
  )
})

StreamItemTimestamp.displayName = 'StreamItemTimestamp'


// Export the main component
export default StreamItem