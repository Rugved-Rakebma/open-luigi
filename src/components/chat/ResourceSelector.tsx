import { useEffect, useRef, useState } from 'react'
import { FileText, Database, Code, Filter, Search, Settings, File } from 'lucide-react'
import { cn } from '@/lib/utils'
import { invoke } from '@tauri-apps/api/core'

interface Resource {
  id: string
  path: string
  name: string
  resource_type: string
  file_type?: string
  mime_type?: string
  size_bytes?: number
  last_accessed?: string
  access_count: number
  created_at: string
}

interface ResourceSelectorProps {
  deskId: string
  searchQuery: string
  onSelect: (resource: Resource) => void
  onClose: () => void
  className?: string
}

// Resource type icons
const RESOURCE_ICONS: Record<string, any> = {
  file: File,
  text: FileText,
  tool_params: Database,
  tool_result: Code,
  mcp_resource: Search,
  query: Search,
  config: Settings,
  schema: Code,
  filter: Filter,
}

export function ResourceSelector({
  deskId,
  searchQuery,
  onSelect,
  onClose,
  className
}: ResourceSelectorProps) {
  const [resources, setResources] = useState<Resource[]>([])
  const [filteredResources, setFilteredResources] = useState<Resource[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const selectedItemRef = useRef<HTMLDivElement>(null)

  // Load all resources from global pool
  useEffect(() => {
    const loadResources = async () => {
      setLoading(true)
      try {
        // Load recent resources from global pool
        // Note: Rust enum expects { "Recent": { "limit": 100 } } format for serde
        const allResources = await invoke<Resource[]>('list_resources', {
          filter: { Recent: { limit: 100 } }
        })
        setResources(allResources)
      } catch (error) {
      } finally {
        setLoading(false)
      }
    }

    loadResources()
  }, [deskId])

  // Filter resources based on search query
  useEffect(() => {
    const query = searchQuery.toLowerCase()
    const filtered = resources.filter(resource => 
      resource.name.toLowerCase().includes(query) ||
      resource.path.toLowerCase().includes(query) ||
      resource.resource_type.toLowerCase().includes(query)
    )
    setFilteredResources(filtered)
    setSelectedIndex(0)
  }, [searchQuery, resources])

  // Scroll selected item into view
  useEffect(() => {
    if (selectedItemRef.current && containerRef.current) {
      const container = containerRef.current
      const item = selectedItemRef.current
      const containerRect = container.getBoundingClientRect()
      const itemRect = item.getBoundingClientRect()

      if (itemRect.bottom > containerRect.bottom) {
        item.scrollIntoView({ block: 'end', behavior: 'smooth' })
      } else if (itemRect.top < containerRect.top) {
        item.scrollIntoView({ block: 'start', behavior: 'smooth' })
      }
    }
  }, [selectedIndex])

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setSelectedIndex(prev => 
            prev < filteredResources.length - 1 ? prev + 1 : prev
          )
          break
        case 'ArrowUp':
          e.preventDefault()
          setSelectedIndex(prev => prev > 0 ? prev - 1 : prev)
          break
        case 'Enter':
        case 'Tab':
          e.preventDefault()
          if (filteredResources[selectedIndex]) {
            onSelect(filteredResources[selectedIndex])
          }
          break
        case 'Escape':
          e.preventDefault()
          onClose()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [filteredResources, selectedIndex, onSelect, onClose])

  // Get icon for resource type
  const getResourceIcon = (type: string) => {
    const Icon = RESOURCE_ICONS[type] || FileText
    return Icon
  }

  // Format resource date
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return ''
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
  }

  if (loading) {
    return (
      <div className={cn(
        "absolute bottom-full mb-2 left-0 right-0 bg-card border border-border rounded-lg shadow-lg p-4",
        className
      )}>
        <div className="text-sm text-muted-foreground">Loading resources...</div>
      </div>
    )
  }

  if (filteredResources.length === 0) {
    return (
      <div className={cn(
        "absolute bottom-full mb-2 left-0 right-0 bg-card border border-border rounded-lg shadow-lg p-4",
        className
      )}>
        <div className="text-sm text-muted-foreground">
          {resources.length === 0 
            ? "No resources available yet. Attach files to build your resource pool." 
            : `No resources matching "${searchQuery}"`}
        </div>
      </div>
    )
  }

  return (
    <div 
      ref={containerRef}
      className={cn(
        "absolute bottom-full mb-2 left-0 right-0 bg-card border border-border rounded-lg shadow-lg overflow-hidden",
        "max-h-80",
        className
      )}
    >
      <div className="p-2 border-b border-border">
        <div className="text-xs text-muted-foreground">
          Select a resource (↑↓ to navigate, Tab/Enter to select)
        </div>
      </div>
      
      <div className="overflow-y-auto max-h-64">
        {filteredResources.map((resource, index) => {
          const Icon = getResourceIcon(resource.resource_type)
          const isSelected = index === selectedIndex
          
          return (
            <div
              key={resource.id}
              ref={isSelected ? selectedItemRef : null}
              className={cn(
                "px-3 py-2 cursor-pointer transition-colors",
                "hover:bg-muted/50",
                isSelected && "bg-muted"
              )}
              onClick={() => onSelect(resource)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <div className="flex items-start gap-2">
                <Icon className="w-4 h-4 mt-0.5 text-muted-foreground shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">
                      {resource.name}
                    </span>
                    {resource.access_count > 0 && (
                      <span className="text-xs text-blue-500">
                        used {resource.access_count}x
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {resource.file_type || resource.resource_type}
                    </span>
                    {resource.last_accessed && (
                      <span className="text-xs text-muted-foreground ml-auto">
                        {formatDate(resource.last_accessed)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground truncate mt-0.5">
                    {resource.path}
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}