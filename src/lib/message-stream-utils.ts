/**
 * Message Stream Utilities
 * 
 * Utility functions, type guards, and helpers for the unified message stream system.
 * Provides type-safe operations, ID generation, and stream manipulation utilities.
 */

import type {
  StreamItem,
  StreamItemType,
  StreamItemStatus,
  UserStreamItem,
  AssistantStreamItem,
  ToolExecutionStreamItem,
  SystemStreamItem,
  MessageStream,
  StreamConfig,
  StreamItemIdGenerator,
  StreamItemFilter,
  StreamItemComparator,
  StreamItemTransformer
} from './message-stream-types'

// Type Guards
export function isUserStreamItem(item: StreamItem): item is UserStreamItem {
  return item.type === 'user'
}

export function isAssistantStreamItem(item: StreamItem): item is AssistantStreamItem {
  return item.type === 'assistant'
}

export function isToolExecutionStreamItem(item: StreamItem): item is ToolExecutionStreamItem {
  return item.type === 'tool_execution'
}

export function isSystemStreamItem(item: StreamItem): item is SystemStreamItem {
  return item.type === 'system'
}


export function isStreamItemOfType<T extends StreamItem>(
  item: StreamItem,
  type: T['type']
): item is T {
  return item.type === type
}

// Status helpers
export function isStreamItemLoading(item: StreamItem): boolean {
  return item.status === 'loading' || item.status === 'sending'
}

export function isStreamItemCompleted(item: StreamItem): boolean {
  return item.status === 'completed'
}

export function isStreamItemError(item: StreamItem): boolean {
  return item.status === 'error'
}

export function getStreamItemStatusIcon(status: StreamItemStatus): string {
  switch (status) {
    case 'sending':
      return '⏳'
    case 'loading':
      return '🔄'
    case 'completed':
      return '✅'
    case 'error':
      return '❌'
    default:
      return '❓'
  }
}

