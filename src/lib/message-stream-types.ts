/**
 * Unified Message Stream Types
 * 
 * This module defines a unified type system for the message stream architecture,
 * consolidating all message types (user, assistant, tool execution) into a single
 * coherent stream where each item has built-in status tracking and consistent IDs.
 */

import type {
  LLMContentEvent,
  LLMThoughtsEvent,
  ToolExecutionStartedEvent,
  ToolExecutionCompletedEvent,
  InteractionCompleteEvent,
  InteractionErrorEvent
} from './interaction-types'

// Base interface for all stream items
export interface BaseStreamItem {
  id: string                    // Stable ID from backend or generated
  type: StreamItemType
  timestamp: Date
  status: StreamItemStatus
  sequence?: number             // Sequence number for ordering
  roundNumber?: number          // Interaction round for multi-step flows
}

// Union of all possible stream item types
export type StreamItemType = 'user' | 'assistant' | 'tool_execution' | 'system'

// Status progression for stream items
export type StreamItemStatus = 'sending' | 'loading' | 'completed' | 'error'

// User message in the stream
export interface UserStreamItem extends BaseStreamItem {
  type: 'user'
  content: string
  status: 'sending' | 'completed' | 'error'
  fileResourceIds?: string[]      // IDs of attached file resources
}

// Assistant message in the stream
export interface AssistantStreamItem extends BaseStreamItem {
  type: 'assistant'
  content: string
  thoughts?: string             // AI's reasoning/thinking process when different from content
  status: 'completed' | 'error'  // Assistant messages are always completed, no streaming state
}

// Tool execution as a stream item
export interface ToolExecutionStreamItem extends BaseStreamItem {
  type: 'tool_execution'
  toolName: string
  toolUseId: string             // Claude's tool_use_id
  executionId: string           // Frontend-friendly name (mapped from toolExecutionId)
  parameters: Record<string, any>
  result?: any                  // Frontend-friendly name (mapped from resultData)
  error?: string                // Frontend-friendly name (mapped from errorMessage)
  executionTimeMs?: number      // Already matches backend camelCase
  status: 'loading' | 'completed' | 'error'
}

// System messages for interaction state
export interface SystemStreamItem extends BaseStreamItem {
  type: 'system'
  content: string
  level: 'info' | 'warning' | 'error'
  status: 'completed'
}

// Union type for all stream items
export type StreamItem = UserStreamItem | AssistantStreamItem | ToolExecutionStreamItem | SystemStreamItem

// Stream container with metadata
export interface MessageStream {
  items: StreamItem[]
  conversationId?: number
  deskId?: string
  isLoading: boolean
  error?: string
}

// Factory functions for creating stream items
export interface StreamItemFactory {
  createUserMessage(content: string, id?: string): UserStreamItem
  createAssistantMessage(content: string, id?: string): AssistantStreamItem
  createToolExecution(
    toolName: string,
    toolUseId: string,
    executionId: string,
    parameters: Record<string, any>
  ): ToolExecutionStreamItem
  createSystemMessage(content: string, level?: 'info' | 'warning' | 'error'): SystemStreamItem
}

// Event mapping interfaces - these map backend events to stream updates
export interface EventToStreamMapping {
  'llm-content-received': (payload: LLMContentEvent) => AssistantStreamItem | Partial<AssistantStreamItem>
  'llm-thoughts-received': (payload: LLMThoughtsEvent) => Partial<AssistantStreamItem>
  'tool-execution-started': (payload: ToolExecutionStartedEvent) => ToolExecutionStreamItem
  'tool-execution-completed': (payload: ToolExecutionCompletedEvent) => Partial<ToolExecutionStreamItem>
  'interaction-complete': (payload: InteractionCompleteEvent) => SystemStreamItem | null
  'interaction-error': (payload: InteractionErrorEvent) => SystemStreamItem
}

// Backend event payload interfaces are imported from interaction-types.ts

// Stream state management interfaces
export interface StreamState {
  items: StreamItem[]
  pendingUserMessage?: UserStreamItem
  error?: string
  isLoading: boolean
}

export interface StreamUpdate {
  type: 'add' | 'update' | 'remove' | 'clear'
  item?: StreamItem
  itemId?: string
  updates?: Partial<StreamItem>
  position?: number
}

// Configuration for stream behavior
export interface StreamConfig {
  conversationId?: number
  deskId?: string
  autoScroll?: boolean
  maxItems?: number
  retentionPolicy?: 'all' | 'recent' | 'important'
}


// Hook interfaces for stream management
export interface UseMessageStreamResult {
  stream: MessageStream
  sendMessage: (content: string) => Promise<void>
  loadConversation: (conversationId: number) => Promise<void>
  clearStream: () => void
  retryFailedItem: (itemId: string) => Promise<void>
  cancelInteraction: () => Promise<void>
  error: string | null
  isLoading: boolean
  getStreamStats: () => any
  getItemsByType: <T extends StreamItem>(type: T['type']) => T[]
}

// Utility types for stream operations
export type StreamItemFilter = (item: StreamItem) => boolean
export type StreamItemComparator = (a: StreamItem, b: StreamItem) => number
export type StreamItemTransformer<T> = (item: StreamItem) => T

// Stream item ID generation types
export type StreamItemIdGenerator = {
  user: () => string
  assistant: () => string
  tool_execution: (executionId: string) => string
  system: () => string
}

