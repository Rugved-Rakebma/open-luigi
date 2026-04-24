import { createContext, useContext, useReducer, useEffect, useCallback, useRef, ReactNode } from 'react'
import { listen } from '@tauri-apps/api/event'
import {
  mcpListServers,
  mcpGetAllServerStatuses,
  mcpGetStatus,
  mcpConnectServer,
  mcpDisconnectServer,
  mcpDeleteServer,
  mcpAddServer,
  mcpUpdateServer,
  mcpAutoConnectDeskServers,
  type MCPServer,
  type ServerConnectionState,
  type ConnectionInfo,
  type MCPServerConfig
} from '@/lib/api'

interface DeskMCPData {
  servers: MCPServer[]
  statuses: Record<string, ServerConnectionState>
  aggregatedStatus: ConnectionInfo
  lastUpdated: number
  isLoading: boolean
  error: string | null
}

interface MCPServerState {
  dataByDesk: Record<string, DeskMCPData>
  isInitialized: boolean
  globalEventListener: (() => void) | null
}

type MCPServerAction =
  | { type: 'INITIALIZE' }
  | { type: 'SET_DESK_LOADING'; deskId: string; loading: boolean }
  | { type: 'SET_DESK_DATA'; deskId: string; servers: MCPServer[]; statuses: Record<string, ServerConnectionState>; aggregatedStatus: ConnectionInfo }
  | { type: 'SET_DESK_ERROR'; deskId: string; error: string }
  | { type: 'UPDATE_SERVER_STATUS'; deskId: string; serverId: string; status: ServerConnectionState }
  | { type: 'REMOVE_SERVER'; deskId: string; serverId: number }
  | { type: 'ADD_SERVER'; deskId: string; server: MCPServer }
  | { type: 'SET_GLOBAL_LISTENER'; listener: (() => void) | null }

const initialState: MCPServerState = {
  dataByDesk: {},
  isInitialized: false,
  globalEventListener: null
}

function mcpServerReducer(state: MCPServerState, action: MCPServerAction): MCPServerState {
  switch (action.type) {
    case 'INITIALIZE':
      return {
        ...state,
        isInitialized: true
      }

    case 'SET_DESK_LOADING': {
      const currentData = state.dataByDesk[action.deskId] || {
        servers: [],
        statuses: {},
        aggregatedStatus: { connected: false, toolsCount: 0, resourcesCount: 0, promptsCount: 0 },
        lastUpdated: 0,
        isLoading: true,
        error: null
      }
      
      return {
        ...state,
        dataByDesk: {
          ...state.dataByDesk,
          [action.deskId]: {
            ...currentData,
            isLoading: action.loading
          }
        }
      }
    }

    case 'SET_DESK_DATA':
      return {
        ...state,
        dataByDesk: {
          ...state.dataByDesk,
          [action.deskId]: {
            servers: action.servers,
            statuses: action.statuses,
            aggregatedStatus: action.aggregatedStatus,
            lastUpdated: Date.now(),
            isLoading: false,
            error: null
          }
        }
      }

    case 'SET_DESK_ERROR':
      return {
        ...state,
        dataByDesk: {
          ...state.dataByDesk,
          [action.deskId]: {
            ...(state.dataByDesk[action.deskId] || {
              servers: [],
              statuses: {},
              aggregatedStatus: { connected: false, toolsCount: 0, resourcesCount: 0, promptsCount: 0 },
              lastUpdated: 0,
              isLoading: false,
              error: null
            }),
            isLoading: false,
            error: action.error
          }
        }
      }

    case 'UPDATE_SERVER_STATUS': {
      const deskData = state.dataByDesk[action.deskId]
      if (!deskData) return state

      const updatedStatuses = {
        ...deskData.statuses,
        [action.serverId]: action.status
      }

      const connectedCount = Object.values(updatedStatuses).filter(s => s.status === 'Connected').length
      const totalTools = Object.values(updatedStatuses)
        .filter(s => s.status === 'Connected')
        .reduce((total, s) => total + (s.capabilities?.tools.length || 0), 0)
      const totalResources = Object.values(updatedStatuses)
        .filter(s => s.status === 'Connected')
        .reduce((total, s) => total + (s.capabilities?.resources.length || 0), 0)
      const totalPrompts = Object.values(updatedStatuses)
        .filter(s => s.status === 'Connected')
        .reduce((total, s) => total + (s.capabilities?.prompts.length || 0), 0)

      return {
        ...state,
        dataByDesk: {
          ...state.dataByDesk,
          [action.deskId]: {
            ...deskData,
            statuses: updatedStatuses,
            aggregatedStatus: {
              connected: connectedCount > 0,
              toolsCount: totalTools,
              resourcesCount: totalResources,
              promptsCount: totalPrompts
            },
            lastUpdated: Date.now()
          }
        }
      }
    }

    case 'REMOVE_SERVER': {
      const deskData = state.dataByDesk[action.deskId]
      if (!deskData) {
        console.log('❌ REMOVE_SERVER: No desk data for', action.deskId)
        return state
      }

      const updatedServers = deskData.servers.filter(server => server.id !== action.serverId)
      const updatedStatuses = { ...deskData.statuses }
      delete updatedStatuses[action.serverId.toString()]

      console.log('✅ REMOVE_SERVER: Removing server', action.serverId, 'from desk', action.deskId)
      return {
        ...state,
        dataByDesk: {
          ...state.dataByDesk,
          [action.deskId]: {
            ...deskData,
            servers: updatedServers,
            statuses: updatedStatuses,
            lastUpdated: Date.now()
          }
        }
      }
    }

    case 'ADD_SERVER': {
      const deskData = state.dataByDesk[action.deskId]
      if (!deskData) {
        console.log('❌ ADD_SERVER: No desk data for', action.deskId)
        return state
      }

      console.log('✅ ADD_SERVER: Adding server to desk', action.deskId)
      return {
        ...state,
        dataByDesk: {
          ...state.dataByDesk,
          [action.deskId]: {
            ...deskData,
            servers: [...deskData.servers, action.server],
            lastUpdated: Date.now()
          }
        }
      }
    }

    case 'SET_GLOBAL_LISTENER':
      return {
        ...state,
        globalEventListener: action.listener
      }

    default:
      return state
  }
}

