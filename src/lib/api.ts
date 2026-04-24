import { invoke } from '@tauri-apps/api/core'
import { classifyError } from './errors'
import type { Desk, Conversation, Prompt, PromptVariable, DeskPosition } from './desk-types'


// Legacy message persistence functions have been removed.
// Message handling is now done through the event-driven architecture
// using execute_llm_interaction and chat_message_items.

export async function getDesks(): Promise<Desk[]> {
  try {
    const desks = await invoke<Array<{
      id: string
      name: string
      description?: string
      category: 'PERSONAL' | 'WORK' | 'TEAM' | 'ENTERPRISE'
      integrations: string
      theme?: string
      systemPrompt?: string
      position: number
      createdAt: string
    }>>('get_desks')
    
    // Parse the JSON integrations field and transform the data
    return desks.map(desk => ({
      ...desk,
      integrations: JSON.parse(desk.integrations)
    }))
  } catch (error) {
    console.error('Failed to get desks:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function createDesk(
  name: string,
  category: string,
  description?: string,
  systemPrompt?: string,
  enrichedData?: string
): Promise<Desk> {
  try {
    const desk = await invoke<{
      id: string
      name: string
      description?: string
      category: 'PERSONAL' | 'WORK' | 'TEAM' | 'ENTERPRISE'
      integrations: string
      theme?: string
      systemPrompt?: string
      enrichedData?: string
      position: number
      createdAt: string
    }>('create_desk', {
      name,
      category,
      description,
      systemPrompt,
      enrichedData
    })
    
    // Parse the JSON integrations field and transform the data
    return {
      ...desk,
      integrations: JSON.parse(desk.integrations)
    }
  } catch (error) {
    console.error('Failed to create desk:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function updateDesk(
  deskId: string,
  name: string,
  category: string,
  description: string | null,
  systemPrompt: string | null
): Promise<Desk> {
  try {
    const desk = await invoke<{
      id: string
      name: string
      description?: string
      category: string
      integrations: string
      theme?: string
      systemPrompt?: string
      position: number
      createdAt: string
    }>('update_desk', {
      deskId: deskId,
      name,
      category,
      description,
      systemPrompt: systemPrompt
    })
    
    // Parse the JSON integrations field and transform the data
    return {
      ...desk,
      integrations: JSON.parse(desk.integrations)
    }
  } catch (error) {
    console.error('Failed to update desk:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function updateDeskPositions(positions: DeskPosition[]): Promise<void> {
  try {
    await invoke('update_desk_positions', { positions })
  } catch (error) {
    console.error('Failed to update desk positions:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function deleteDesk(deskId: string): Promise<void> {
  try {
    await invoke('delete_desk', { deskId })
  } catch (error) {
    console.error('Failed to delete desk:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function getConversationsForDesk(deskId: string): Promise<Conversation[]> {
  try {
    return await invoke<Conversation[]>('get_conversations_for_desk', { deskId })
  } catch (error) {
    console.error('Failed to get conversations for desk:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function getHelpDeskResourceIds(): Promise<string[]> {
  try {
    return await invoke<string[]>('get_help_desk_resource_ids')
  } catch (error) {
    console.error('Failed to get Help Desk resource IDs:', error)
    // Return empty array if Help Desk resources not found
    return []
  }
}

export async function createConversationForDesk(deskId: string): Promise<{ id: number }> {
  try {
    return await invoke<{ id: number }>('create_conversation_for_desk', { deskId })
  } catch (error) {
    console.error('Failed to create conversation for desk:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

// MCP API Types
export interface MCPServerConfig {
  name: string
  transportType: 'stdio' | 'http-streamable'
  command?: string
  args?: string[]
  env?: Record<string, string>
  workingDir?: string
  url?: string
  headers?: Record<string, string>
}

export interface MCPServer {
  id: number
  deskId: string
  name: string
  transportType: string
  isActive: boolean
  createdAt: string
  updatedAt: string
  
  // Configuration fields
  command?: string
  args: string[]
  env: Record<string, string>
  workingDir?: string
  url?: string
  headers: Record<string, string>
}

export interface ConnectionInfo {
  connected: boolean
  toolsCount: number
  resourcesCount: number
  promptsCount: number
}

export interface MCPTool {
  name: string
  description?: string
  inputSchema: any
}

export interface MCPResource {
  name: string
  description?: string
  uri: string
  mimeType?: string
}

export interface MCPPrompt {
  name: string
  description?: string
  arguments: Array<{
    name: string
    description?: string
    required: boolean
  }>
}

// Multi-server types
export interface ServerConnectionState {
  server_id: string
  status: 'Connected' | 'Disconnected' | 'Connecting' | 'Error'
  error?: string
  capabilities?: MCPCapabilities
}

export interface MCPCapabilities {
  tools: MCPTool[]
  resources: MCPResource[]
  prompts: MCPPrompt[]
}

export interface NamespacedCapabilities {
  tools: NamespacedTool[]
  resources: NamespacedResource[]
  prompts: NamespacedPrompt[]
}

export interface NamespacedTool {
  original_name: string
  namespaced_name: string
  server_id: string
  tool: MCPTool
}

export interface NamespacedResource {
  original_name: string
  namespaced_name: string
  server_id: string
  resource: MCPResource
}

export interface NamespacedPrompt {
  original_name: string
  namespaced_name: string
  server_id: string
  prompt: MCPPrompt
}

// MCP API Functions
export async function mcpAddServer(deskId: string, config: any): Promise<MCPServer> {
  try {
    return await invoke<MCPServer>('mcp_add_server', { deskId, config })
  } catch (error) {
    console.error('Failed to add MCP server:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpUpdateServer(serverId: number, config: any): Promise<MCPServer> {
  try {
    return await invoke<MCPServer>('mcp_update_server', { serverId, config })
  } catch (error) {
    console.error('Failed to update MCP server:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpListServers(deskId: string): Promise<MCPServer[]> {
  try {
    return await invoke<MCPServer[]>('mcp_list_servers', { deskId })
  } catch (error) {
    console.error('Failed to list MCP servers:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpDeleteServer(serverId: number, deskId: string): Promise<void> {
  console.log('🗑️ API: mcpDeleteServer called with:', { serverId, deskId })
  try {
    console.log('🔄 API: Invoking mcp_delete_server command...')
    await invoke<void>('mcp_delete_server', { serverId, deskId })
    console.log('✅ API: mcp_delete_server completed successfully')
  } catch (error) {
    console.error('❌ API: Failed to delete MCP server:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}


export async function mcpGetStatus(deskId: string): Promise<ConnectionInfo> {
  try {
    return await invoke<ConnectionInfo>('mcp_get_status', { deskId })
  } catch (error) {
    console.error('Failed to get MCP status:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpListTools(deskId: string): Promise<MCPTool[]> {
  try {
    return await invoke<MCPTool[]>('mcp_list_tools', { deskId })
  } catch (error) {
    console.error('Failed to list MCP tools:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpListResources(deskId: string): Promise<MCPResource[]> {
  try {
    return await invoke<MCPResource[]>('mcp_list_resources', { deskId })
  } catch (error) {
    console.error('Failed to list MCP resources:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpListPrompts(deskId: string): Promise<MCPPrompt[]> {
  try {
    return await invoke<MCPPrompt[]>('mcp_list_prompts', { deskId })
  } catch (error) {
    console.error('Failed to list MCP prompts:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpCallTool(deskId: string, toolName: string, args: any): Promise<any> {
  try {
    return await invoke<any>('mcp_call_tool', { deskId, toolName, arguments: args })
  } catch (error) {
    console.error('Failed to call MCP tool:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpGetResource(deskId: string, uri: string): Promise<any> {
  try {
    return await invoke<any>('mcp_get_resource', { deskId, uri })
  } catch (error) {
    console.error('Failed to get MCP resource:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpGetPrompt(deskId: string, name: string, args: any): Promise<any> {
  try {
    return await invoke<any>('mcp_get_prompt', { deskId, name, arguments: args })
  } catch (error) {
    console.error('Failed to get MCP prompt:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

// Multi-server management functions
export async function mcpConnectServer(deskId: string, serverId: string): Promise<ConnectionInfo> {
  try {
    return await invoke<ConnectionInfo>('mcp_connect_server', { deskId, serverId })
  } catch (error) {
    console.error('Failed to connect to MCP server:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpDisconnectServer(deskId: string, serverId: string): Promise<void> {
  try {
    await invoke<void>('mcp_disconnect_server', { deskId, serverId })
  } catch (error) {
    console.error('Failed to disconnect from MCP server:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function logDeskSwitch(deskName: string, deskId: string): Promise<void> {
  try {
    await invoke<void>('log_desk_switch', { deskName, deskId })
  } catch (error) {
    console.error('Failed to log desk switch:', error)
    // Don't throw error, just log - this is non-critical
  }
}

export async function mcpAutoConnectDeskServers(deskId: string): Promise<string[]> {
  try {
    return await invoke<string[]>('mcp_auto_connect_desk_servers', { deskId })
  } catch (error) {
    console.error('Failed to auto-connect MCP servers:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpTestConnection(config: any): Promise<MCPCapabilities> {
  try {
    return await invoke<MCPCapabilities>('mcp_test_connection', { config })
  } catch (error) {
    console.error('Failed to test MCP connection:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpGetAllServerStatuses(deskId: string): Promise<Record<string, ServerConnectionState>> {
  try {
    return await invoke<Record<string, ServerConnectionState>>('mcp_get_all_server_statuses', { deskId })
  } catch (error) {
    console.error('Failed to get server statuses:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpGetServerCapabilities(deskId: string, serverId: string): Promise<MCPCapabilities> {
  try {
    return await invoke<MCPCapabilities>('mcp_get_server_capabilities', { deskId, serverId })
  } catch (error) {
    console.error('Failed to get server capabilities:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function mcpGetDeskCapabilities(deskId: string): Promise<NamespacedCapabilities> {
  try {
    return await invoke<NamespacedCapabilities>('mcp_get_desk_capabilities', { deskId })
  } catch (error) {
    console.error('Failed to get desk capabilities:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

// Prompt library functions

export async function createPrompt(
  deskId: string,
  title: string,
  content: string,
  variables: PromptVariable[]
): Promise<Prompt> {
  try {
    return await invoke<Prompt>('create_prompt', {
      request: {
        deskId,
        title,
        content,
        variables
      }
    })
  } catch (error) {
    console.error('Failed to create prompt:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function getPromptsForDesk(deskId: string): Promise<Prompt[]> {
  try {
    return await invoke<Prompt[]>('get_prompts_for_desk', { deskId })
  } catch (error) {
    console.error('Failed to get prompts:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function deletePrompt(promptId: number): Promise<void> {
  try {
    await invoke<void>('delete_prompt', { promptId })
  } catch (error) {
    console.error('Failed to delete prompt:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function updatePrompt(id: number, title: string, content: string, variables: PromptVariable[]): Promise<Prompt> {
  try {
    const prompt = await invoke<Prompt>('update_prompt', {
      request: { id, title, content, variables }
    })
    return prompt
  } catch (error) {
    console.error('Failed to update prompt:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

// Vault API Functions

export interface VaultCredentialInfo {
  id: string
  provider: string
  displayName: string
  metadata?: any
  createdAt: string
  lastUsed: string | null
  useCount: number
  usedInDesks?: string[]  // Made optional to handle missing values
}

export async function searchVaultByProvider(provider: string): Promise<VaultCredentialInfo[]> {
  try {
    return await invoke<VaultCredentialInfo[]>('vault_search_by_provider', { provider })
  } catch (error) {
    console.error('Failed to search vault by provider:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function getVaultCredentialMetadata(vaultId: string): Promise<VaultCredentialInfo> {
  try {
    return await invoke<VaultCredentialInfo>('vault_get_credential_metadata', { vaultId })
  } catch (error) {
    console.error('Failed to get vault credential metadata:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

export async function getVaultCredential(vaultId: string): Promise<string> {
  try {
    return await invoke<string>('vault_get_credential', { vaultId })
  } catch (error) {
    console.error('Failed to get vault credential:', error)
    const { type, message } = classifyError(error)
    const enhancedError = new Error(message) as Error & { type: typeof type }
    enhancedError.type = type
    throw enhancedError
  }
}

// Note: GlobalServer types and fetchGlobalServers have been removed in the open source version
// as they required backend authentication

