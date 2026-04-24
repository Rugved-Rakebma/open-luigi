import { useMemo, useCallback } from 'react'
import { useMCPServerContext } from '@/contexts/MCPServerContext'
import type { MCPServer, ServerConnectionState, ConnectionInfo } from '@/lib/api'

interface MCPServersHookReturn {
  servers: MCPServer[]
  statuses: Record<string, ServerConnectionState>
  aggregatedStatus: ConnectionInfo
  totalTools: number
  connectedServersCount: number
  connectedServerNames: string[]
  isLoading: boolean
  error: string | null
  executeTool?: (deskId: string, toolName: string, params: Record<string, any>) => Promise<any>
  
  // Deprecated: Use separate action hooks instead
  actions: {
    loadDeskData: () => Promise<void>
    refreshDeskStatuses: () => Promise<void>
    addServer: (config: any) => Promise<void>
    updateServer: (serverId: number, config: any) => Promise<void>
    deleteServer: (serverId: number) => Promise<void>
    connectServer: (serverId: string) => Promise<void>
    disconnectServer: (serverId: string) => Promise<void>
    autoConnectDeskServers: () => Promise<void>
  }
}

export function useMCPServers(deskId: string): MCPServersHookReturn {
  const context = useMCPServerContext()
  
  const servers = useMemo(() => context.getDeskServers(deskId), [context, deskId])
  const statuses = useMemo(() => context.getDeskStatuses(deskId), [context, deskId])
  const aggregatedStatus = useMemo(() => context.getDeskAggregatedStatus(deskId), [context, deskId])
  const totalTools = useMemo(() => context.getTotalToolsCount(deskId), [context, deskId])
  const connectedServersCount = useMemo(() => context.getConnectedServersCount(deskId), [context, deskId])
  const connectedServerNames = useMemo(() => context.getConnectedServerNames(deskId), [context, deskId])
  const isLoading = useMemo(() => context.isDeskLoading(deskId), [context, deskId])
  const error = useMemo(() => context.getDeskError(deskId), [context, deskId])
  
  // Tool execution function for dashboard integration
  const executeTool = useCallback(async (_deskId: string, toolName: string, params: Record<string, any>) => {
    try {
      console.log('[useMCPServers] Executing tool:', toolName, 'with params:', params)
      
      // For now, return mock data - this would be replaced with actual MCP tool execution
      // via the backend when the MCP tool execution API is available
      return {
        success: true,
        data: {
          message: `Tool ${toolName} executed successfully`,
          params: params,
          timestamp: new Date().toISOString(),
          // Mock data for demonstration
          results: []
        }
      }
    } catch (error) {
      console.error('[useMCPServers] Tool execution failed:', error)
      throw error
    }
  }, [])
  
  const actions = useMemo(() => ({
    loadDeskData: () => context.loadDeskData(deskId),
    refreshDeskStatuses: () => context.refreshDeskStatuses(deskId),
    addServer: (config: any) => context.addServer(deskId, config),
    updateServer: (serverId: number, config: any) => context.updateServer(serverId, config),
    deleteServer: (serverId: number) => context.deleteServer(deskId, serverId),
    connectServer: (serverId: string) => context.connectServer(deskId, serverId),
    disconnectServer: (serverId: string) => context.disconnectServer(deskId, serverId),
    autoConnectDeskServers: () => context.autoConnectDeskServers(deskId)
  }), [context, deskId])
  
  return {
    servers,
    statuses,
    aggregatedStatus,
    totalTools,
    connectedServersCount,
    connectedServerNames,
    isLoading,
    error,
    executeTool,
    actions
  }
}

export function useMCPServerData(deskId: string) {
  const {
    servers,
    statuses,
    aggregatedStatus,
    isLoading,
    error
  } = useMCPServers(deskId)
  
  return {
    servers,
    statuses,
    aggregatedStatus,
    isLoading,
    error
  }
}

export function useMCPServerActions(deskId: string) {
  const { actions } = useMCPServers(deskId)
  return actions
}

export function useMCPServerStats(deskId: string) {
  const {
    totalTools,
    connectedServersCount,
    connectedServerNames,
    aggregatedStatus
  } = useMCPServers(deskId)
  
  return {
    totalTools,
    connectedServersCount,
    connectedServerNames,
    isConnected: aggregatedStatus.connected
  }
}