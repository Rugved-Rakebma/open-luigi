import { Desk } from '@/lib/desk-types'
import { cn } from '@/lib/utils'
import { Check, Circle } from 'lucide-react'
import { useMCPServerData, useMCPServerStats } from '@/hooks/useMCPServers'

interface DeskCardProps {
  desk: Desk
  isActive: boolean
  onClick: () => void
  className?: string
}

export function DeskCard({ desk, isActive, onClick, className }: DeskCardProps) {
  const { servers, statuses, isLoading } = useMCPServerData(desk.id)
  const { totalTools } = useMCPServerStats(desk.id)
  return (
    <button
      className={cn(
        "flex-shrink-0 cursor-pointer transition-all duration-300 ease-out overflow-hidden",
        "hover:shadow-lg hover:scale-105 focus:outline-none focus:ring-2 focus:ring-primary",
        "rounded-lg border bg-card text-card-foreground shadow-sm",
        "w-72 h-36",
        isActive && "ring-2 ring-primary ring-offset-2 ring-offset-background",
        className
      )}
      onClick={onClick}
    >
      <div className="p-4 h-full flex flex-col">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
            {desk.category}
          </div>
          {isActive && (
            <div className="h-5 w-5 bg-primary rounded-full flex items-center justify-center">
              <Check className="h-4 w-4 text-primary-foreground" />
            </div>
          )}
        </div>
        
        <h3 className="font-semibold text-foreground text-lg mb-2">
          {desk.name}
        </h3>
        
        <div className="flex-1 flex flex-col">
          {isActive ? (
            // Active card - show detailed server info
            <>
              {isLoading ? (
                <div className="text-sm text-muted-foreground">Loading servers...</div>
              ) : servers.length > 0 ? (
                <div className="flex flex-wrap gap-2 mb-2">
                  {servers.map((server) => {
                    const status = statuses[server.id.toString()]
                    const isConnecting = status?.status === 'Connecting'
                    const isConnected = status?.status === 'Connected'
                    
                    return (
                      <div key={server.id} className="flex items-center text-sm text-muted-foreground">
                        <Circle 
                          className="h-2 w-2 mr-1" 
                          fill={isConnecting ? '#3b82f6' : isConnected ? '#22c55e' : '#6b7280'}
                          color={isConnecting ? '#3b82f6' : isConnected ? '#22c55e' : '#6b7280'}
                        />
                        <span>{server.name}</span>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  No MCP servers configured
                </div>
              )}
              
              {/* Show tool count at the bottom */}
              <div className="mt-auto text-sm text-muted-foreground">
                {totalTools > 0 ? `${totalTools} tools available` : 'No tools available'}
              </div>
            </>
          ) : (
            // Inactive card - show simple summary
            <div className="text-sm text-muted-foreground">
              {isLoading ? (
                'Loading...'
              ) : totalTools > 0 ? (
                `${totalTools} tool${totalTools !== 1 ? 's' : ''} available`
              ) : servers.length > 0 ? (
                `${servers.length} server${servers.length !== 1 ? 's' : ''}`
              ) : (
                'No servers'
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  )
}