/**
 * Message Stream Manager
 * 
 * Core state management class for the unified message stream architecture.
 * Handles all stream operations including event mapping and state updates.
 */

import type {
  StreamItem,
  StreamState,
  StreamConfig,
  MessageStream,
  UserStreamItem,
  AssistantStreamItem,
  ToolExecutionStreamItem,
  SystemStreamItem
} from './message-stream-types'

import { ERROR_MESSAGES } from './errors'

import type {
  LLMContentEvent,
  LLMThoughtsEvent,
  ToolExecutionStartedEvent,
  ToolExecutionCompletedEvent,
  InteractionCompleteEvent,
  InteractionErrorEvent
} from './interaction-types'

// Type definition for database items
interface ChatMessageItemDB {
  item_id: string
  conversation_id: number
  item_type: 'user' | 'assistant' | 'tool_execution' | 'system'
  sequence: number
  round_number?: number
  content?: string
  thoughts?: string
  tool_name?: string
  tool_use_id?: string
  execution_id?: string
  parameters?: string
  result?: string
  error?: string
  execution_time_ms?: number
  level?: string
  file_resource_ids?: string  // JSON array of resource IDs
  created_at: string
}

/**
 * MessageStreamManager
 * 
 * Manages the complete lifecycle of a message stream including:
 * - Stream item creation and updates
 * - Event-to-stream mapping
 * - State synchronization
 * - Legacy compatibility
 */
export class MessageStreamManager {
  private state: StreamState
  private config: StreamConfig
  private listeners: Set<(stream: MessageStream) => void>
  private sequenceCounter = 0

  constructor(config: StreamConfig = {}) {
    this.state = {
      items: [],
      isLoading: false
    }
    this.config = config
    this.listeners = new Set()
  }

  // Logging helper to display current stream state
  private logStreamState(action: string): void {
    const conversationId = this.config.conversationId || 'unknown'
    console.log(`\nChatMessages :: ItemStream :: ${conversationId} (${action})`)
    
    if (this.state.items.length === 0) {
      console.log('  [Empty Stream]')
      return
    }

    this.state.items.forEach((item) => {
      let logLine = '  ⎿ '
      const truncate = (str: string, max: number = 50) => {
        if (str.length <= max) return str
        return str.substring(0, max) + '...'
      }

      switch (item.type) {
        case 'user':
          logLine += `UserStreamItem: "${truncate(item.content)}" [${item.status}]`
          break
        case 'assistant':
          const assistantItem = item as AssistantStreamItem
          logLine += `AssistantStreamItem: "${truncate(item.content)}" [${item.status}]`
          if (assistantItem.roundNumber) {
            logLine += ` (round: ${assistantItem.roundNumber})`
          }
          break
        case 'tool_execution':
          const toolItem = item as ToolExecutionStreamItem
          logLine += `ToolExecutionStreamItem: ${toolItem.toolName} : ${toolItem.status.toUpperCase()}`
          if (toolItem.executionTimeMs) {
            logLine += ` (${toolItem.executionTimeMs}ms)`
          }
          break
        case 'system':
          const systemItem = item as SystemStreamItem
          logLine += `SystemStreamItem: "${truncate(item.content)}" [${systemItem.level}]`
          break
      }
      
      console.log(logLine)
    })

  }

  // Stream state access
  getStream(): MessageStream {
    return {
      items: [...this.state.items],
      conversationId: this.config.conversationId,
      deskId: this.config.deskId,
      isLoading: this.state.isLoading,
      error: this.state.error
    }
  }

