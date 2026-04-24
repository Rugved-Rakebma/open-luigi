import React, { useState, useEffect, useRef } from 'react'
import { FileText, X, Plus, ChevronDown, Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ContextFile {
  id: string
  name: string
  type: 'attachment' | 'resource'
  resourceId?: string
  size?: number
  addedAt: Date
  isIncluded?: boolean  // Track if file is included in context
  metadata?: {  // Additional metadata for special files
    source?: string  // e.g., 'google-drive'
    mimeType?: string
    [key: string]: any
  }
}

interface ConversationContextProps {
  files: ContextFile[]
  onRemoveFile: (fileId: string) => void
  onToggleFile?: (fileId: string) => void  // Toggle inclusion state
  onAddResource?: () => void
  className?: string
}

export function ConversationContext({
  files,
  onRemoveFile,
  onToggleFile,
  onAddResource,
  className
}: ConversationContextProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const hoverTimeoutRef = useRef<NodeJS.Timeout>()
  const leaveTimeoutRef = useRef<NodeJS.Timeout>()
  const containerRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)

  // Handle hover with delay
  const handleMouseEnter = () => {
    // Clear any pending leave timeout
    clearTimeout(leaveTimeoutRef.current)
    clearTimeout(hoverTimeoutRef.current)
    
    hoverTimeoutRef.current = setTimeout(() => {
      setShowDetails(true)
    }, 200) // Small delay to prevent accidental triggers
    setIsHovered(true)
  }

  const handleMouseLeave = (e: React.MouseEvent) => {
    clearTimeout(hoverTimeoutRef.current)
    
    // Check if we're moving to the overlay
    const relatedTarget = e.relatedTarget as HTMLElement
    if (overlayRef.current?.contains(relatedTarget)) {
      return // Don't hide if moving to overlay
    }
    
    // Add a small delay before hiding to allow moving to overlay
    leaveTimeoutRef.current = setTimeout(() => {
      setIsHovered(false)
      setShowDetails(false)
    }, 100)
  }

  // Handle mouse enter on overlay
  const handleOverlayEnter = () => {
    clearTimeout(leaveTimeoutRef.current)
    setIsHovered(true)
    setShowDetails(true)
  }

  // Handle mouse leave from overlay
  const handleOverlayLeave = (e: React.MouseEvent) => {
    const relatedTarget = e.relatedTarget as HTMLElement
    
    // Check if we're moving back to the trigger
    if (containerRef.current?.contains(relatedTarget)) {
      return // Don't hide if moving back to trigger
    }
    
    // Hide the overlay
    setIsHovered(false)
    setShowDetails(false)
  }

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current)
      }
      if (leaveTimeoutRef.current) {
        clearTimeout(leaveTimeoutRef.current)
      }
    }
  }, [])

  // Format file size
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return ''
    const kb = bytes / 1024
    if (kb < 1024) return `${kb.toFixed(1)} KB`
    const mb = kb / 1024
    return `${mb.toFixed(1)} MB`
  }

  // Preview file (placeholder for future modal/preview pane implementation)
  const handlePreviewFile = async (file: ContextFile) => {
    if (!file.resourceId) return
    console.log('Preview requested for file:', file.name, 'resourceId:', file.resourceId)
  }

  if (files.length === 0) {
    return null
  }

  return (
    <div 
      ref={containerRef}
      className={cn("relative", className)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Status Bar */}
      <div className={cn(
        "flex items-center gap-2 text-xs transition-colors cursor-default",
        isHovered ? "text-foreground" : "text-muted-foreground"
      )}>
        <FileText className="w-3 h-3" />
        <span>
          {files.filter(f => f.isIncluded !== false).length} of {files.length} {files.length === 1 ? 'file' : 'files'} included
        </span>
        {isHovered && (
          <ChevronDown className={cn(
            "w-3 h-3 transition-transform",
            showDetails && "rotate-180"
          )} />
        )}
      </div>

      {/* File List Overlay */}
      {showDetails && (
        <div 
          ref={overlayRef}
          className="absolute bottom-full mb-2 left-0 z-50 min-w-[300px] max-w-[400px]"
          onMouseEnter={handleOverlayEnter}
          onMouseLeave={handleOverlayLeave}
        >
          <div className="bg-card border border-border rounded-lg shadow-lg p-3 space-y-2">
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <span className="text-sm font-medium">Active Files</span>
              {onAddResource && (
                <button
                  onClick={onAddResource}
                  className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  Add Resource
                </button>
              )}
            </div>

            {/* File List */}
            <div className="space-y-1 max-h-[300px] overflow-y-auto">
              {files.map((file) => {
                const isIncluded = file.isIncluded !== false
                return (
                  <div
                    key={file.id}
                    className={cn(
                      "group flex items-center justify-between p-2 rounded transition-colors",
                      isIncluded
                        ? "hover:bg-muted/50"
                        : "opacity-60 hover:bg-muted/30"
                    )}
                  >
                    <div 
                      className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer"
                      onClick={() => handlePreviewFile(file)}
                    >
                      <FileText className={cn(
                        "w-3 h-3 shrink-0",
                        isIncluded ? "text-muted-foreground" : "text-muted-foreground/50"
                      )} />
                      <div className="flex-1 min-w-0">
                        <div className={cn(
                          "text-xs font-medium truncate",
                          !isIncluded && "line-through"
                        )}>
                          {file.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {file.type === 'attachment' ? 'Uploaded' : 'Resource'}
                          {file.size && ` • ${formatFileSize(file.size)}`}
                          {!isIncluded && ' • Excluded'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {onToggleFile && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            onToggleFile(file.id)
                          }}
                          className="p-1 hover:bg-muted rounded transition-all"
                          title={isIncluded ? "Exclude from context" : "Include in context"}
                        >
                          {isIncluded ? (
                            <Eye className="w-3 h-3 text-primary" />
                          ) : (
                            <EyeOff className="w-3 h-3 text-muted-foreground" />
                          )}
                        </button>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          onRemoveFile(file.id)
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-muted rounded transition-all"
                        title="Remove permanently"
                      >
                        <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Footer hint */}
            <div className="pt-2 border-t border-border">
              <p className="text-xs text-muted-foreground">
                Type ':' to add resources • Click paperclip for files
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}