import { useState, useMemo, useRef, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Search,
  ChevronRight,
  Plus
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { LogoImage } from '@/components/ui/LogoImage'
import officialServersData from '@/../data/servers_official.json'

export interface ServerTemplate {
  name: string
  description: string
  tested?: boolean
  serverCategory?: string
  brandFetch?: string
  metadata?: {
    authMethod: string
    npmPackage?: string | null
    version: string
    lastUpdated: string
    stability?: string
    supportLevel?: string
    transportMethod?: string
    httpsUrl?: string | null
    provider?: string
    credentialDocs?: Record<string, string>
  }
  toolsInfo: {
    count: number
    summary: string
    list?: string[]
  }
  tools?: Record<string, {
    description: string
    category: string
  }>
  config?: Record<string, {
    command?: string
    args?: string[]
    url?: string
    env?: Record<string, string>
    headers?: Record<string, string>
  }>
  useCases?: string[]
  tags?: string[]
  notes?: string | null
}

interface MCPServerBrowserProps {
  onSelectTemplate: (template: ServerTemplate) => void
  onSelectCustom: () => void
  onBack?: () => void
  className?: string
}

export function MCPServerBrowser({
  onSelectTemplate,
  onSelectCustom,
  onBack,
  className
}: MCPServerBrowserProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Auto-focus search on mount
  useEffect(() => {
    setTimeout(() => searchInputRef.current?.focus(), 100)
  }, [])

  // Extract and filter official servers
  // Note: JSON data structure is compatible with ServerTemplate but TypeScript needs explicit cast
  const officialServers = useMemo((): ServerTemplate[] => {
    const serversData = officialServersData.servers.map(server => ({
      ...server,
      tested: true // All official servers are tested
    })) as unknown as ServerTemplate[]

    // Filter by search term
    if (!searchTerm.trim()) {
      return serversData.sort((a, b) => a.name.localeCompare(b.name))
    }

    const lowerSearch = searchTerm.toLowerCase()
    return serversData
      .filter(server =>
        server.name.toLowerCase().includes(lowerSearch) ||
        server.description.toLowerCase().includes(lowerSearch) ||
        server.serverCategory?.toLowerCase().includes(lowerSearch)
      )
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [searchTerm])

  // Render server card
  const renderServerCard = (server: ServerTemplate) => (
    <Card
      key={server.name}
      className="cursor-pointer transition-all hover:bg-muted/20 hover:border-primary/20 p-3"
      onClick={() => onSelectTemplate(server)}
    >
      <div className="flex items-start gap-3">
        <LogoImage
          brandFetch={server.brandFetch}
          name={server.name}
          size={8}
          className="mt-1"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium truncate">{server.name}</h4>
            {server.tested && (
              <div className="w-4 h-4 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                <svg className="w-2.5 h-2.5 text-green-600 dark:text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
            {server.description}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs px-2 py-0.5 bg-muted/50 rounded">
              {server.toolsInfo.count} tools
            </span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0 mt-2" />
      </div>
    </Card>
  )

  return (
    <>
      {/* Back button - only if onBack is provided */}
      {onBack && (
        <Button
          variant="ghost"
          onClick={onBack}
          className="mb-6 -ml-1"
        >
          ← Back to Workspace
        </Button>
      )}

      <div className={cn("h-full flex flex-col", className)}>
        {/* Header */}
        <div className="flex-shrink-0">
          <div className="pb-8">
            <h2 className="text-lg font-semibold mb-1">Connect a Server</h2>
          <p className="text-xs text-muted-foreground mb-6">
            Search and connect to servers that give your AI the ability to do things for you
          </p>

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search for a server..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </div>

      {/* Header Row with Custom Server CTA */}
      <div className="flex-shrink-0 px-8">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Official Servers</h3>
          <Button
            variant="outline"
            size="sm"
            onClick={onSelectCustom}
          >
            <Plus className="w-4 h-4 mr-1" />
            Custom Server
          </Button>
        </div>
      </div>

      {/* Server List */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-8 py-6">
          <div className="mb-6">
            <p className="text-sm text-muted-foreground">
              Official MCP servers built by the creators of the underlying technologies.
            </p>
          </div>
          {officialServers.length > 0 ? (
            <div className="grid gap-3">
              {officialServers.map(renderServerCard)}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                {searchTerm ? `No servers found matching "${searchTerm}"` : 'No servers available'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  )
}