// ID Generation
export const createStreamItemIdGenerator = (): StreamItemIdGenerator => {
  const generateId = (prefix: string): string => {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  return {
    user: () => generateId('user'),
    assistant: () => generateId('assistant'),
    tool_execution: (executionId: string) => executionId,
    system: () => generateId('system')
  }
}

// Stream filtering utilities
export const createStreamFilters = () => ({
  byType: <T extends StreamItem>(type: T['type']): StreamItemFilter => {
    return (item: StreamItem): item is T => item.type === type
  },

  byStatus: (status: StreamItemStatus): StreamItemFilter => {
    return (item: StreamItem) => item.status === status
  },

  byTimeRange: (startTime: Date, endTime: Date): StreamItemFilter => {
    return (item: StreamItem) => {
      return item.timestamp >= startTime && item.timestamp <= endTime
    }
  },

  isLoading: (): StreamItemFilter => {
    return (item: StreamItem) => isStreamItemLoading(item)
  },

  isCompleted: (): StreamItemFilter => {
    return (item: StreamItem) => isStreamItemCompleted(item)
  },

  hasError: (): StreamItemFilter => {
    return (item: StreamItem) => isStreamItemError(item)
  },

  isToolExecution: (): StreamItemFilter => {
    return (item: StreamItem): item is ToolExecutionStreamItem => isToolExecutionStreamItem(item)
  },

  toolExecutionByName: (toolName: string): StreamItemFilter => {
    return (item: StreamItem): item is ToolExecutionStreamItem => {
      return isToolExecutionStreamItem(item) && item.toolName === toolName
    }
  }
})

// Stream sorting utilities
export const createStreamComparators = () => ({
  byTimestamp: (ascending = true): StreamItemComparator => {
    return (a: StreamItem, b: StreamItem) => {
      const diff = a.timestamp.getTime() - b.timestamp.getTime()
      return ascending ? diff : -diff
    }
  },

  byType: (typeOrder: StreamItemType[] = ['user', 'assistant', 'tool_execution', 'system']): StreamItemComparator => {
    return (a: StreamItem, b: StreamItem) => {
      const aIndex = typeOrder.indexOf(a.type)
      const bIndex = typeOrder.indexOf(b.type)
      return aIndex - bIndex
    }
  },

  byStatus: (statusOrder: StreamItemStatus[] = ['sending', 'loading', 'completed', 'error']): StreamItemComparator => {
    return (a: StreamItem, b: StreamItem) => {
      const aIndex = statusOrder.indexOf(a.status)
      const bIndex = statusOrder.indexOf(b.status)
      return aIndex - bIndex
    }
  }
})

// Stream transformation utilities
export const createStreamTransformers = () => ({
  toBasicMessage: (): StreamItemTransformer<{ type: string; content: string; timestamp: Date }> => {
    return (item: StreamItem) => ({
      type: item.type,
      content: isUserStreamItem(item) || isAssistantStreamItem(item) 
        ? item.content 
        : isSystemStreamItem(item) 
          ? item.content 
          : isToolExecutionStreamItem(item)
            ? `Tool: ${item.toolName}`
            : 'Unknown item type',
      timestamp: item.timestamp
    })
  },

  toDisplayText: (): StreamItemTransformer<string> => {
    return (item: StreamItem) => {
      switch (item.type) {
        case 'user':
          return item.content
        case 'assistant':
          return item.content
        case 'tool_execution':
          return `Tool: ${item.toolName} (${item.status})`
        case 'system':
          return `System: ${item.content}`
        default:
          return 'Unknown item type'
      }
    }
  },

  toExportFormat: (): StreamItemTransformer<any> => {
    return (item: StreamItem) => {
      const base = {
        id: item.id,
        type: item.type,
        timestamp: item.timestamp.toISOString(),
        status: item.status,
        roundNumber: item.roundNumber
      }

      switch (item.type) {
        case 'user':
          return { ...base, content: item.content }
        case 'assistant':
          return { ...base, content: item.content, thoughts: item.thoughts }
        case 'tool_execution':
          return {
            ...base,
            toolName: item.toolName,
            toolUseId: item.toolUseId,
            executionId: item.executionId,
            parameters: item.parameters,
            result: item.result,
            error: item.error,
            executionTimeMs: item.executionTimeMs
          }
        case 'system':
          return { ...base, content: item.content, level: item.level }
        default:
          return base
      }
    }
  }
})

// Stream analysis utilities
export const analyzeStream = (stream: MessageStream) => {
  const items = stream.items
  const filters = createStreamFilters()
  
  return {
    totalItems: items.length,
    userMessages: items.filter(filters.byType('user')).length,
    assistantMessages: items.filter(filters.byType('assistant')).length,
    toolExecutions: items.filter(filters.byType('tool_execution')).length,
    systemMessages: items.filter(filters.byType('system')).length,
    loadingItems: items.filter(filters.isLoading()).length,
    completedItems: items.filter(filters.isCompleted()).length,
    errorItems: items.filter(filters.hasError()).length,
    timespan: items.length > 0 ? {
      start: Math.min(...items.map(item => item.timestamp.getTime())),
      end: Math.max(...items.map(item => item.timestamp.getTime()))
    } : null,
    toolExecutionStats: analyzeToolExecutions(items.filter(filters.isToolExecution()) as ToolExecutionStreamItem[])
  }
}

// Tool execution analysis
export const analyzeToolExecutions = (toolExecutions: ToolExecutionStreamItem[]) => {
  const toolCounts = new Map<string, number>()
  const toolSuccessRates = new Map<string, { success: number; total: number }>()
  const executionTimes: number[] = []

  toolExecutions.forEach(tool => {
    // Count tools
    const currentCount = toolCounts.get(tool.toolName) || 0
    toolCounts.set(tool.toolName, currentCount + 1)

    // Track success rates
    if (tool.status === 'completed' || tool.status === 'error') {
      const stats = toolSuccessRates.get(tool.toolName) || { success: 0, total: 0 }
      stats.total++
      if (tool.status === 'completed') {
        stats.success++
      }
      toolSuccessRates.set(tool.toolName, stats)
    }

    // Collect execution times
    if (tool.executionTimeMs) {
      executionTimes.push(tool.executionTimeMs)
    }
  })

  const avgExecutionTime = executionTimes.length > 0 
    ? executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length 
    : 0

  return {
    totalExecutions: toolExecutions.length,
    uniqueTools: toolCounts.size,
    toolUsageCounts: Object.fromEntries(toolCounts),
    toolSuccessRates: Object.fromEntries(
      Array.from(toolSuccessRates.entries()).map(([tool, stats]) => [
        tool,
        stats.total > 0 ? stats.success / stats.total : 0
      ])
    ),
    averageExecutionTime: avgExecutionTime,
    executionTimeRange: executionTimes.length > 0 ? {
      min: Math.min(...executionTimes),
      max: Math.max(...executionTimes)
    } : null
  }
}


// Stream validation utilities
export const validateStream = (stream: MessageStream): string[] => {
  const errors: string[] = []
  
  // Check for duplicate IDs
  const ids = new Set<string>()
  stream.items.forEach(item => {
    if (ids.has(item.id)) {
      errors.push(`Duplicate stream item ID: ${item.id}`)
    }
    ids.add(item.id)
  })
  
  // Check for valid timestamps
  stream.items.forEach(item => {
    if (!(item.timestamp instanceof Date) || isNaN(item.timestamp.getTime())) {
      errors.push(`Invalid timestamp for item ${item.id}`)
    }
  })
  
  // Check for valid status transitions
  stream.items.forEach(item => {
    if (isToolExecutionStreamItem(item)) {
      if (item.status === 'completed' && !item.result && !item.error) {
        errors.push(`Tool execution ${item.id} marked as completed but has no result or error`)
      }
    }
  })
  
  return errors
}

// Stream performance utilities
export const optimizeStream = (stream: MessageStream, config: StreamConfig): MessageStream => {
  let optimizedItems = [...stream.items]
  
  // Apply retention policy
  if (config.maxItems && optimizedItems.length > config.maxItems) {
    optimizedItems = optimizedItems.slice(-config.maxItems)
  }
  
  // Remove completed system messages older than 1 hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
  optimizedItems = optimizedItems.filter(item => {
    if (isSystemStreamItem(item) && item.status === 'completed' && item.timestamp < oneHourAgo) {
      return false
    }
    return true
  })
  
  // Sort by sequence to maintain insertion order
  optimizedItems.sort((a, b) => (a.sequence || 0) - (b.sequence || 0))
  
  return {
    ...stream,
    items: optimizedItems
  }
}

// Export all utilities
export const streamUtils = {
  typeGuards: {
    isUserStreamItem,
    isAssistantStreamItem,
    isToolExecutionStreamItem,
    isSystemStreamItem,
    isStreamItemOfType
  },
  
  status: {
    isStreamItemLoading,
    isStreamItemCompleted,
    isStreamItemError,
    getStreamItemStatusIcon
  },
  
  idGenerator: createStreamItemIdGenerator,
  filters: createStreamFilters,
  comparators: createStreamComparators,
  transformers: createStreamTransformers,
  
  analysis: {
    analyzeStream,
    analyzeToolExecutions
  },
  
  validation: {
    validateStream
  },
  
  performance: {
    optimizeStream
  }
}