import { useEffect, useRef } from 'react'
import { X, ExternalLink, FileText, Hash, Calendar, HardDrive } from 'lucide-react'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'
import { MarkdownViewer } from './MarkdownViewer'
import { ImageViewerBase64 } from './ImageViewerBase64'
import { TextFileViewer } from './TextFileViewer'
import { DataViewer } from './DataViewer'
import { PdfViewer } from './PdfViewer'
import { formatFileSize, formatDate } from '@/lib/file-utils'

export interface FileResource {
  id: string
  path: string
  name: string
  file_type?: string
  mime_type?: string
  size_bytes?: number
  checksum?: string
  last_modified?: string
  content?: string // Will be loaded when preview is opened
}

interface FilePreviewPanelProps {
  isOpen: boolean
  file: FileResource | null
  onClose: () => void
  className?: string
}

export function FilePreviewPanel({ isOpen, file, onClose, className }: FilePreviewPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape)
      // Prevent body scroll when panel is open
      document.body.style.overflow = 'hidden'
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])
  
  const getFileViewer = () => {
    if (!file) return null
    
    const extension = file.name.split('.').pop()?.toLowerCase() || ''
    
    // PDF files
    if (extension === 'pdf') {
      return <PdfViewer filePath={file.path} />
    }
    
    // Markdown files
    if (['md', 'markdown'].includes(extension)) {
      return <MarkdownViewer content={file.content || ''} />
    }
    
    // Images
    if (['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'].includes(extension)) {
      return <ImageViewerBase64 file={file} />
    }
    
    // Data files
    if (['json', 'csv', 'tsv'].includes(extension)) {
      return <DataViewer content={file.content || ''} format={extension as 'json' | 'csv' | 'tsv'} />
    }
    
    // Code and text files
    if (file.file_type === 'text' || ['txt', 'log'].includes(extension)) {
      return <TextFileViewer content={file.content || ''} language={extension} />
    }
    
    // Fallback for unsupported files
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        <div className="text-center">
          <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg mb-2">Preview not available</p>
          <p className="text-sm">File type: {extension.toUpperCase()}</p>
        </div>
      </div>
    )
  }
  
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
            onClick={onClose}
          />
          
          {/* Panel */}
          <motion.div
            ref={panelRef}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className={cn(
              "fixed top-0 right-0 h-full w-[80%] max-w-5xl",
              "bg-background border-l border-border shadow-2xl",
              "z-50 overflow-hidden flex flex-col",
              className
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-semibold truncate">
                  {file?.name || 'File Preview'}
                </h2>
                {file && (
                  <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                    {file.size_bytes && (
                      <span className="flex items-center gap-1">
                        <HardDrive className="w-3 h-3" />
                        {formatFileSize(file.size_bytes)}
                      </span>
                    )}
                    {file.last_modified && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(file.last_modified)}
                      </span>
                    )}
                    {file.checksum && (
                      <span className="flex items-center gap-1" title={file.checksum}>
                        <Hash className="w-3 h-3" />
                        {file.checksum.substring(0, 8)}...
                      </span>
                    )}
                  </div>
                )}
              </div>
              
              <div className="flex items-center gap-2 ml-4">
                <button
                  className="p-2 hover:bg-accent rounded-md transition-colors"
                  onClick={() => {
                    // TODO: Implement file download/open
                    if (file?.path) {
                      // This would open the file in system default app
                      console.log('Open file:', file.path)
                    }
                  }}
                  title="Open in system"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
                <button
                  className="p-2 hover:bg-accent rounded-md transition-colors"
                  onClick={onClose}
                  title="Close preview (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            {/* Content */}
            <div className="flex-1 overflow-hidden">
              {file ? getFileViewer() : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  No file selected
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}