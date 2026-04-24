import { createContext, useContext, useReducer, useEffect, useCallback, ReactNode } from 'react'
import { Desk, DeskState } from '@/lib/desk-types'
import { getDesks, logDeskSwitch, deleteDesk as apiDeleteDesk } from '@/lib/api'
import { useMCPServerContext } from './MCPServerContext'
import { listen } from '@tauri-apps/api/event'
interface DeskContextType {
  state: DeskState
  selectDesk: (desk: Desk) => void
  toggleExpanded: () => void
  nextDesk: () => void
  previousDesk: () => void
  refreshDesks: () => Promise<void>
  deleteDesk: (deskId: string) => Promise<void>
}

const DeskContext = createContext<DeskContextType | undefined>(undefined)

type DeskAction = 
  | { type: 'SELECT_DESK'; payload: Desk }
  | { type: 'TOGGLE_EXPANDED' }
  | { type: 'SET_EXPANDED'; payload: boolean }
  | { type: 'NEXT_DESK' }
  | { type: 'PREVIOUS_DESK' }
  | { type: 'LOAD_DESKS'; payload: Desk[] }
  | { type: 'LOAD_STATE'; payload: DeskState }
  | { type: 'UPDATE_DESK'; payload: Desk }

const deskReducer = (state: DeskState, action: DeskAction): DeskState => {
  switch (action.type) {
    case 'SELECT_DESK':
      return {
        ...state,
        activeDesk: action.payload
      }
    case 'TOGGLE_EXPANDED':
      return {
        ...state,
        isExpanded: !state.isExpanded
      }
    case 'SET_EXPANDED':
      return {
        ...state,
        isExpanded: action.payload
      }
    case 'NEXT_DESK':
      if (!state.activeDesk) return state
      const currentIndex = state.desks.findIndex(desk => desk.id === state.activeDesk!.id)
      const nextIndex = (currentIndex + 1) % state.desks.length
      return {
        ...state,
        activeDesk: state.desks[nextIndex]
      }
    case 'PREVIOUS_DESK':
      if (!state.activeDesk) return state
      const currentIdx = state.desks.findIndex(desk => desk.id === state.activeDesk!.id)
      const prevIndex = currentIdx === 0 ? state.desks.length - 1 : currentIdx - 1
      return {
        ...state,
        activeDesk: state.desks[prevIndex]
      }
    case 'LOAD_DESKS':
      const firstDesk = action.payload[0] || null
      const selectedDesk = state.activeDesk || firstDesk
      return {
        ...state,
        desks: action.payload,
        activeDesk: selectedDesk,
        // Start collapsed if we have a desk selected, expanded if no desk (first-time user)
        isExpanded: !selectedDesk
      }
    case 'LOAD_STATE':
      return action.payload
    case 'UPDATE_DESK':
      const updatedDesk = action.payload
      const updatedDesks = state.desks.map(desk => 
        desk.id === updatedDesk.id ? updatedDesk : desk
      )
      
      // If the updated desk is the active desk, update it too
      const updatedActiveDesk = state.activeDesk?.id === updatedDesk.id 
        ? updatedDesk 
        : state.activeDesk
      
      return {
        ...state,
        desks: updatedDesks,
        activeDesk: updatedActiveDesk
      }
    default:
      return state
  }
}

const initialState: DeskState = {
  activeDesk: null,
  isExpanded: false, // Start collapsed by default, will be overridden based on activeDesk
  desks: []
}

const STORAGE_KEY = 'open-luigi-state'

interface DeskProviderProps {
  children: ReactNode
}

