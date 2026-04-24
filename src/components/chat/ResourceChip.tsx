import { useState } from 'react'
import {
  X,
  File,
  FileText,
  FileCode,
  FileImage,
  FileJson,
  FileSpreadsheet,
  FileArchive,
  FileAudio,
  FileTerminal,
  Eye,
  EyeOff,
  ExternalLink,
  Paperclip
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ContextFile } from './ConversationContext'
import { useFilePreview } from '@/contexts/FilePreviewContext'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface ResourceChipProps {
  file: ContextFile
  onRemove: (fileId: string) => void
  onToggle?: (fileId: string) => void
  className?: string
}

/**
 * Get the appropriate file type icon based on file extension and type
 */
const getFileTypeIcon = (file: ContextFile) => {
  const name = file.name.toLowerCase()
  
  // Check by file extension first for most accurate icon
  if (name.match(/\.(jpg|jpeg|png|gif|svg|webp|bmp|ico)$/)) {
    return <FileImage className="w-3.5 h-3.5" />
  }
  
  if (name.match(/\.(js|jsx|ts|tsx|py|rs|go|java|cpp|c|cs|php|rb|swift|kt|scala|r|dart)$/)) {
    return <FileCode className="w-3.5 h-3.5" />
  }
  
  if (name.match(/\.(json|jsonl|geojson)$/)) {
    return <FileJson className="w-3.5 h-3.5" />
  }
  
  if (name.match(/\.(csv|xlsx|xls|ods)$/)) {
    return <FileSpreadsheet className="w-3.5 h-3.5" />
  }
  
  if (name.match(/\.(zip|tar|gz|bz2|xz|rar|7z)$/)) {
    return <FileArchive className="w-3.5 h-3.5" />
  }
  
  if (name.match(/\.(mp3|wav|ogg|flac|aac|wma|m4a)$/)) {
    return <FileAudio className="w-3.5 h-3.5" />
  }
  
  if (name.match(/\.(sh|bash|zsh|fish|ps1|bat|cmd)$/)) {
    return <FileTerminal className="w-3.5 h-3.5" />
  }
  
  if (name.match(/\.(txt|md|markdown|rst|rtf|doc|docx|odt|pdf)$/)) {
    return <FileText className="w-3.5 h-3.5" />
  }
  
  // Fallback based on resource type
  if (file.type === 'resource') {
    // Check resource type if available
    if (name.includes('tool')) return <FileCode className="w-3.5 h-3.5" />
    return <FileText className="w-3.5 h-3.5" />
  }
  
  // Default generic file icon
  return <File className="w-3.5 h-3.5" />
}

/**
 * Truncate filename intelligently, preserving extension
 */
const truncateFilename = (name: string, maxLength: number = 20) => {
  if (name.length <= maxLength) return name
  
  const lastDot = name.lastIndexOf('.')
  if (lastDot === -1 || lastDot === 0) {
    // No extension or hidden file
    return name.substring(0, maxLength) + '...'
  }
  
  const extension = name.substring(lastDot)
  const basename = name.substring(0, lastDot)
  const maxBasename = maxLength - extension.length - 3 // 3 for "..."
  
  if (maxBasename <= 0) {
    // Extension is too long, just truncate everything
    return name.substring(0, maxLength) + '...'
  }
  
  return basename.substring(0, maxBasename) + '...' + extension
}

