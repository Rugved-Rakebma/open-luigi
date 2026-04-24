import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Search, Plus } from 'lucide-react'
// import { format } from ...
import { getConversationsForDesk } from '@/lib/api'
import { ScreenHeader } from './ScreenHeader'

interface Conversation {
  id: number
  title: string
  deskId: string
  createdAt: string
  messageCount: number
}

interface ChatsScreenProps {
  deskId: string
  onSelectConversation: (id: number) => void
  currentConversationId: number | null
  onNewChat?: () => void
}

export function ChatsScreen({ deskId, onSelectConversation, currentConversationId, onNewChat }: ChatsScreenProps) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    loadConversations()
  }, [deskId])

  const loadConversations = async () => {
    try {
      const convs = await getConversationsForDesk(deskId)
      setConversations(convs)
    } catch (error) {
      console.error('Failed to load conversations for desk:', deskId, error)
    }
  }

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getRelativeTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    
    if (diffInDays === 0) {
      return 'Today'
    } else if (diffInDays === 1) {
      return '1 day ago'
    } else {
      return `${diffInDays} days ago`
    }
  }

  return (
    <div className="flex flex-col h-full">
      <ScreenHeader
        title="Chats"
        subtitle={`You have ${conversations.length} conversations`}
        actionButton={onNewChat ? {
          icon: Plus,
          text: "New Chat",
          onClick: onNewChat
        } : undefined}
      />
      
      {/* Search and Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto">
          <div className="max-w-4xl mx-auto px-8 py-6">
            {/* Search Bar */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search your chats..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-transparent border-muted"
              />
            </div>

            {/* Conversations List */}
            <div className="space-y-3">
          {filteredConversations.map((conv) => (
            <div
              key={conv.id}
              className={`p-4 rounded-lg cursor-pointer transition-colors ${
                currentConversationId === conv.id
                  ? 'bg-muted/80'
                  : 'bg-muted/30 hover:bg-muted/50'
              }`}
              onClick={() => onSelectConversation(conv.id)}
            >
              <div className="font-medium text-sm mb-1">{conv.title}</div>
              <div className="text-xs text-muted-foreground">
                Last message {getRelativeTime(conv.createdAt)}
              </div>
            </div>
          ))}

          {filteredConversations.length === 0 && searchQuery && (
            <div className="text-center text-muted-foreground py-8">
              No chats found matching "{searchQuery}"
            </div>
          )}

          {conversations.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              No conversations yet. Start a new chat to get started.
            </div>
          )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}