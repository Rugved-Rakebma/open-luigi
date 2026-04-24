/**
 * AssistantStreamItem Component
 * 
 * Displays assistant messages in the message stream with markdown rendering
 * and support for thoughts/reasoning display.
 */

import React, { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { CodeBlock } from '../common/CodeBlock'
import { Bot, Eye, EyeOff, Copy } from 'lucide-react'
import { StreamItemTimestamp, StreamItemStatusIndicator } from './StreamItem'
import type { AssistantStreamItem as AssistantStreamItemType } from '@/lib/message-stream-types'

interface AssistantStreamItemProps {
  item: AssistantStreamItemType
  onClick?: () => void
  className?: string
}

export const AssistantStreamItem = React.memo(({
  item,
  onClick,
  className = ''
}: AssistantStreamItemProps) => {
  const [showThoughts, setShowThoughts] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleClick = () => {
    onClick?.()
  }

  const toggleThoughts = (e: React.MouseEvent) => {
    e.stopPropagation()
    setShowThoughts(!showThoughts)
  }

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(item.content)
      setCopied(true)
      // Don't auto-reset - will reset on next hover
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  // Reset copied state when hover leaves
  const handleMouseLeave = () => {
    setCopied(false)
  }

  // Custom markdown components for consistent styling
  const markdownComponents = {
    code: ({ node, inline, className, children, ...props }: any) => {
      const match = /language-(\w+)/.exec(className || '')
      return !inline && match ? (
        <div className="overflow-x-auto max-w-full my-2">
          <CodeBlock language={match[1]} className="text-xs">
            {String(children).replace(/\n$/, '')}
          </CodeBlock>
        </div>
      ) : (
        <code className="bg-muted px-1 py-0.5 rounded text-xs font-mono" {...props}>
          {children}
        </code>
      )
    },
    h1: ({ children }: any) => (
      <h1 className="text-base font-semibold text-foreground mb-3 mt-4 first:mt-0">
        {children}
      </h1>
    ),
    h2: ({ children }: any) => (
      <h2 className="text-sm font-semibold text-foreground mb-2 mt-4 first:mt-0">
        {children}
      </h2>
    ),
    h3: ({ children }: any) => (
      <h3 className="text-sm font-medium text-foreground mb-2 mt-3 first:mt-0">
        {children}
      </h3>
    ),
    p: ({ children }: any) => (
      <p className="text-sm text-foreground mb-3 last:mb-0 leading-relaxed [&_strong]:font-semibold [&_b]:font-semibold">
        {children}
      </p>
    ),
    ul: ({ children }: any) => (
      <ul className="list-disc list-inside text-sm text-foreground mb-3 space-y-1">
        {children}
      </ul>
    ),
    ol: ({ children }: any) => (
      <ol className="list-decimal list-inside text-sm text-foreground mb-3 space-y-1">
        {children}
      </ol>
    ),
    li: ({ children }: any) => (
      <li className="text-sm text-foreground [&_strong]:font-semibold [&_b]:font-semibold">{children}</li>
    ),
    blockquote: ({ children }: any) => (
      <blockquote className="border-l-4 border-muted pl-4 italic text-sm text-muted-foreground mb-3">
        {children}
      </blockquote>
    ),
    table: ({ children }: any) => (
      <div className="overflow-x-auto mb-4">
        <table className="min-w-full divide-y divide-border">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }: any) => (
      <thead className="bg-muted">{children}</thead>
    ),
    tbody: ({ children }: any) => (
      <tbody className="bg-card divide-y divide-border">
        {children}
      </tbody>
    ),
    th: ({ children }: any) => (
      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
        {children}
      </th>
    ),
    td: ({ children }: any) => (
      <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
        {children}
      </td>
    )
  }

  return (
    <div 
      className={`group flex items-start space-x-3 ${className}`}
      onClick={handleClick}
      onMouseLeave={handleMouseLeave}
    >
      {/* Assistant Avatar */}
      <div className="flex-shrink-0">
        <div className="w-8 h-8 bg-info-background rounded-full flex items-center justify-center">
          <Bot className="w-4 h-4 text-info" />
        </div>
      </div>

      {/* Message Content - max-width and overflow-hidden to prevent expansion */}
      <div className="flex-1 min-w-0 px-2 relative max-w-4xl overflow-hidden">
        {/* Copy button - positioned absolutely */}
        {item.content && (
          <button
            onClick={handleCopy}
            className="absolute bottom-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 text-muted-foreground hover:text-foreground p-1.5 text-xs bg-muted/10 rounded"
            title={copied ? 'Copied!' : 'Copy message'}
          >
            {copied ? (
              <span>copied!</span>
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        )}
        
        <div className="">
          {/* Message Header - Only render if we have actions to show */}
          {(item.status !== 'completed' || item.thoughts) && (
            <div className="flex items-center justify-end mb-3">
              <div className="flex items-center space-x-2">
                {/* Status indicator - only show when not completed */}
                {item.status !== 'completed' && (
                  <StreamItemStatusIndicator status={item.status} />
                )}
                
                {/* Thoughts toggle */}
                {item.thoughts && (
                  <button
                    onClick={toggleThoughts}
                    className="text-xs text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-1"
                  >
                    {showThoughts ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{showThoughts ? 'Hide' : 'Show'} thoughts</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Thoughts Section */}
          {item.thoughts && showThoughts && (
            <div className="mb-4 p-3 bg-info-background rounded-lg border border-info">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-4 h-4 bg-info rounded-full flex items-center justify-center">
                  <span className="text-xs">💭</span>
                </div>
                <span className="text-sm font-medium text-info-foreground">
                  Reasoning
                </span>
              </div>
              <div className="text-sm text-info-foreground leading-relaxed">
                <ReactMarkdown components={markdownComponents}>
                  {item.thoughts}
                </ReactMarkdown>
              </div>
            </div>
          )}

          {/* Main Message Content */}
          <div className="max-w-none [&_pre]:overflow-x-auto [&_pre]:max-w-full">
            {item.content && (
              <ReactMarkdown components={markdownComponents}>
                {item.content}
              </ReactMarkdown>
            )}
          </div>

        </div>
      </div>

      {/* Spacer on right */}
      <div className="flex-shrink-0 w-8" />
    </div>
  )
})

AssistantStreamItem.displayName = 'AssistantStreamItem'

// Specialized variants for different contexts
export const CompactAssistantStreamItem = React.memo((props: AssistantStreamItemProps) => {
  const { item } = props
  const contentPreview = item.content.length > 100 
    ? `${item.content.substring(0, 100)}...` 
    : item.content

  return (
    <div className="flex items-center space-x-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
      <Bot className="w-4 h-4 text-info flex-shrink-0" />
      <span className="text-sm text-gray-800 dark:text-gray-200 truncate">
        {contentPreview}
      </span>
      <StreamItemTimestamp timestamp={item.timestamp} className="ml-auto" />
    </div>
  )
})

CompactAssistantStreamItem.displayName = 'CompactAssistantStreamItem'

export const DetailedAssistantStreamItem = React.memo((props: AssistantStreamItemProps) => {
  return (
    <div className="space-y-2">
      <AssistantStreamItem {...props} />
      
      {/* Additional metadata in detailed view */}
      <div className="ml-11 text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <div>Message ID: {props.item.id}</div>
        <div>Status: {props.item.status}</div>
        <div>Generated: {props.item.timestamp.toLocaleString()}</div>
        {props.item.roundNumber && (
          <div>Round: {props.item.roundNumber}</div>
        )}
        {props.item.thoughts && (
          <div>Has reasoning: Yes</div>
        )}
      </div>
    </div>
  )
})

DetailedAssistantStreamItem.displayName = 'DetailedAssistantStreamItem'

// Export default
export default AssistantStreamItem