export interface Desk {
  id: string
  name: string
  description?: string
  category: string  // Flexible, user-defined categories
  integrations: string[]
  theme?: string
  enrichedData?: string  // JSON field for workspace-specific enrichment data
  systemPrompt?: string
  position: number
  createdAt: string
}

export interface DeskState {
  activeDesk: Desk | null
  isExpanded: boolean
  desks: Desk[]
}

// Desks now loaded from database - no more dummy data

export interface Conversation {
  id: number
  title: string
  deskId: string
  createdAt: string
  messageCount: number
}

export interface PromptVariable {
  name: string
  description?: string
  defaultValue?: string
  required: boolean
}

export interface Prompt {
  id: number
  deskId: string
  title: string
  content: string
  variables: PromptVariable[]
  createdAt: string
  updatedAt: string
}

export interface WorkflowMetadata {
  summary: string
  stages: string[]
}

export interface GeneratedPrompt {
  title: string
  content: string
  variables: PromptVariable[]
  workflow?: WorkflowMetadata
  resources?: GeneratedResource[]
}

export interface GeneratedResource {
  name: string
  type: 'tool_params' | 'query' | 'config' | 'schema' | 'filter'
  description: string
  source: string
  contentTemplate: any
  autoSave?: boolean
}

export interface DeskPosition {
  id: string
  position: number
}