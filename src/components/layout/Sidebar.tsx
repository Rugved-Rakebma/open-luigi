import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog'
import { UserMenu } from './UserMenu'
import { NormalNavigation } from './NormalNavigation'
import { SettingsNavigation } from './SettingsNavigation'
import { AppLogo } from '@/components/ui/app-logo'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { getConversationsForDesk } from '@/lib/api'
import { useDesk } from '@/contexts/DeskContext'
import type { NavigationScreen } from './MainLayout'
import type { ConversationUpdatedEvent } from '@/lib/interaction-types'

interface Conversation {
  id: number
  title: string
  deskId: string
  createdAt: string
  messageCount: number
}

interface SidebarProps {
  deskId: string
  isHelpDesk: boolean
  collapsed: boolean
  onToggleCollapse: () => void
  onNewChat: () => void
  onSelectConversation: (id: number) => void
  onDeleteConversation: (id: number) => void
  onNavigateToScreen: (screen: NavigationScreen) => void
  currentConversationId: number | null
  currentScreen: NavigationScreen
  onDeskChange?: (desk: any) => void
  onOpenSettings?: () => void
  onOpenDeskCreation?: () => void
  onLogout?: () => void
}

export function Sidebar({
  deskId,
  isHelpDesk,
  collapsed,
  onToggleCollapse,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onNavigateToScreen,
  currentConversationId,
  currentScreen,
  onDeskChange,
  onOpenDeskCreation,
  onLogout
}: SidebarProps) {
  const { state: deskState } = useDesk()
  const currentDesk = deskState.desks.find(d => d.id === deskId)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [conversationToDelete, setConversationToDelete] = useState<Conversation | null>(null)
  const [hoveredConversation, setHoveredConversation] = useState<number | null>(null)

  useEffect(() => {
    loadConversations()
  }, [deskId])

  // Listen for conversation updates
  useEffect(() => {
    let unlisten: (() => void) | undefined

    const setupListener = async () => {
      unlisten = await listen<ConversationUpdatedEvent>('conversation-updated', (event) => {
        setConversations(prev => 
          prev.map(conv => 
            conv.id === event.payload.conversationId 
              ? { ...conv, title: event.payload.title }
              : conv
          )
        )
      })
    }

    setupListener()

    return () => {
      if (unlisten) unlisten()
    }
  }, [])

  const loadConversations = async () => {
    try {
      const convs = await getConversationsForDesk(deskId)
      setConversations(convs)
    } catch (error) {
      console.error('Failed to load conversations for desk:', deskId, error)
    }
  }

  const handleDeleteClick = (e: React.MouseEvent, conversation: Conversation) => {
    e.stopPropagation()
    setConversationToDelete(conversation)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (!conversationToDelete) return
    
    try {
      await invoke('delete_conversation', {
        id: conversationToDelete.id  // Backend expects 'id', not 'conversationId'
      })
      onDeleteConversation(conversationToDelete.id)
      await loadConversations()
    } catch (error) {
      console.error('Failed to delete conversation:', error)
    } finally {
      setDeleteDialogOpen(false)
      setConversationToDelete(null)
    }
  }

  return (
    <>
      <div 
        className={cn(
          "flex flex-col h-full transition-all duration-300",
          collapsed ? "w-16" : "w-[280px]"
        )}
        style={{ backgroundColor: 'var(--color-sidebar-background)' }}
      >
        {/* Header with Logo - Always visible */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <AppLogo width={28} height={28} className="text-primary" />
              {!collapsed && <span className="font-normal text-lg text-foreground">Open Luigi</span>}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              className="h-8 w-8"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Middle content - Clean swap between navigation components */}
        <div className="flex-1 overflow-hidden">
          {currentScreen === 'settings' ? (
            <SettingsNavigation collapsed={collapsed} />
          ) : (
            <NormalNavigation
              deskId={deskId}
              isHelpDesk={isHelpDesk}
              collapsed={collapsed}
              currentScreen={currentScreen}
              currentConversationId={currentConversationId}
              conversations={conversations}
              currentDesk={currentDesk}
              hoveredConversation={hoveredConversation}
              onNewChat={onNewChat}
              onNavigateToScreen={onNavigateToScreen}
              onSelectConversation={onSelectConversation}
              onDeleteClick={handleDeleteClick}
              onDeskChange={onDeskChange}
              onOpenDeskCreation={onOpenDeskCreation}
              setHoveredConversation={setHoveredConversation}
            />
          )}
        </div>

        {/* Bottom Section - Only UserMenu */}
        <div className="mt-auto px-4 py-2">
          {onLogout && (
            <UserMenu
              collapsed={collapsed}
              currentScreen={currentScreen}
              onLogout={onLogout}
              onNavigateToScreen={onNavigateToScreen}
            />
          )}
        </div>

        {/* Delete Confirmation Dialog */}
        <ConfirmationDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          title="Delete Conversation"
          description={`Are you sure you want to delete "${conversationToDelete?.title}"? This action cannot be undone and will permanently delete all messages in this conversation.`}
          confirmLabel="Delete"
          variant="destructive"
          onConfirm={handleConfirmDelete}
        />
      </div>
    </>
  )
}