export function ResourceChip({ 
  file, 
  onRemove, 
  onToggle,
  className 
}: ResourceChipProps) {
  const [isHovered, setIsHovered] = useState(false)
  const isIncluded = file.isIncluded !== false
  const { openFile } = useFilePreview()
  
  const handlePreview = async () => {
    // For attached files, we have the resourceId which is the ID in the resources table
    // For other files, we might have a direct path
    const identifier = (file as any).path || file.resourceId || file.id
    if (identifier) {
      // openFile will handle both IDs and paths
      await openFile(identifier)
    }
  }
  
  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md",
        "bg-transparent border border-border/50",
        "transition-all duration-200",
        "group",
        !isIncluded && "opacity-50",
        isHovered && "bg-muted/20",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* File icon */}
      <span className={cn(
        "text-muted-foreground",
        isIncluded ? "opacity-70" : "opacity-50"
      )}>
        {getFileTypeIcon(file)}
      </span>
      
      {/* File name */}
      <span className={cn(
        "text-xs",
        !isIncluded && "line-through text-muted-foreground"
      )}>
        {truncateFilename(file.name)}
      </span>
      
      {/* Action buttons */}
      <div className="flex items-center gap-0.5 ml-0.5">
        {/* Preview button */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            handlePreview()
          }}
          className={cn(
            "p-0.5 rounded transition-all",
            "hover:bg-background/50"
          )}
          title="Preview file"
        >
          <ExternalLink className="w-3 h-3 text-muted-foreground" />
        </button>
        
        {/* Toggle inclusion */}
        {onToggle && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onToggle(file.id)
            }}
            className={cn(
              "p-0.5 rounded transition-all",
              "hover:bg-background/50"
            )}
            title={isIncluded ? "Exclude from context" : "Include in context"}
          >
            {isIncluded ? (
              <Eye className="w-3 h-3 text-muted-foreground" />
            ) : (
              <EyeOff className="w-3 h-3 text-muted-foreground" />
            )}
          </button>
        )}
        
        {/* Remove button */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onRemove(file.id)
          }}
          className={cn(
            "p-0.5 rounded transition-all",
            "hover:bg-background/50"
          )}
          title="Remove from context"
        >
          <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
        </button>
      </div>
    </div>
  )
}

/**
 * Container for resource chips with optional max height and scrolling
 * Shows compact view for 3+ files with tooltip listing all files
 */
export function ResourceChipContainer({
  files,
  onRemoveFile,
  onToggleFile,
  className,
  maxHeight = '120px',
  threshold = 3
}: {
  files: ContextFile[]
  onRemoveFile: (fileId: string) => void
  onToggleFile?: (fileId: string) => void
  className?: string
  maxHeight?: string
  threshold?: number
}) {
  if (files.length === 0) return null

  // Show compact view for threshold or more files
  if (files.length >= threshold) {
    const includedCount = files.filter(f => f.isIncluded !== false).length

    return (
      <div className={cn("pb-2", className)}>
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="inline-flex items-center gap-1.5 text-xs cursor-help text-muted-foreground">
                <Paperclip className="w-3.5 h-3.5" />
                <span>
                  {files.length} file{files.length !== 1 ? 's' : ''} attached
                  {includedCount < files.length && ` (${includedCount} included)`}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent
              side="top"
              align="start"
              className="rounded-lg border border-border shadow-sm bg-input max-w-md p-3"
            >
              <div className="space-y-2">
                <div className="text-xs font-medium mb-2 text-foreground">Attached Files</div>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {files.map(file => {
                    const isIncluded = file.isIncluded !== false
                    return (
                      <div
                        key={file.id}
                        className={cn(
                          "flex items-center gap-2 text-xs",
                          !isIncluded && "opacity-50"
                        )}
                      >
                        <span className="text-muted-foreground flex-shrink-0">
                          {getFileTypeIcon(file)}
                        </span>
                        <span className={cn(
                          "flex-1 truncate text-foreground",
                          !isIncluded && "line-through"
                        )}>
                          {file.name}
                        </span>
                        <div className="flex items-center gap-0.5 flex-shrink-0">
                          {onToggleFile && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                onToggleFile(file.id)
                              }}
                              className="p-0.5 rounded hover:bg-background/50 text-muted-foreground hover:text-foreground"
                              title={isIncluded ? "Exclude from context" : "Include in context"}
                            >
                              {isIncluded ? (
                                <Eye className="w-3 h-3" />
                              ) : (
                                <EyeOff className="w-3 h-3" />
                              )}
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              onRemoveFile(file.id)
                            }}
                            className="p-0.5 rounded hover:bg-background/50 text-muted-foreground hover:text-foreground"
                            title="Remove from context"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    )
  }

  // Show individual chips for fewer than threshold files
  return (
    <div
      className={cn(
        "flex flex-wrap gap-1.5 pb-2",
        className
      )}
      style={{
        maxHeight,
        overflowY: files.length > 8 ? 'auto' : 'hidden',
        overflowX: 'hidden'
      }}
    >
      {files.map(file => (
        <ResourceChip
          key={file.id}
          file={file}
          onRemove={onRemoveFile}
          onToggle={onToggleFile}
        />
      ))}
    </div>
  )
}