import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { DeskSelector } from './DeskSelector'
import {
  MessageSquare,
  X,
  MessageCircle,
  BookOpen,
  Plus,
  SlidersHorizontal
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useMCPServerData } from '@/hooks/useMCPServers'
import type { NavigationScreen } from './MainLayout'
import type { Desk, Conversation } from '@/lib/desk-types'

interface NormalNavigationProps {
  deskId: string
  isHelpDesk: boolean
  collapsed: boolean
  currentScreen: NavigationScreen
  currentConversationId: number | null
  conversations: Conversation[]
  currentDesk: Desk | undefined
  hoveredConversation: number | null
  // Callbacks
  onNewChat: () => void
  onNavigateToScreen: (screen: NavigationScreen) => void
  onSelectConversation: (id: number) => void
  onDeleteClick: (e: React.MouseEvent, conv: Conversation) => void
  onDeskChange?: (desk: any) => void
  onOpenDeskCreation?: () => void
  setHoveredConversation: (id: number | null) => void
}

export function NormalNavigation({
  deskId,
  isHelpDesk,
  collapsed,
  currentScreen,
  currentConversationId,
  conversations,
  currentDesk,
  hoveredConversation,
  onNewChat,
  onNavigateToScreen,
  onSelectConversation,
  onDeleteClick,
  onDeskChange,
  onOpenDeskCreation,
  setHoveredConversation
}: NormalNavigationProps) {
  // Smart date formatting
  const getSmartDate = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) > 1 ? 's' : ''} ago`

    // Format as date for older conversations
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top Section - Fixed */}
      <div>
        {/* Desk Selector - Only show when expanded */}
        {!collapsed && onDeskChange && (
          <div className="px-4">
            <DeskSelector
              currentDesk={currentDesk || null}
              onDeskChange={onDeskChange}
            />
          </div>
        )}

        {/* Add Workspace Button - Only show when expanded */}
        {!collapsed && onOpenDeskCreation && (
          <div className="px-4 mt-2 flex justify-end">
            <button
              onClick={onOpenDeskCreation}
              className="flex items-center gap-2 text-xs text-muted-foreground/80 hover:text-foreground px-2 py-1 rounded transition-colors hover:bg-muted/30 font-medium"
            >
              <span>Add Workspace</span>
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Main Navigation Sections */}
        <div className="px-4 space-y-1 mt-6">
        {/* New Chat Button */}
        <Button
          onClick={onNewChat}
          variant="ghost"
          className={cn(
            "w-full h-auto py-2.5 hover:bg-transparent",
            collapsed ? "justify-center px-2" : "justify-start",
            "text-sm font-normal"
          )}
        >
          <div className="bg-primary rounded-md p-1">
            <Plus className="h-3.5 w-3.5 text-primary-foreground flex-shrink-0" />
          </div>
          {!collapsed && <span className="ml-3 text-primary">New Chat</span>}
        </Button>
        
        {/* Chats Section */}
        <Button
          variant={currentScreen === 'chats' ? "secondary" : "ghost"}
          className={cn(
            "w-full h-auto py-2.5",
            collapsed ? "justify-center px-2" : "justify-start",
            "text-sm font-normal",
            currentScreen === 'chats' ? "text-foreground" : "text-foreground/80 hover:text-foreground"
          )}
          onClick={() => onNavigateToScreen('chats')}
        >
          <MessageSquare className="h-4 w-4 flex-shrink-0" />
          {!collapsed && <span className="ml-3">Chats</span>}
        </Button>
        
        {/* Prompts Section */}
        <Button
          variant={currentScreen === 'prompts' ? "secondary" : "ghost"}
          className={cn(
            "w-full h-auto py-2.5",
            collapsed ? "justify-center px-2" : "justify-start",
            "text-sm font-normal",
            currentScreen === 'prompts' ? "text-foreground" : "text-foreground/80 hover:text-foreground"
          )}
          onClick={() => onNavigateToScreen('prompts')}
        >
          <MessageCircle className="h-4 w-4 flex-shrink-0" />
          {!collapsed && <span className="ml-3">Prompts</span>}
        </Button>

        {/* Resources Section */}
        <Button
          variant={currentScreen === 'resources' ? "secondary" : "ghost"}
          className={cn(
            "w-full h-auto py-2.5",
            collapsed ? "justify-center px-2" : "justify-start",
            "text-sm font-normal",
            currentScreen === 'resources' ? "text-foreground" : "text-foreground/80 hover:text-foreground"
          )}
          onClick={() => onNavigateToScreen('resources')}
        >
          <BookOpen className="h-4 w-4 flex-shrink-0" />
          {!collapsed && <span className="ml-3">Resources</span>}
        </Button>

        {/* Configure Section - Hidden for Help Desk */}
        {!isHelpDesk && (
          <Button
            variant={currentScreen === 'customize' ? "secondary" : "ghost"}
            className={cn(
              "w-full h-auto py-2.5",
              collapsed ? "justify-center px-2" : "justify-start",
              "text-sm font-normal",
              currentScreen === 'customize' ? "text-foreground" : "text-foreground/80 hover:text-foreground"
            )}
            onClick={() => onNavigateToScreen('customize')}
          >
            <SlidersHorizontal className="h-4 w-4 flex-shrink-0" />
            {!collapsed && <span className="ml-3">Configure</span>}
          </Button>
        )}
      </div>
      </div>

      {/* Middle Section - Fills remaining space */}
      {/* Recent Chats Section - Only show when expanded */}
      {!collapsed && (
        <div className="flex-1 overflow-hidden mt-8 min-h-0">
          <div className="px-4 pb-3">
            <h2 className="text-xs font-normal text-muted-foreground/60 uppercase tracking-wider">Recent chats</h2>
          </div>
          <ScrollArea className="h-full px-4">
            <div className="space-y-0.5 pb-4">
              <TooltipProvider delayDuration={300}>
                {conversations.map((conv) => (
                  <div
                    key={conv.id}
                    className="relative"
                    onMouseEnter={() => setHoveredConversation(conv.id)}
                    onMouseLeave={() => setHoveredConversation(null)}
                  >
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant={currentConversationId === conv.id ? "secondary" : "ghost"}
                          className={cn(
                            "w-full justify-start py-2 h-auto",
                            "text-sm font-normal",
                            currentConversationId === conv.id ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                          )}
                          onClick={() => onSelectConversation(conv.id)}
                        >
                          <div className="flex-1 text-left min-w-0">
                            <div className="truncate text-xs pr-8">{conv.title}</div>
                          </div>
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="bg-muted/50 border-border/50 backdrop-blur-sm p-2">
                        <div className="text-xs text-foreground/90">
                          {getSmartDate(conv.createdAt)}
                        </div>
                        <div className="text-xs text-muted-foreground/70">
                          {conv.messageCount} message{conv.messageCount !== 1 ? 's' : ''}
                        </div>
                      </TooltipContent>
                    </Tooltip>
                    {hoveredConversation === conv.id && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-5 w-5 opacity-60 hover:opacity-100"
                        onClick={(e) => onDeleteClick(e, conv)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                ))}
              </TooltipProvider>
            </div>
          </ScrollArea>
        </div>
      )}

      {/* Bottom Section - Server Status (no CTA) */}
      {!collapsed && (
        <div className="mt-auto">
          <ServerStatusLine deskId={deskId} />
        </div>
      )}
    </div>
  )
}

// Server status line component - shows connected servers only, no Add CTA
function ServerStatusLine({ deskId }: { deskId: string }) {
  const { servers = [], statuses = {} } = useMCPServerData(deskId)

  // Don't show anything if no servers
  if (servers.length === 0) {
    return null
  }

  const getStatusPill = (status: any) => {
    if (!status || status.status === 'Disconnected') {
      return { text: 'disconnected', className: 'bg-red-500/10 text-red-500' }
    }
    if (status.status === 'Connected') {
      return { text: 'connected', className: 'bg-green-500/10 text-green-500' }
    }
    if (status.status === 'Connecting') {
      return { text: 'connecting', className: 'bg-yellow-500/10 text-yellow-500' }
    }
    return { text: 'error', className: 'bg-red-500/10 text-red-500' }
  }

  return (
    <div className="px-4 mt-3 space-y-1.5">
      {servers.map((server) => {
        const status = statuses[server.id.toString()]
        const toolCount = status?.capabilities?.tools?.length || 0
        const statusPill = getStatusPill(status)

        return (
          <div
            key={server.id}
            className="flex items-center gap-2 text-xs -mx-2 px-2 py-1"
          >
            <span className={`px-1.5 py-0.5 rounded text-[10px] font-normal ${statusPill.className}`}>
              {statusPill.text}
            </span>
            <span className="text-foreground/70 text-[11px]">
              {server.name.toLowerCase()}
            </span>
            {status?.status === 'Connected' && (
              <span className="text-muted-foreground ml-auto text-[10px]">
                {toolCount} tools
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}