interface MCPServerContextValue {
  state: MCPServerState
  loadDeskData: (deskId: string) => Promise<void>
  refreshDeskStatuses: (deskId: string) => Promise<void>
  addServer: (deskId: string, config: MCPServerConfig) => Promise<void>
  updateServer: (serverId: number, config: MCPServerConfig) => Promise<void>
  deleteServer: (deskId: string, serverId: number) => Promise<void>
  connectServer: (deskId: string, serverId: string) => Promise<void>
  disconnectServer: (deskId: string, serverId: string) => Promise<void>
  autoConnectDeskServers: (deskId: string) => Promise<void>
  getDeskServers: (deskId: string) => MCPServer[]
  getDeskStatuses: (deskId: string) => Record<string, ServerConnectionState>
  getDeskAggregatedStatus: (deskId: string) => ConnectionInfo
  getTotalToolsCount: (deskId: string) => number
  getConnectedServersCount: (deskId: string) => number
  getConnectedServerNames: (deskId: string) => string[]
  isDeskLoading: (deskId: string) => boolean
  getDeskError: (deskId: string) => string | null
}

const MCPServerContext = createContext<MCPServerContextValue | null>(null)

interface MCPServerProviderProps {
  children: ReactNode
}

export function MCPServerProvider({ children }: MCPServerProviderProps) {
  const [state, dispatch] = useReducer(mcpServerReducer, initialState)

  const loadDeskData = useCallback(async (deskId: string) => {
    dispatch({ type: 'SET_DESK_LOADING', deskId, loading: true })
    
    try {
      const [servers, statuses, aggregatedStatus] = await Promise.all([
        mcpListServers(deskId),
        mcpGetAllServerStatuses(deskId),
        mcpGetStatus(deskId)
      ])
      
      dispatch({
        type: 'SET_DESK_DATA',
        deskId,
        servers,
        statuses,
        aggregatedStatus
      })
    } catch (error) {
      console.error('Failed to load desk MCP data:', error)
      dispatch({
        type: 'SET_DESK_ERROR',
        deskId,
        error: error instanceof Error ? error.message : 'Failed to load MCP data'
      })
    }
  }, [])

  const refreshDeskStatuses = useCallback(async (deskId: string) => {
    try {
      const [statuses, aggregatedStatus] = await Promise.all([
        mcpGetAllServerStatuses(deskId),
        mcpGetStatus(deskId)
      ])

      console.log('🟢 MCPServerContext: All MCP Server Status:', statuses)
      
      const deskData = state.dataByDesk[deskId]
      if (deskData) {
        dispatch({
          type: 'SET_DESK_DATA',
          deskId,
          servers: deskData.servers,
          statuses,
          aggregatedStatus
        })
      }
    } catch (error) {
      console.error('Failed to refresh desk MCP data:', error)
    }
  }, [state.dataByDesk])

  const addServerAction = useCallback(async (deskId: string, config: MCPServerConfig) => {
    console.log('🟢 MCPServerContext.addServerAction called for desk:', deskId, 'config:', config)
    console.log('🟢 MCPServerContext: Current state before add:', state.dataByDesk[deskId])
    try {
      const newServer = await mcpAddServer(deskId, config)
      console.log('🟢 MCPServerContext: Server created in DB:', newServer)
      console.log('🟢 MCPServerContext: Loading fresh desk data...')
      await loadDeskData(deskId)
      console.log('🟢 MCPServerContext: Desk data loaded, new state:', state.dataByDesk[deskId])

      // Auto-connect the newly added server
      console.log('🔌 MCPServerContext: Auto-connecting newly added server:', newServer.id)
      await mcpConnectServer(deskId, newServer.id.toString())
      console.log('✅ MCPServerContext: Server auto-connected successfully')
    } catch (error) {
      console.error('❌ MCPServerContext: Failed to add MCP server:', error)
      throw error
    }
  }, [loadDeskData, state.dataByDesk])

  const updateServerAction = useCallback(async (serverId: number, config: MCPServerConfig) => {
    console.log('🟢 MCPServerContext.updateServerAction called for server:', serverId, 'config:', config)
    try {
      const updatedServer = await mcpUpdateServer(serverId, config)
      console.log('🟢 MCPServerContext: Server updated in DB:', updatedServer)
      console.log('🟢 MCPServerContext: Loading fresh desk data...')
      // Find which desk this server belongs to
      for (const [deskId, deskData] of Object.entries(state.dataByDesk)) {
        if (deskData.servers.some(s => s.id === serverId)) {
          await loadDeskData(deskId)
          break
        }
      }
    } catch (error) {
      console.error('❌ MCPServerContext: Failed to update MCP server:', error)
      throw error
    }
  }, [loadDeskData, state.dataByDesk])

  const deleteServerAction = useCallback(async (deskId: string, serverId: number) => {
    try {
      await mcpDeleteServer(serverId, deskId)
      dispatch({ type: 'REMOVE_SERVER', deskId, serverId })
      await loadDeskData(deskId)
    } catch (error) {
      console.error('Failed to delete MCP server:', error)
      throw error
    }
  }, [loadDeskData])

  const connectServerAction = useCallback(async (deskId: string, serverId: string) => {
    try {
      await mcpConnectServer(deskId, serverId)
      await refreshDeskStatuses(deskId)
    } catch (error) {
      console.error('Failed to connect MCP server:', error)
      throw error
    }
  }, [refreshDeskStatuses])

  const disconnectServerAction = useCallback(async (deskId: string, serverId: string) => {
    try {
      await mcpDisconnectServer(deskId, serverId)
      await refreshDeskStatuses(deskId)
    } catch (error) {
      console.error('Failed to disconnect MCP server:', error)
      throw error
    }
  }, [refreshDeskStatuses])

  const autoConnectDeskServersAction = useCallback(async (deskId: string) => {
    try {
      await mcpAutoConnectDeskServers(deskId)
      // Don't call refreshDeskStatuses here - let the events update the state
      // The backend will emit mcp_status_changed events with the tools when ready
    } catch (error) {
      console.error('Failed to auto-connect desk servers:', error)
      throw error
    }
  }, [])

  // Use ref to maintain stable callback references while accessing current state
  const dataByDeskRef = useRef(state.dataByDesk)
  dataByDeskRef.current = state.dataByDesk

  const getDeskServers = useCallback((deskId: string): MCPServer[] => {
    return dataByDeskRef.current[deskId]?.servers || []
  }, [])

  const getDeskStatuses = useCallback((deskId: string): Record<string, ServerConnectionState> => {
    return dataByDeskRef.current[deskId]?.statuses || {}
  }, [])

  const getDeskAggregatedStatus = useCallback((deskId: string): ConnectionInfo => {
    return dataByDeskRef.current[deskId]?.aggregatedStatus || {
      connected: false,
      toolsCount: 0,
      resourcesCount: 0,
      promptsCount: 0
    }
  }, [])

  const getTotalToolsCount = useCallback((deskId: string): number => {
    return dataByDeskRef.current[deskId]?.aggregatedStatus.toolsCount || 0
  }, [])

  const getConnectedServersCount = useCallback((deskId: string): number => {
    const statuses = dataByDeskRef.current[deskId]?.statuses || {}
    return Object.values(statuses).filter(status => status.status === 'Connected').length
  }, [])

  const getConnectedServerNames = useCallback((deskId: string): string[] => {
    const deskData = dataByDeskRef.current[deskId]
    if (!deskData) return []

    return deskData.servers
      .filter(server => deskData.statuses[server.id.toString()]?.status === 'Connected')
      .map(server => server.name)
  }, [])

  const isDeskLoading = useCallback((deskId: string): boolean => {
    return dataByDeskRef.current[deskId]?.isLoading || false
  }, [])

  const getDeskError = useCallback((deskId: string): string | null => {
    return dataByDeskRef.current[deskId]?.error || null
  }, [])

  useEffect(() => {
    if (!state.isInitialized) {
      dispatch({ type: 'INITIALIZE' })
      
      const setupGlobalEventListener = async () => {
        try {
          const unlisten = await listen<{
            desk_id: string
            server_id: string
            server_name: string
            status: string
            tools?: Array<{ name: string; description?: string; inputSchema: any }>
            resources?: Array<{ name: string; description?: string; uri: string; mimeType?: string }>
            prompts?: Array<{ name: string; description?: string; arguments: any[] }>
            error?: string
          }>('mcp_status_changed', (event) => {
            const { desk_id, server_id, status, tools, resources, prompts, error } = event.payload
            
            dispatch({
              type: 'UPDATE_SERVER_STATUS',
              deskId: desk_id,
              serverId: server_id,
              status: {
                server_id,
                status: status as ServerConnectionState['status'],
                error,
                capabilities: status === 'Connected' && (tools || resources || prompts) ? {
                  tools: tools || [],
                  resources: resources || [],
                  prompts: prompts || []
                } : undefined
              }
            })
          })
          
          dispatch({ type: 'SET_GLOBAL_LISTENER', listener: unlisten })
        } catch (error) {
          console.error('Failed to set up global MCP event listener:', error)
        }
      }
      
      setupGlobalEventListener()
    }
    
    return () => {
      if (state.globalEventListener) {
        state.globalEventListener()
      }
    }
  }, [state.isInitialized, state.globalEventListener])

  const contextValue: MCPServerContextValue = {
    state,
    loadDeskData,
    refreshDeskStatuses,
    addServer: addServerAction,
    updateServer: updateServerAction,
    deleteServer: deleteServerAction,
    connectServer: connectServerAction,
    disconnectServer: disconnectServerAction,
    autoConnectDeskServers: autoConnectDeskServersAction,
    getDeskServers,
    getDeskStatuses,
    getDeskAggregatedStatus,
    getTotalToolsCount,
    getConnectedServersCount,
    getConnectedServerNames,
    isDeskLoading,
    getDeskError
  }

  return (
    <MCPServerContext.Provider value={contextValue}>
      {children}
    </MCPServerContext.Provider>
  )
}

export function useMCPServerContext(): MCPServerContextValue {
  const context = useContext(MCPServerContext)
  if (!context) {
    throw new Error('useMCPServerContext must be used within an MCPServerProvider')
  }
  return context
}