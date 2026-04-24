/**
 * ToolExecutionStreamItem Component
 * 
 * Displays tool execution items in the message stream with detailed status,
 * parameters, results, and execution timing information.
 */

import React, { useState } from 'react'
import { 
  Wrench, 
  ChevronDown, 
  ChevronRight, 
  Copy
} from 'lucide-react'
import type { ToolExecutionStreamItem as ToolExecutionStreamItemType } from '@/lib/message-stream-types'

interface ToolExecutionStreamItemProps {
  item: ToolExecutionStreamItemType
  onClick?: () => void
  onRetry?: () => void
  className?: string
}

export const ToolExecutionStreamItem = React.memo(({
  item,
  onClick,
  className = ''
}: ToolExecutionStreamItemProps) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [copiedSection, setCopiedSection] = useState<string | null>(null)

  const handleClick = () => {
    onClick?.()
  }

  const toggleExpanded = (e: React.MouseEvent) => {
    e.stopPropagation()
    setIsExpanded(!isExpanded)
  }

  const handleCopy = async (content: string, section: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedSection(section)
      setTimeout(() => setCopiedSection(null), 2000)
    } catch (error) {
      console.error('Failed to copy:', error)
    }
  }

  // Get dynamic styles based on status
  const getDynamicStyles = () => {
    switch (item.status) {
      case 'loading':
        return {
          bgClass: 'bg-muted/30',
          dotColor: 'bg-blue-500 animate-pulse'
        }
      case 'completed':
        return {
          bgClass: 'bg-muted/30',
          dotColor: 'bg-green-500'
        }
      case 'error':
        return {
          bgClass: 'bg-muted/30',
          dotColor: 'bg-red-500'
        }
      default:
        return {
          bgClass: 'bg-muted/30',
          dotColor: 'bg-gray-500'
        }
    }
  }

  const dynamicStyles = getDynamicStyles()

  // Format execution time
  const formatExecutionTime = (timeMs?: number) => {
    if (!timeMs) return null
    
    if (timeMs < 1000) {
      return `${timeMs}ms`
    } else if (timeMs < 60000) {
      return `${(timeMs / 1000).toFixed(1)}s`
    } else {
      return `${(timeMs / 60000).toFixed(1)}m`
    }
  }

  return (
    <div 
      className={`group flex items-start space-x-3 ${className}`}
      onClick={handleClick}
    >
      {/* Spacer to align with messages that have icons */}
      <div className="flex-shrink-0 w-8" />
      
      {/* Tool Content - No icon, compact design */}
      <div className="flex-1 min-w-0 overflow-hidden">
        <div 
          className={`rounded-lg ${dynamicStyles.bgClass} overflow-hidden transition-all duration-300 cursor-pointer`}
          onClick={toggleExpanded}
        >
          {/* Tool Header */}
          <div className="px-4 py-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Wrench className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400" />
                <span className="text-xs text-gray-700 dark:text-gray-300">
                  {item.toolName}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                {item.executionTimeMs && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {formatExecutionTime(item.executionTimeMs)}
                  </span>
                )}
                
                <div className={`w-2 h-2 rounded-full ${dynamicStyles.dotColor}`} />
                
                {/* Expand/Collapse indicator */}
                <div className="text-gray-500 dark:text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </div>
              </div>
            </div>

          </div>

          {/* Expanded Content */}
          {isExpanded && (
            <div className="border-t border-muted/20 overflow-hidden">
              {/* Tool Parameters */}
              {item.parameters && Object.keys(item.parameters).length > 0 && (
                <div className="p-4 border-b border-muted/20">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      Parameters
                    </h4>
                    <button
                      onClick={() => handleCopy(JSON.stringify(item.parameters, null, 2), 'parameters')}
                      className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 flex items-center space-x-1"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{copiedSection === 'parameters' ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="bg-gray-100 dark:bg-gray-800 rounded-md p-2 overflow-hidden">
                    <pre className="text-[10px] leading-tight text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-all font-mono overflow-x-auto">
                      {JSON.stringify(item.parameters, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {/* Tool Result */}
              {item.result && (
                <div className="p-4 border-b border-muted/20">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      Result
                    </h4>
                    <button
                      onClick={() => handleCopy(JSON.stringify(item.result, null, 2), 'result')}
                      className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 flex items-center space-x-1"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{copiedSection === 'result' ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="bg-gray-100 dark:bg-gray-800 rounded-md p-2 overflow-hidden">
                    <pre className="text-[10px] leading-tight text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-all font-mono overflow-x-auto">
                      {JSON.stringify(item.result, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {/* Tool Error */}
              {item.error && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-medium text-red-800 dark:text-red-200">
                      Error
                    </h4>
                    <button
                      onClick={() => handleCopy(item.error!, 'error')}
                      className="text-xs text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 flex items-center space-x-1"
                    >
                      <Copy className="w-4 h-4" />
                      <span>{copiedSection === 'error' ? 'Copied!' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-sm text-red-700 dark:text-red-300 font-mono">
                    {item.error}
                  </p>
                </div>
              )}

              {/* Tool Metadata */}
              <div className="p-4 bg-gray-50 dark:bg-gray-800/50 text-xs text-gray-500 dark:text-gray-400">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="font-medium">Tool Use ID:</span>
                    <p className="font-mono">{item.toolUseId}</p>
                  </div>
                  <div>
                    <span className="font-medium">Execution ID:</span>
                    <p className="font-mono">{item.executionId}</p>
                  </div>
                  {item.roundNumber && (
                    <div>
                      <span className="font-medium">Round:</span>
                      <p>{item.roundNumber}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Spacer on right */}
      <div className="flex-shrink-0 w-8" />
    </div>
  )
})

ToolExecutionStreamItem.displayName = 'ToolExecutionStreamItem'

// Specialized variants for different contexts
export const CompactToolExecutionStreamItem = React.memo((props: ToolExecutionStreamItemProps) => {
  const { item } = props
  const dotColors = {
    loading: 'bg-blue-500 animate-pulse',
    completed: 'bg-green-500',
    error: 'bg-red-500'
  }

  return (
    <div className="flex items-center space-x-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
      <span className="text-sm text-gray-700 dark:text-gray-300">
        Tool call: {item.toolName}
      </span>
      <div className={`w-2 h-2 rounded-full ${dotColors[item.status] || 'bg-gray-500'}`} />
    </div>
  )
})

CompactToolExecutionStreamItem.displayName = 'CompactToolExecutionStreamItem'

export const DetailedToolExecutionStreamItem = React.memo((props: ToolExecutionStreamItemProps) => {
  return (
    <div className="space-y-2">
      <ToolExecutionStreamItem {...props} />
      
      {/* Additional metadata in detailed view */}
      <div className="ml-11 text-xs text-gray-500 dark:text-gray-400 space-y-1">
        <div>Tool Use ID: {props.item.toolUseId}</div>
        <div>Execution ID: {props.item.executionId}</div>
        <div>Status: {props.item.status}</div>
        <div>Executed: {props.item.timestamp.toLocaleString()}</div>
        {props.item.executionTimeMs && (
          <div>Duration: {props.item.executionTimeMs}ms</div>
        )}
        {props.item.roundNumber && (
          <div>Round: {props.item.roundNumber}</div>
        )}
      </div>
    </div>
  )
})

DetailedToolExecutionStreamItem.displayName = 'DetailedToolExecutionStreamItem'

// Export default
export default ToolExecutionStreamItem