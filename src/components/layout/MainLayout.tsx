import { useState, useEffect, useRef } from 'react'
import { Sidebar } from './Sidebar'
import { ChatInterface } from '@/components/chat/ChatInterface'
import { ChatsScreen } from './ChatsScreen'
import { PromptsScreen } from './PromptsScreen'
import { ResourcesScreen } from './ResourcesScreen'
import { DeskConfigureScreen } from './DeskConfigureScreen'
import { Settings } from './Settings'
import { LoadingScreen } from '@/components/ui/LoadingScreen'
import { createConversationForDesk, getConversationsForDesk } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useDesk } from '@/contexts/DeskContext'

export type NavigationScreen = 'chat' | 'chats' | 'prompts' | 'resources' | 'customize' | 'settings'

interface MainLayoutProps {
  deskId: string
  onDeskChange?: (desk: any) => void
  onOpenSettings?: () => void
  onOpenDeskCreation?: () => void
  onLogout?: () => void
}

export function MainLayout({ deskId, onDeskChange, onOpenSettings, onOpenDeskCreation, onLogout }: MainLayoutProps) {
  const { state: authState } = useAuth()
  const { state: deskState } = useDesk()

  // Check if this is the Help Desk
  const isHelpDesk = deskState.desks.find(d => d.id === deskId)?.name === 'Help Desk'

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [currentScreen, setCurrentScreen] = useState<NavigationScreen>('chat')  // All desks start with chat
  const [currentConversationId, setCurrentConversationId] = useState<number | null>(null)
  const [conversationRefreshKey, setConversationRefreshKey] = useState(0)
  
  // Initialize desk when auth is ready
  useEffect(() => {
    const initializeDesk = async () => {
      const startTime = Date.now()
      console.log('🔄 [MAINLAYOUT] useEffect triggered at:', new Date().toISOString(), {
        authState: {
          isInitialized: authState.isInitialized,
          isAuthenticated: authState.isAuthenticated,
          isLoading: authState.isLoading,
          hasUser: !!authState.user
        },
        currentConversationId,
        deskId
      })

      // Wait for authentication to be initialized and confirmed
      if (!authState.isInitialized || !authState.isAuthenticated) {
        console.log('⏸️ [MAINLAYOUT] Skipping conversation load - waiting for authentication...', {
          isInitialized: authState.isInitialized,
          isAuthenticated: authState.isAuthenticated,
          reason: !authState.isInitialized ? 'auth not initialized' : 'not authenticated'
        })
        return
      }

      // Check if this desk needs a chat when starting on 'chat' screen
      try {
        const conversations = await getConversationsForDesk(deskId)

        // All desks start with 'chat' screen and need a conversation
        if (currentScreen === 'chat' && !currentConversationId) {
          console.log('🚀 [MAINLAYOUT] Desk opened in chat mode, creating or reusing conversation', {
            isHelpDesk,
            hasExistingChats: conversations.length > 0,
            deskId
          })
          handleNewChat() // This already checks for existing empty "New Chat"
        }
      } catch (error) {
        console.error('Failed to check conversations:', error)
      }

      // Log desk initialization - conversations will be loaded by individual screens as needed
      console.log('✅ [MAINLAYOUT] MainLayout initialized for desk:', {
        deskId,
        currentScreen: 'chats',
        currentConversationId: null,
        timing: (Date.now() - startTime) + 'ms since useEffect start',
        note: 'Starting with ChatsScreen - no conversation auto-selected'
      })
    }

    initializeDesk()
  }, [authState.isInitialized, authState.isAuthenticated, deskId])

  // Add debouncing to prevent rapid conversation creation
  const isCreatingRef = useRef(false)
  
  const handleNewChat = async () => {
    // Prevent multiple simultaneous creates
    if (isCreatingRef.current) {
      console.log('⏸️ [MAINLAYOUT] Skipping duplicate chat creation - already in progress')
      return
    }

    isCreatingRef.current = true

    try {
      // Check for existing empty "New Chat"
      const conversations = await getConversationsForDesk(deskId)
      const emptyChat = conversations.find(
        c => c.title === 'New Chat' && c.messageCount === 0
      )

      if (emptyChat) {
        // Reuse existing empty chat
        console.log('♻️ [MAINLAYOUT] Reusing existing empty chat:', emptyChat.id)
        setCurrentConversationId(emptyChat.id)
        setCurrentScreen('chat')
      } else {
        // Create new conversation
        const newConversation = await createConversationForDesk(deskId)
        setCurrentConversationId(newConversation.id)
        setCurrentScreen('chat')
        setConversationRefreshKey(prev => prev + 1) // Refresh sidebar to show new conversation
      }
    } catch (error) {
      console.error('Failed to create new conversation for desk:', deskId, error)
      // Fallback to null to start a new conversation anyway
      setCurrentConversationId(null)
      setCurrentScreen('chat') // Still switch to chat screen
    } finally {
      // Reset after 300ms debounce period
      setTimeout(() => {
        isCreatingRef.current = false
      }, 300)
    }
  }

  const handleSelectConversation = (conversationId: number) => {
    setCurrentConversationId(conversationId)
    setCurrentScreen('chat') // Switch to chat view when selecting a conversation
  }

  const handleNavigateToScreen = (screen: NavigationScreen) => {
    setCurrentScreen(screen)
  }

  const handleDeleteConversation = (conversationId: number) => {
    // If the deleted conversation is the current one, reset to null and go to chats screen
    if (currentConversationId === conversationId) {
      setCurrentConversationId(null)
      setCurrentScreen('chats')
    }
    // Trigger a refresh of conversation lists by updating the key
    setConversationRefreshKey(prev => prev + 1)
  }

  const renderMainContent = () => {
    switch (currentScreen) {
      case 'chats':
        return (
          <ChatsScreen
            key={`chats-${conversationRefreshKey}`}
            deskId={deskId}
            onSelectConversation={handleSelectConversation}
            currentConversationId={currentConversationId}
            onNewChat={handleNewChat}
          />
        )
      case 'prompts':
        return <PromptsScreen deskId={deskId} />
      case 'resources':
        return <ResourcesScreen deskId={deskId} isActive={currentScreen === 'resources'} />
      case 'customize':
        // Help Desk cannot be configured - redirect to chats
        if (isHelpDesk) {
          setCurrentScreen('chats')
          return null
        }
        return <DeskConfigureScreen deskId={deskId} />
      case 'settings':
        return <Settings onClose={() => setCurrentScreen('chats')} />
      case 'chat':
        // Only render ChatInterface when we have a valid conversation ID
        // This prevents MessageStreamManager from being created with null/0 ID
        if (currentConversationId) {
          return (
            <ChatInterface
              deskId={deskId}
              conversationId={currentConversationId}
            />
          )
        }
        // Show placeholder while waiting for conversation creation
        return <LoadingScreen text="Creating new conversation..." />
    }
  }

  return (
    <div className="flex h-full bg-background">
      <Sidebar
        key={`sidebar-${conversationRefreshKey}`}
        deskId={deskId}
        isHelpDesk={isHelpDesk}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onNavigateToScreen={handleNavigateToScreen}
        currentConversationId={currentConversationId}
        currentScreen={currentScreen}
        onDeskChange={onDeskChange}
        onOpenSettings={onOpenSettings}
        onOpenDeskCreation={onOpenDeskCreation}
        onLogout={onLogout}
      />
      <main className="flex-1 bg-muted/10">
        {renderMainContent()}
      </main>
    </div>
  )
}