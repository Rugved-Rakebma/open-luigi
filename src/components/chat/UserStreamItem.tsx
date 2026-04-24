/**
 * UserStreamItem Component
 * 
 * Displays user messages in the message stream with consistent styling
 * matching the existing chat interface design patterns.
 */

import React, { useState, useEffect } from 'react'
import { User, Paperclip, File, Eye, EyeOff } from 'lucide-react'
import { StreamItemStatusIndicator } from './StreamItem'
import type { UserStreamItem as UserStreamItemType } from '@/lib/message-stream-types'
import { invoke } from '@tauri-apps/api/core'
import { cn } from '@/lib/utils'

interface UserStreamItemProps {
  item: UserStreamItemType
  onClick?: () => void
  onRetry?: () => void
  className?: string
}

interface ResourceInfo {
  id: string
  name: string
  uri: string
  resource_type: string
}

export const UserStreamItem = React.memo(({
  item,
  onClick,
  onRetry,
  className = ''
}: UserStreamItemProps) => {
  const [attachedResources, setAttachedResources] = useState<ResourceInfo[]>([])
  const [activeResources, setActiveResources] = useState<Set<string>>(new Set())

  // Load resource info for attached files
  useEffect(() => {
    const loadResources = async () => {
      if (!item.fileResourceIds || item.fileResourceIds.length === 0) return
      
      const resources: ResourceInfo[] = []
      
      for (const resourceId of item.fileResourceIds) {
        try {
          const resource = await invoke<ResourceInfo>('get_resource', {
            resourceId
          })
          if (resource) {
            resources.push(resource)
            // By default, all resources are active in context
            setActiveResources(prev => new Set([...prev, resourceId]))
          }
        } catch (error) {
        }
      }
      
      setAttachedResources(resources)
    }
    
    loadResources()
  }, [item.fileResourceIds])

  const handleClick = () => {
    onClick?.()
  }

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation()
    onRetry?.()
  }

  const toggleResourceActive = (resourceId: string) => {
    setActiveResources(prev => {
      const next = new Set(prev)
      if (next.has(resourceId)) {
        next.delete(resourceId)
      } else {
        next.add(resourceId)
      }
      return next
    })
  }

  return (
    <div 
      className={`group flex items-start space-x-3 mt-12 mb-6 ${className}`}
      onClick={handleClick}
    >
      {/* Spacer on left */}
      <div className="flex-shrink-0 w-8" />

      {/* Message Content - max-width to prevent expansion */}
      <div className="flex-1 min-w-0 flex justify-end max-w-4xl overflow-hidden">
        <div className="inline-block bg-primary/10 rounded-lg px-4 py-2 max-w-xl">
          {/* Message Header - Only status and retry, no labels or timestamps */}
          {(item.status !== 'completed') && (
            <div className="flex items-center justify-end mb-2">
              <div className="flex items-center space-x-2">
                <StreamItemStatusIndicator status={item.status} />
                
                {/* Retry button for failed messages */}
                {item.status === 'error' && onRetry && (
                  <button
                    onClick={handleRetry}
                    className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Retry
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Message Text */}
          <div className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">
            {item.content}
          </div>

          {/* Status-specific indicators */}
          {item.status === 'sending' && (
            <div className="flex items-center space-x-2 mt-3 text-xs text-muted-foreground">
              <div className="animate-pulse w-2 h-2 bg-muted-foreground rounded-full"></div>
              <span>Sending message...</span>
            </div>
          )}

          {/* File Attachments */}
          {attachedResources.length > 0 && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Paperclip className="w-3 h-3" />
                <span>Attached Files:</span>
              </div>
              <div className="space-y-1">
                {attachedResources.map((resource) => {
                  const isActive = activeResources.has(resource.id)
                  return (
                    <div
                      key={resource.id}
                      className={cn(
                        "flex items-center justify-between p-2 rounded-md border text-xs",
                        isActive 
                          ? "border-primary/50 bg-primary/5" 
                          : "border-border/50 bg-muted/30 opacity-60"
                      )}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <File className="w-3 h-3 shrink-0" />
                        <span className="truncate">{resource.name}</span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          toggleResourceActive(resource.id)
                        }}
                        className="p-1 hover:bg-muted rounded transition-colors"
                        title={isActive ? "Remove from context" : "Add to context"}
                      >
                        {isActive ? (
                          <Eye className="w-3 h-3 text-primary" />
                        ) : (
                          <EyeOff className="w-3 h-3 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>
              {attachedResources.some(r => !activeResources.has(r.id)) && (
                <p className="text-xs text-muted-foreground italic">
                  Files with <EyeOff className="w-3 h-3 inline" /> are excluded from conversation context
                </p>
              )}
            </div>
          )}
        </div>

        {/* Round metadata if available */}
        {item.roundNumber && (
          <div className="text-xs text-muted-foreground mt-1">
            Round {item.roundNumber}
          </div>
        )}
      </div>

      {/* User Avatar on right */}
      <div className="flex-shrink-0">
        <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
          <User className="w-4 h-4 text-primary" />
        </div>
      </div>
    </div>
  )
})

UserStreamItem.displayName = 'UserStreamItem'

// Specialized variants for different contexts
export const CompactUserStreamItem = React.memo((props: UserStreamItemProps) => {
  return (
    <div className="flex items-center space-x-2 p-2 bg-muted rounded">
      <User className="w-4 h-4 text-primary flex-shrink-0" />
      <span className="text-sm text-foreground truncate">
        {props.item.content}
      </span>
    </div>
  )
})

CompactUserStreamItem.displayName = 'CompactUserStreamItem'

export const DetailedUserStreamItem = React.memo((props: UserStreamItemProps) => {
  return (
    <div className="space-y-2">
      <UserStreamItem {...props} />
      
      {/* Additional metadata in detailed view */}
      <div className="ml-11 text-xs text-muted-foreground space-y-1">
        <div>Message ID: {props.item.id}</div>
        <div>Status: {props.item.status}</div>
        <div>Sent: {props.item.timestamp.toLocaleString()}</div>
      </div>
    </div>
  )
})

DetailedUserStreamItem.displayName = 'DetailedUserStreamItem'

// Export default
export default UserStreamItem