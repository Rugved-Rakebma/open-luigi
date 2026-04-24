import { createContext, useContext, useState, useCallback, useEffect, useMemo, ReactNode } from 'react'
import { invoke } from '@tauri-apps/api/core'

export interface User {
  id: number
  email: string
  name: string
  displayName?: string
  avatarUrl?: string
  onboardingCompleted: boolean
}

export interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
}

interface AuthContextType {
  state: AuthState
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false,
    isLoading: true,
    isInitialized: false
  })

  // Initialize local user on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        console.log('🔐 [AUTH] Initializing local user...')

        // In open source mode, we always have a local user
        const user = await invoke<User>('ensure_local_user')

        console.log('✅ [AUTH] Local user initialized:', user.name)

        setAuthState({
          user,
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true
        })
      } catch (error) {
        console.error('❌ [AUTH] Failed to initialize local user:', error)
        // Even on error, mark as initialized so the app can proceed
        setAuthState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          isInitialized: true
        })
      }
    }

    initializeAuth()
  }, [])

  // Logout - no-op stub for interface compatibility
  const logout = useCallback(async () => {
    console.log('🔐 [AUTH] Logout called (no-op in open source mode)')
    try {
      await invoke('logout')
    } catch (error) {
      console.warn('Logout command failed:', error)
    }
    // Don't actually clear the auth state since we always have a local user
    // Just re-initialize if needed
  }, [])

  const contextValue = useMemo<AuthContextType>(() => ({
    state: authState,
    logout
  }), [authState, logout])

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}
