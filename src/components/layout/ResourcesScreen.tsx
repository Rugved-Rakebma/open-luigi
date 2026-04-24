import { useState, useEffect, useCallback } from 'react'
import { FileText, Upload, Trash2, Image, Code, FileArchive, File, Search, X, Eye } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScreenHeader } from './ScreenHeader'
import { useFilePreview } from '@/contexts/FilePreviewContext'
import { useFileDrop } from '@/hooks/useFileDrop'
import { invoke } from '@tauri-apps/api/core'
import { format } from 'date-fns'
import { open } from '@tauri-apps/plugin-dialog'

interface Resource {
  id: string
  uri: string
  resourceType: string | { file?: any; tool_parameter?: any; tool_result?: any; [key: string]: any }
  mimeType?: string
  name: string
  description?: string
  content?: any
  metadata: {
    deskId?: string
    conversationId?: number
    size?: number
    usage?: {
      sizeBytes?: number
    }
    [key: string]: any
  }
  access: {
    level: string
    [key: string]: any
  }
  createdAt: string
  updatedAt: string
  accessedAt?: string
}

export function ResourcesScreen({ deskId, isActive }: { deskId: string, isActive?: boolean }) {
  const [resources, setResources] = useState<Resource[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<string>('all')
  const { openFile } = useFilePreview()
  
  console.log('[ResourcesScreen] Rendered with isActive:', isActive)

  // Load resources
  const loadResources = useCallback(async () => {
    try {
      setLoading(true)
      // Use the new list_resources command from the global resource pool
      // Pass null for filter to get all resources
      const result = await invoke<any[]>('list_resources', { 
        filter: null
      })
      // Map the backend resources to the expected format
      const mappedResources = result.map(r => ({
        id: r.id,
        uri: r.path,
        resourceType: r.resource_type,
        mimeType: r.mime_type,
        name: r.name,
        description: r.description,
        metadata: {
          size: r.size_bytes
        },
        access: {
          level: 'read'
        },
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        accessedAt: r.last_accessed
      } as Resource))
      setResources(mappedResources)
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }, [deskId])

  useEffect(() => {
    loadResources()
  }, [loadResources])

  // Delete resource
  const deleteResource = async (resourceId: string) => {
    if (!confirm('Are you sure you want to delete this resource?')) return
    
    try {
      await invoke('remove_resource', { resourceId })
      await loadResources()
    } catch (error) {
    }
  }

  // Setup drag and drop - only handle drops when this screen is visible
  const { isDragging } = useFileDrop({
    enabled: true, // Always listen for drag state
    onDrop: async (paths) => {
      // Only handle drops if this screen is active
      if (isActive === false) return
      
      console.log('[ResourcesScreen] Files dropped:', paths)
      for (const filePath of paths) {
        try {
          await invoke('add_or_get_resource', { filePath })
        } catch (err) {
          console.error(`Failed to add resource: ${filePath}`, err)
        }
      }
      await loadResources()
    }
  })
  
  // Upload files using file dialog
  const handleFileUpload = async () => {
    try {
      const selected = await open({
        multiple: true,
        title: 'Select files to add to resources'
      })
      
      if (selected) {
        const paths = Array.isArray(selected) ? selected : [selected]
        
        for (const filePath of paths) {
          try {
            await invoke('add_or_get_resource', { filePath })
          } catch (err) {
            console.error(`Failed to add resource: ${filePath}`, err)
          }
        }
        
        await loadResources()
      }
    } catch (err) {
      console.error('File selection failed:', err)
    }
  }

  // Get icon for file type
  const getFileIcon = (mimeType?: string, resourceType?: any) => {
    if (!mimeType) {
      if (typeof resourceType === 'object' && resourceType?.tool_result) return <Code className="h-5 w-5" />
      return <File className="h-5 w-5" />
    }
    
    if (mimeType.startsWith('image/')) return <Image className="h-5 w-5" />
    if (mimeType.startsWith('text/')) return <FileText className="h-5 w-5" />
    if (mimeType.includes('pdf')) return <FileText className="h-5 w-5 text-red-500" />
    if (mimeType.includes('zip') || mimeType.includes('tar')) return <FileArchive className="h-5 w-5" />
    if (mimeType.includes('json') || mimeType.includes('javascript')) return <Code className="h-5 w-5" />
    
    return <File className="h-5 w-5" />
  }

  // Format file size
  const formatSize = (metadata?: any) => {
    const bytes = metadata?.usage?.sizeBytes || metadata?.size
    if (!bytes) return 'Unknown size'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  // Filter resources
  const filteredResources = resources.filter(resource => {
    const matchesSearch = !searchQuery || 
      resource.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      resource.description?.toLowerCase().includes(searchQuery.toLowerCase())
    
    const matchesType = selectedType === 'all' || getResourceTypeString(resource.resourceType) === selectedType
    
    return matchesSearch && matchesType
  })

  // Get resource type as string
  const getResourceTypeString = (resourceType: any): string => {
    if (typeof resourceType === 'string') return resourceType
    if (typeof resourceType === 'object' && resourceType) {
      // Get the key of the enum variant
      const keys = Object.keys(resourceType)
      return keys[0] || 'unknown'
    }
    return 'unknown'
  }

  // Get unique resource types
  const resourceTypes = ['all', ...new Set(resources.map(r => getResourceTypeString(r.resourceType)).filter(Boolean))]

  return (
    <div className="flex flex-col h-full bg-background">
      <ScreenHeader
        title="Resources"
        subtitle="Manage files, documents, and tool outputs"
      />

      {/* Main Content Container */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto px-8 py-6">
          {/* Toolbar */}
          <div className="flex items-center gap-4 mb-6">
            {/* Search */}
            <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search resources..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
              </button>
            )}
          </div>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 rounded-md border bg-background"
          >
            {resourceTypes.map(type => (
              <option key={type} value={type}>
                {type === 'all' ? 'All Types' : type.replace('_', ' ')}
              </option>
            ))}
          </select>

          {/* Upload Button */}
          <Button
            onClick={handleFileUpload}
            className="gap-2"
          >
            <Upload className="h-4 w-4" />
            Upload Files
          </Button>
          </div>

          {/* Content Area */}
          <div className="relative">
            {/* Drag overlay */}
            {isDragging && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm border-2 border-dashed border-primary rounded-lg m-4">
            <div className="text-center">
              <Upload className="h-16 w-16 text-primary mx-auto mb-4 animate-pulse" />
              <p className="text-xl font-semibold text-foreground">Drop files here</p>
              <p className="text-sm text-muted-foreground mt-2">Release to add files to resources</p>
            </div>
          </div>
        )}
        
        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading resources...</p>
          </div>
        ) : filteredResources.length === 0 ? (
          <Card variant="flat" className="p-8 text-center">
            <div className="max-w-md mx-auto">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery ? 'No resources found' : 'No resources yet'}
              </h3>
              <p className="text-muted-foreground">
                {searchQuery 
                  ? 'Try adjusting your search or filters'
                  : 'Drag and drop files here or click Upload Files to add resources'}
              </p>
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredResources.map(resource => (
              <Card 
                variant="flat"
                key={resource.id} 
                className="p-4 hover:shadow-lg transition-shadow cursor-pointer group"
                onClick={() => openFile(resource.uri)}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    {getFileIcon(resource.mimeType, resource.resourceType)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{resource.name}</h3>
                    {resource.description && (
                      <p className="text-sm text-muted-foreground truncate">
                        {resource.description}
                      </p>
                    )}
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span>{formatSize(resource.metadata)}</span>
                      <span>•</span>
                      <span>{format(new Date(resource.createdAt), 'MMM d, yyyy')}</span>
                    </div>
                    {resource.metadata?.conversationId && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Used in conversation #{resource.metadata.conversationId}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation()
                        openFile(resource.uri)
                      }}
                      title="Preview resource"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteResource(resource.id)
                      }}
                      title="Delete resource"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  )
}