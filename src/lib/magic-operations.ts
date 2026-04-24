import { invoke } from '@tauri-apps/api/core'
import { classifyError } from './errors'

// Simplified magic operation types
export const MAGIC_OPERATIONS = {
  WORKSPACE_ENRICH: 'WorkspaceEnrich',
  CONVERSATION_TITLE: 'ConversationTitle',
  CONVERSATION_TO_PROMPT: 'ConversationToPrompt',
  CONVERSATION_TO_COMPONENTS: 'ConversationToComponents',
  PREVIEW_AS_DASH: 'PreviewAsDash',
  DATA_EXPORT: 'DataExport',
} as const

export type MagicOperationType = typeof MAGIC_OPERATIONS[keyof typeof MAGIC_OPERATIONS]

// Execute a magic operation - simplified version
export async function executeMagicOperation(
  operationType: MagicOperationType,
  context: Record<string, any>,
  deskId: string
): Promise<string> {
  try {
    const result = await invoke<string>('execute_magic_operation', {
      operationType,
      context,
      deskId
    })

    return result
  } catch (error) {
    console.error(`[MagicOp] Failed to execute magic operation ${operationType}:`, error)
    const { type: errorType, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof errorType }
    enhancedError.type = errorType
    throw enhancedError
  }
}

// Execute a magic operation with advanced configuration
export async function executeMagicOperationAdvanced(
  operationType: MagicOperationType,
  context: Record<string, any>,
  deskId: string,
  options?: {
    model?: 'claude-opus-4' | 'claude-sonnet-4' | 'claude-3-7-sonnet'
    temperature?: number
    maxTokens?: number
  }
): Promise<string> {
  try {
    const result = await invoke<string>('execute_magic_operation_advanced', {
      operationType,
      context,
      deskId,
      modelOverride: options?.model || null,
      temperatureOverride: options?.temperature || null,
      maxTokensOverride: options?.maxTokens || null
    })

    return result
  } catch (error) {
    console.error(`[MagicOp Advanced] Failed to execute magic operation ${operationType}:`, error)
    const { type: errorType, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof errorType }
    enhancedError.type = errorType
    throw enhancedError
  }
}

// Data export formats
export type DataExportFormat = 'json' | 'csv' | 'yaml' | 'table' | 'xml'

// Execute data export with specific format
export async function exportDataWithFormat(
  data: any,
  format: DataExportFormat,
  deskId: string,
  options?: {
    model?: 'claude-opus-4' | 'claude-sonnet-4'
    formatOptions?: Record<string, any>
  }
): Promise<string> {
  const context = {
    data,
    format,
    options: options?.formatOptions || {}
  }
  
  // Use advanced operation with Opus model for best quality
  return executeMagicOperationAdvanced(
    MAGIC_OPERATIONS.DATA_EXPORT,
    context,
    deskId,
    {
      model: options?.model || 'claude-opus-4',
      temperature: 0.2, // Low temperature for consistent formatting
      maxTokens: 8000  // Higher token limit for large data
    }
  )
}

// Get the magic logs directory path
export async function getMagicLogsDirectory(): Promise<string> {
  return invoke<string>('get_magic_logs_directory')
}

// Context key for tracking important variables
export interface ContextKey {
  key: string
  description: string
}

// Workspace enrichment result
export interface WorkspaceEnrichment {
  deskName: string
  deskCategory: string
  deskDescription: string
  systemPrompt: string
  workflowStarters: string[]
  contextKeys: ContextKey[]
}

// Generate enriched workspace configuration based on MCP server capabilities
export async function generateWorkspaceEnrichment(
  serverInfo: {
    name: string
    packageName: string
    description?: string
  },
  capabilities: {
    tools?: Array<{ name: string; description: string }>
    resources?: any[]
    prompts?: any[]
  },
  deskId: string
): Promise<WorkspaceEnrichment> {
  const context = {
    server: serverInfo,
    capabilities
  }

  try {
    const result = await executeMagicOperation(
      MAGIC_OPERATIONS.WORKSPACE_ENRICH,
      context,
      deskId
    )

    // Parse the JSON response
    const enrichment = JSON.parse(result) as WorkspaceEnrichment
    return enrichment
  } catch (error) {
    console.error('[WorkspaceEnrich] Failed to generate enrichment:', error)
    throw error
  }
}