export function DeskProvider({ children }: DeskProviderProps) {
  const [state, dispatch] = useReducer(deskReducer, initialState)
  const { loadDeskData, autoConnectDeskServers } = useMCPServerContext()

  const loadDesks = async () => {
    try {
      console.log('🔄 [DeskContext] Loading desks...')
      const desks = await getDesks()
      console.log('📚 [DeskContext] Loaded desks:', desks)
      dispatch({ type: 'LOAD_DESKS', payload: desks })
      
      // Then try to load saved state from localStorage (only on initial load)
      if (state.desks.length === 0) {
        const savedState = localStorage.getItem(STORAGE_KEY)
        if (savedState) {
          try {
            const parsedState = JSON.parse(savedState)
            // Validate that the saved activeDesk still exists in loaded desks
            const validActiveDesk = parsedState.activeDesk && 
              desks.find(desk => desk.id === parsedState.activeDesk.id)
            
            dispatch({ 
              type: 'LOAD_STATE', 
              payload: { 
                ...parsedState, 
                desks, // Use fresh desks from database
                activeDesk: validActiveDesk || desks[0] || null,
                // Start collapsed if we have a desk, expanded if no desk (first-time user)
                isExpanded: !(validActiveDesk || desks[0])
              } 
            })
          } catch (error) {
            console.error('Failed to load desk state from localStorage:', error)
          }
        }
      }
    } catch (error) {
      console.error('Failed to load desks from database:', error)
    }
  }

  const refreshDesks = useCallback(async () => {
    await loadDesks()
  }, [])

  // Load desks from database on mount
  useEffect(() => {
    loadDesks()
  }, [])

  // Save state to localStorage (but only if we have desks loaded)
  useEffect(() => {
    if (state.desks.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    }
  }, [state])


  // Auto-connect MCP servers and load data when desk changes
  useEffect(() => {
    if (state.activeDesk) {
      const autoConnect = async () => {
        try {
          // Log desk switch with divider
          await logDeskSwitch(state.activeDesk!.name, state.activeDesk!.id)
          
          // Load MCP server data for this desk into centralized store
          await loadDeskData(state.activeDesk!.id)
          
          // Auto-connect MCP servers for this desk using context action
          await autoConnectDeskServers(state.activeDesk!.id)
          console.log('Auto-connection completed for desk:', state.activeDesk!.name)
        } catch (error) {
          console.error('Auto-connection failed:', error)
          // Don't throw error to avoid breaking desk switching
        }
      }
      
      autoConnect()
    }
  }, [state.activeDesk, loadDeskData])

  // Listen for desk-updated events
  useEffect(() => {
    const unsubscribe = listen<Desk>('desk-updated', (event) => {
      console.log('Received desk-updated event:', event.payload)
      dispatch({ type: 'UPDATE_DESK', payload: event.payload })
    })

    return () => {
      unsubscribe.then(fn => fn())
    }
  }, [])

  const selectDesk = useCallback((desk: Desk) => {
    dispatch({ type: 'SELECT_DESK', payload: desk })
  }, [])

  const toggleExpanded = useCallback(() => {
    dispatch({ type: 'TOGGLE_EXPANDED' })
  }, [])

  const nextDesk = useCallback(() => {
    dispatch({ type: 'NEXT_DESK' })
  }, [])

  const previousDesk = useCallback(() => {
    dispatch({ type: 'PREVIOUS_DESK' })
  }, [])

  const deleteDesk = useCallback(async (deskId: string) => {
    // Call backend to delete desk
    await apiDeleteDesk(deskId)

    // Get updated desk list
    const updatedDesks = await getDesks()

    // If deleted desk was active, select a different desk
    if (state.activeDesk?.id === deskId) {
      // Select first remaining desk after refresh
      if (updatedDesks.length > 0) {
        dispatch({ type: 'SELECT_DESK', payload: updatedDesks[0] })
      }
    }

    // Refresh desk list
    await refreshDesks()
  }, [state.activeDesk, refreshDesks])

  return (
    <DeskContext.Provider
      value={{
        state,
        selectDesk,
        toggleExpanded,
        nextDesk,
        previousDesk,
        refreshDesks,
        deleteDesk
      }}
    >
      {children}
    </DeskContext.Provider>
  )
}

export function useDesk() {
  const context = useContext(DeskContext)
  if (context === undefined) {
    throw new Error('useDesk must be used within a DeskProvider')
  }
  return context
}

export function useDesks() {
  const context = useContext(DeskContext)
  if (context === undefined) {
    throw new Error('useDesks must be used within a DeskProvider')
  }
  return {
    desks: context.state.desks,
    refreshDesks: context.refreshDesks
  }
}