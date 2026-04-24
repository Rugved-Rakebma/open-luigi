import { useMCPServerData } from '@/hooks/useMCPServers'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
import type { ServerConnectionState } from '@/lib/api'

interface MCPServerIndicatorsProps {
  deskId: string
  className?: string
}

export function MCPServerIndicators({ deskId, className }: MCPServerIndicatorsProps) {
  const { servers, statuses, isLoading } = useMCPServerData(deskId)

  const serversWithStatus = servers.map(server => ({
    server,
    status: statuses[server.id.toString()] || {
      server_id: server.id.toString(),
      status: 'Disconnected' as const,
      error: null,
      capabilities: undefined
    }
  }))


  const getStatusColor = (status: ServerConnectionState) => {
    if (status.status === 'Connecting') return 'bg-blue-500'
    if (status.status === 'Connected') return 'bg-green-500'
    return 'bg-red-500'
  }

  const getStatusText = (status: ServerConnectionState) => {
    if (status.status === 'Connecting') return 'Connecting...'
    if (status.status === 'Connected') return 'Connected'
    if (status.status === 'Error') return 'Error'
    return 'Disconnected'
  }

  if (isLoading) {
    return (
      <div className={cn('flex items-center gap-1', className)}>
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" />
      </div>
    )
  }

  if (serversWithStatus.length === 0) {
    return null
  }

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {serversWithStatus.map(({ server, status }) => (
        <TooltipProvider key={server.id}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div 
                className={cn(
                  'w-2 h-2 rounded-full cursor-pointer transition-colors',
                  getStatusColor(status),
                  status.status === 'Connecting' && 'animate-pulse'
                )}
                aria-label={`${server.name} - ${getStatusText(status)}`}
              />
            </TooltipTrigger>
            <TooltipContent 
              side="top" 
              className="bg-background border border-border p-3 min-w-48"
            >
              <div className="space-y-2">
                <div className="flex px-2 justify-start">
                  <div className="font-medium text-foreground">{server.name}</div>                
                </div>
                
                {status.capabilities && (
                  <div className="text-xs text-muted-foreground">
                    {status.capabilities.tools?.length || 0} tools, {status.capabilities.resources?.length || 0} resources
                  </div>
                )}
                
                {status.error && (
                  <div className="text-xs text-red-600 max-w-xs">
                    {status.error}
                  </div>
                )}
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ))}
    </div>
  )
}