  // Listener management
  addListener(listener: (stream: MessageStream) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notifyListeners(): void {
    const stream = this.getStream()
    this.listeners.forEach(listener => listener(stream))
    
    // Log the current stream state after notifying listeners
    this.logStreamState('After Update')
  }

  // Core stream operations
  addItem(item: StreamItem): void {
    console.log(`➕ Adding ${item.type} to position ${this.state.items.length}`)
    const sequencedItem = { ...item, sequence: this.sequenceCounter++ }
    this.state.items.push(sequencedItem)
    this.enforceRetentionPolicy()
    this.notifyListeners()
  }

  updateItem(itemId: string, updates: Partial<StreamItem>): boolean {
    const index = this.state.items.findIndex(item => item.id === itemId)
    if (index === -1) {
      console.log(`⚠️  Update failed: Item ${itemId} not found`)
      return false
    }

    const oldItem = this.state.items[index]
    const statusChange = updates.status && oldItem.status !== updates.status
    
    if (statusChange) {
      console.log(`✏️  Update: ${oldItem.type}[${itemId}] status: ${oldItem.status} → ${updates.status}`)
    } else {
      console.log(`✏️  Update: ${oldItem.type}[${itemId}] at position ${index}`)
    }

    this.state.items[index] = { ...this.state.items[index], ...updates } as StreamItem
    this.notifyListeners()
    return true
  }

  removeItem(itemId: string): boolean {
    const index = this.state.items.findIndex(item => item.id === itemId)
    if (index === -1) return false

    const removedItem = this.state.items[index]
    console.log(`🗑️  Removing ${removedItem.type} at position ${index}`)
    
    this.state.items.splice(index, 1)
    this.notifyListeners()
    return true
  }

  clearStream(): void {
    console.log(`🧹 Clearing stream (had ${this.state.items.length} items)`)
    this.state.items = []
    this.state.error = undefined
    this.state.isLoading = false
    this.notifyListeners()
  }

  // Event-to-stream mapping methods
  handleLLMContentEvent(payload: LLMContentEvent): void {
    console.log(`\n📨 Event: llm-content-received [round: ${payload.interactionRound}, final: ${payload.isFinal}]`)
    
    console.log(`  → Creating new AssistantStreamItem`)
    // Create new assistant message
    const assistantMessage: AssistantStreamItem = {
      id: `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'assistant',
      content: payload.content,
      thoughts: payload.thoughts,
      timestamp: new Date(),
      status: 'completed',  // Assistant messages are always completed - no streaming status needed
      roundNumber: payload.interactionRound
    }
    this.addItem(assistantMessage)
  }

  handleLLMThoughtsEvent(payload: LLMThoughtsEvent): void {
    console.log(`\n📨 Event: llm-thoughts-received [round: ${payload.interactionRound}]`)
    
    // Find the last assistant message to update thoughts
    let assistantIndex = -1
    for (let i = this.state.items.length - 1; i >= 0; i--) {
      if (this.state.items[i].type === 'assistant') {
        assistantIndex = i
        break
      }
    }

    if (assistantIndex >= 0) {
      console.log(`  → Updating thoughts for AssistantStreamItem at position ${assistantIndex}`)
      this.updateItem(this.state.items[assistantIndex].id, {
        thoughts: payload.thoughts
      })
    } else {
      console.log(`  ⚠️  No assistant message found to update thoughts`)
    }
  }

  handleToolExecutionStartedEvent(payload: ToolExecutionStartedEvent): void {
    console.log(`\n📨 Event: tool-execution-started [tool: ${payload.toolName}, id: ${payload.toolExecutionId}]`)
    
    const toolExecution: ToolExecutionStreamItem = {
      id: payload.toolExecutionId,
      type: 'tool_execution',
      toolName: payload.toolName,
      toolUseId: payload.toolUseId,
      executionId: payload.toolExecutionId,  // Map backend field to frontend field
      parameters: payload.parameters,
      timestamp: new Date(payload.startedAt),
      status: 'loading'
    }
    
    this.addItem(toolExecution)
  }

  handleToolExecutionCompletedEvent(payload: ToolExecutionCompletedEvent): void {
    console.log(`\n📨 Event: tool-execution-completed [tool: ${payload.toolName}, success: ${payload.success}, time: ${payload.executionTimeMs}ms]`)
    
    const updates: Partial<ToolExecutionStreamItem> = {
      status: payload.success ? 'completed' : 'error',
      result: payload.resultData,     // Map backend field to frontend field
      error: payload.errorMessage,     // Map backend field to frontend field
      executionTimeMs: payload.executionTimeMs
    }

    this.updateItem(payload.toolExecutionId, updates)
  }

  handleInteractionCompleteEvent(payload: InteractionCompleteEvent): void {
    console.log(`\n📨 Event: interaction-complete [rounds: ${payload.totalRounds}, tools: ${payload.totalToolsExecuted}]`)
    
    // Assistant messages don't need status updates - they're already displayed
    // Just update the loading state
    this.state.isLoading = false
    this.notifyListeners()
  }

  handleInteractionErrorEvent(payload: InteractionErrorEvent): void {
    console.log(`\n📨 Event: interaction-error [type: ${payload.errorType}, message: ${payload.error}]`)
    
    // Mark any loading items as error (only tool executions need this)
    this.state.items.forEach(item => {
      if (item.status === 'loading') {
        this.updateItem(item.id, { status: 'error' })
      }
    })
    
    // Transform the error message to be user-friendly
    const userMessage = this.transformAnthropicError(payload.error)
    
    const errorMessage: SystemStreamItem = {
      id: this.generateSystemId(),
      type: 'system',
      content: userMessage,
      level: 'error',
      timestamp: new Date(),
      status: 'completed'
    }
    
    this.addItem(errorMessage)
    this.state.isLoading = false
  }

  /**
   * Transform Anthropic API errors into user-friendly messages
   * Keeps already-clear messages as-is, transforms technical ones
   */
  private transformAnthropicError(rawError: string): string {
    const lower = rawError.toLowerCase()
    
    // These are already user-friendly - keep as-is
    if (lower.includes('usage policy') || 
        lower.includes('workspace api usage limits')) {
      return rawError
    }
    
    // Transform technical errors to user-friendly messages
    if (lower.includes('prompt is too long') || lower.includes('tokens')) {
      // Extract numbers if available for better context
      const match = rawError.match(/(\d+).+?(\d+)/)
      if (match) {
        return `This conversation has exceeded the limit (${Number(match[1]).toLocaleString()} tokens). Please start a new conversation.`
      }
      return ERROR_MESSAGES.LLM.CONTEXT_TOO_LONG
    }
    
    if (lower.includes('overloaded')) {
      return ERROR_MESSAGES.LLM.SERVICE_OVERLOADED
    }
    
    if (lower.includes('requests per minute') || lower.includes('rate_limit')) {
      return ERROR_MESSAGES.LLM.ANTHROPIC_RATE_LIMIT
    }
    
    if (lower.includes('invalid x-api-key') || lower.includes('authentication_error')) {
      return ERROR_MESSAGES.LLM.ANTHROPIC_INVALID_KEY
    }
    
    // Default: return original if we don't recognize it
    // This ensures we don't hide important error information
    return rawError
  }

  // Message creation helpers
  createUserMessage(content: string, id?: string, fileResourceIds?: string[]): UserStreamItem {
    return {
      id: id || this.generateUserId(),
      type: 'user',
      content,
      timestamp: new Date(),
      status: 'sending',
      fileResourceIds
    }
  }

  createAssistantMessage(content: string, id?: string): AssistantStreamItem {
    return {
      id: id || this.generateAssistantId(),
      type: 'assistant',
      content,
      timestamp: new Date(),
      status: 'completed'
    }
  }

  createToolExecutionMessage(
    toolName: string,
    toolUseId: string,
    executionId: string,
    parameters: Record<string, any>
  ): ToolExecutionStreamItem {
    return {
      id: executionId,
      type: 'tool_execution',
      toolName,
      toolUseId,
      executionId,
      parameters,
      timestamp: new Date(),
      status: 'loading'
    }
  }


  // Database message loading
  loadDatabaseMessages(_messages: any[]): void {
    console.log(`\n📥 [DEPRECATED] loadDatabaseMessages called - use loadConversation instead`)
    // This method is kept for backward compatibility but should not be used
  }

  // New method to load conversation from chat_message_items
  loadConversation(chatMessageItems: ChatMessageItemDB[]): void {
    console.log(`📥 Loading ${chatMessageItems.length} chat message items from database`)
    this.clearStream()
    
    // Sort by sequence to ensure correct order
    const sortedItems = [...chatMessageItems].sort((a, b) => a.sequence - b.sequence)
    
    sortedItems.forEach(dbItem => {
      const baseItem = {
        id: dbItem.item_id,
        timestamp: new Date(dbItem.created_at),
        sequence: dbItem.sequence,
        roundNumber: dbItem.round_number
      }
      
      switch (dbItem.item_type) {
        case 'user':
          // Parse file_resource_ids from JSON if present
          let fileResourceIds: string[] | undefined
          if (dbItem.file_resource_ids) {
            try {
              fileResourceIds = JSON.parse(dbItem.file_resource_ids)
            } catch (e) {
              console.error('Failed to parse file_resource_ids:', e)
            }
          }
          
          this.addItem({
            ...baseItem,
            type: 'user',
            content: dbItem.content!,
            status: 'completed', // Always completed from DB
            fileResourceIds
          } as UserStreamItem)
          break
          
        case 'assistant':
          this.addItem({
            ...baseItem,
            type: 'assistant',
            content: dbItem.content || '',
            thoughts: dbItem.thoughts,
            status: 'completed' // Always completed from DB
          } as AssistantStreamItem)
          break
          
        case 'tool_execution':
          this.addItem({
            ...baseItem,
            type: 'tool_execution',
            toolName: dbItem.tool_name!,
            toolUseId: dbItem.tool_use_id!,
            executionId: dbItem.execution_id!,
            parameters: JSON.parse(dbItem.parameters!),
            result: dbItem.result ? JSON.parse(dbItem.result) : undefined,
            error: dbItem.error,
            executionTimeMs: dbItem.execution_time_ms,
            status: dbItem.error ? 'error' : 'completed'
          } as ToolExecutionStreamItem)
          break
          
        case 'system':
          this.addItem({
            ...baseItem,
            type: 'system',
            content: dbItem.content!,
            level: dbItem.level as 'info' | 'warning' | 'error',
            status: 'completed' // Always completed
          } as SystemStreamItem)
          break
      }
    })
    
    console.log(`✅ Loaded ${this.state.items.length} items into message stream`)
    this.logStreamState('after loadConversation')
  }

  // State management helpers
  setLoading(isLoading: boolean): void {
    this.state.isLoading = isLoading
    this.notifyListeners()
  }

  setError(error: string | undefined): void {
    this.state.error = error
    this.notifyListeners()
  }

  // Configuration updates
  updateConfig(config: Partial<StreamConfig>): void {
    this.config = { ...this.config, ...config }
    this.notifyListeners()
  }

  // Utility methods
  private enforceRetentionPolicy(): void {
    if (!this.config.maxItems) return
    
    const itemCount = this.state.items.length
    if (itemCount > this.config.maxItems) {
      const itemsToRemove = itemCount - this.config.maxItems
      console.log(`🗑️  Retention policy: removing ${itemsToRemove} old items`)
      this.state.items.splice(0, itemsToRemove)
    }
  }

  private generateUserId(): string {
    return `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateAssistantId(): string {
    return `assistant_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateSystemId(): string {
    return `system_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // Query methods
  getItemById(itemId: string): StreamItem | undefined {
    return this.state.items.find(item => item.id === itemId)
  }

  getItemsByType<T extends StreamItem>(type: T['type']): T[] {
    return this.state.items.filter(item => item.type === type) as T[]
  }


  // Stream statistics
  getStreamStats() {
    const stats = {
      totalItems: this.state.items.length,
      userMessages: 0,
      assistantMessages: 0,
      toolExecutions: 0,
      systemMessages: 0
    }

    this.state.items.forEach(item => {
      switch (item.type) {
        case 'user':
          stats.userMessages++
          break
        case 'assistant':
          stats.assistantMessages++
          break
        case 'tool_execution':
          stats.toolExecutions++
          break
        case 'system':
          stats.systemMessages++
          break
      }
    })

    return stats
  }
}