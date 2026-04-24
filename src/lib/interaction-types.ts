/**
 * TypeScript interfaces matching backend event payloads for the event-driven LLM interaction system.
 * These types must match exactly with the backend event structures defined in 
 * src-tauri/src/models/interaction-events.rs
 */

// Individual event interfaces with type field included

export interface LLMContentEvent {
  type: 'llm-content-received'
  conversationId: number
  content: string
  interactionRound: number      // Backend uses camelCase
  isFinal: boolean             // Backend includes this field
  thoughts?: string            // Backend includes thoughts here
}

export interface LLMThoughtsEvent {
  type: 'llm-thoughts-received'
  conversationId: number
  thoughts: string
  interactionRound: number     // Backend uses camelCase
}

export interface ToolExecutionStartedEvent {
  type: 'tool-execution-started'
  conversationId: number
  toolExecutionId: string      // Backend uses camelCase
  toolName: string            // Backend uses camelCase
  toolUseId: string           // Backend uses camelCase
  parameters: Record<string, any>  // Backend uses 'parameters' not 'input_parameters'
  startedAt: number           // Backend includes timestamp
}

export interface ToolExecutionCompletedEvent {
  type: 'tool-execution-completed'
  conversationId: number
  toolExecutionId: string      // Backend uses camelCase
  toolName: string            // Backend uses camelCase
  toolUseId: string           // Backend uses camelCase
  success: boolean
  resultData?: any            // Backend uses camelCase
  errorMessage?: string       // Backend uses camelCase
  executionTimeMs: number     // Backend uses camelCase
  completedAt: number         // Backend includes timestamp
}

export interface InteractionCompleteEvent {
  type: 'interaction-complete'
  conversationId: number
  totalRounds: number                   // Backend uses camelCase
  totalToolsExecuted: number           // Backend uses camelCase
  conversationComplete: boolean        // Backend includes this field
  toolSummary: ToolExecutionSummary[]  // Backend includes tool summary
}

export interface ToolExecutionSummary {
  toolName: string
  status: 'success' | 'error'
  executionTimeMs: number
  description: string
}

export interface InteractionErrorEvent {
  type: 'interaction-error'
  conversationId: number
  error: string                        // Backend uses 'error' not 'error_message'
  errorType: 'api-error' | 'tool-error' | 'configuration-error' | 'parse-error' | 'unknown'  // Backend uses kebab-case
  interactionRound: number             // Backend uses camelCase
  context?: string                     // Backend includes context
}

export interface InteractionCancelledEvent {
  type: 'interaction-cancelled'
  conversationId: number
  interactionRound: number
  cancelledTools: number
}

export interface ConversationUpdatedEvent {
  type: 'conversation-updated'
  conversationId: number
  title: string
  messageCount: number
}

// Core event union type for all possible interaction events
export type InteractionEvent = 
  | LLMContentEvent
  | LLMThoughtsEvent  
  | ToolExecutionStartedEvent
  | ToolExecutionCompletedEvent
  | InteractionCompleteEvent
  | InteractionErrorEvent
  | InteractionCancelledEvent
  | ConversationUpdatedEvent

// Frontend state management types

export interface ToolExecutionState {
  execution_id: string
  toolName: string  // camelCase for frontend compatibility
  tool_name: string // keep snake_case for backend compatibility
  tool_use_id: string
  status: 'started' | 'completed' | 'failed' | 'executing' // add 'executing' for compatibility
  input_parameters: Record<string, any>
  request?: Record<string, any> // alias for input_parameters
  result_data?: any
  result?: any // alias for result_data
  error_details?: string
  execution_time_ms?: number
  executionTime?: number // camelCase alias
  started_at: number
  completed_at?: number
}

export interface InteractionState {
  is_active: boolean
  current_round: number
  total_rounds?: number
  active_tool_executions: Map<string, ToolExecutionState>
  completed_tool_executions: ToolExecutionState[]
  started_at?: number
  completed_at?: number
  error?: InteractionErrorEvent
}

// Message types for the new event-driven system
export interface InteractionMessage {
  id: number
  role: 'user' | 'assistant'
  content: string
  created_at: string
  interaction_round?: number
  tool_executions?: ToolExecutionState[]
  thoughts?: string
}

// Event listener callback types
export type InteractionEventCallback = (event: InteractionEvent) => void
export type EventUnsubscribeFn = () => void

// Configuration types for interaction execution
export interface InteractionConfig {
  conversation_id: number
  desk_id: string
  user_content: string
  conversation_history?: ConversationMessage[]
}

export interface ConversationMessage {
  role: 'user' | 'assistant'
  content: string
}

// Backward compatibility exports for existing components
export interface Message {
  id: number
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  messageType?: 'user' | 'assistant_initial' | 'assistant_final' | 'assistant_simple'
  conversationRound?: number
  parentMessageId?: number
  toolCalls?: ToolCall[]
  toolResults?: ToolResult[]
  executionStatus?: 'executing' | 'completed' | 'failed'
  statusMessage?: string
}

export interface ToolCall {
  id: string
  name: string
  input: Record<string, any>
}

export interface ToolResult {
  toolUseId: string
  toolName: string
  success: boolean
  data?: any
  error?: string
  executionTimeMs?: number
}

// Alias InteractionMessage as Message for compatibility
export type { InteractionMessage as EventMessage }