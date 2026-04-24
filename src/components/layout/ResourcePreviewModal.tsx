import { useState, useEffect } from 'react'
import { X, ExternalLink, Copy, Check, FileWarning } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { invoke } from '@tauri-apps/api/core'
import { CodeBlock } from '../common/CodeBlock'
import { DataPreview } from './DataPreview'
import { MarkdownPreview } from './MarkdownPreview'

interface ResourcePreviewModalProps {
  resource: any
  isOpen: boolean
  onClose: () => void
}

export function ResourcePreviewModal({ resource, isOpen, onClose }: ResourcePreviewModalProps) {
  const [content, setContent] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!resource || !isOpen) return

    const loadContent = async () => {
      try {
        setLoading(true)
        // Get the full resource with content
        const fullResource = await invoke<any>('get_resource', { 
          resourceId: resource.id 
        })
        
        if (fullResource?.content) {
          setContent(fullResource.content)
        } else {
          setContent(null)
        }
      } catch (error) {
        console.error('Failed to load resource content:', error)
        setContent(null)
      } finally {
        setLoading(false)
      }
    }

    loadContent()
  }, [resource, isOpen])

  if (!resource) return null

  const handleCopy = () => {
    if (content) {
      const textContent = typeof content === 'string' 
        ? content 
        : typeof content === 'object' 
          ? JSON.stringify(content, null, 2)
          : String(content)
      
      navigator.clipboard.writeText(textContent)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const getLanguage = () => {
    if (resource.mimeType?.includes('javascript')) return 'javascript'
    if (resource.mimeType?.includes('typescript')) return 'typescript'
    if (resource.mimeType?.includes('json')) return 'json'
    if (resource.mimeType?.includes('html')) return 'html'
    if (resource.mimeType?.includes('css')) return 'css'
    if (resource.mimeType?.includes('python')) return 'python'
    if (resource.mimeType?.includes('rust')) return 'rust'
    if (resource.mimeType?.includes('markdown')) return 'markdown'
    if (resource.mimeType?.includes('yaml')) return 'yaml'
    if (resource.mimeType?.includes('xml')) return 'xml'
    return 'text'
  }

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading content...</p>
        </div>
      )
    }

    if (!content) {
      // Check if it's a PDF file that we support
      if (resource.file_type === 'pdf' || resource.mimeType === 'application/pdf') {
        return (
          <div className="flex flex-col items-center justify-center h-64 gap-4">
            <FileWarning className="h-12 w-12 text-muted-foreground" />
            <div className="text-center">
              <p className="text-muted-foreground mb-2">
                PDF Preview not available in this view
              </p>
              <p className="text-sm text-muted-foreground">
                PDF files are automatically sent to Claude when attached to messages
              </p>
            </div>
          </div>
        )
      }
      
      return (
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">
            Content not available. Large files are stored externally.
          </p>
        </div>
      )
    }

    // Handle different content types
    const contentType = typeof content
    const fileExt = resource.name.split('.').pop()?.toLowerCase()

    // If content is a string
    if (contentType === 'string') {
      // Check if it's base64 encoded image
      if (content.startsWith('data:image/') || resource.mimeType?.startsWith('image/')) {
        return (
          <div className="flex items-center justify-center p-4">
            <img 
              src={content.startsWith('data:') ? content : `data:${resource.mimeType};base64,${content}`}
              alt={resource.name}
              className="max-w-full max-h-[60vh] object-contain"
            />
          </div>
        )
      }

      // Markdown files - use collapsible preview
      if (fileExt === 'md' || fileExt === 'markdown' || resource.mimeType === 'text/markdown') {
        return (
          <div className="max-h-[60vh] overflow-auto">
            <MarkdownPreview
              content={content}
              fileName={resource.name}
              collapsible={true}
            />
          </div>
        )
      }

      // Data files (CSV, TSV) - use table preview
      if (resource.mimeType === 'text/csv' || fileExt === 'csv' ||
          resource.mimeType === 'text/tab-separated-values' || fileExt === 'tsv') {
        return (
          <div className="max-h-[60vh] overflow-auto">
            <DataPreview
              content={content}
              mimeType={resource.mimeType}
              fileName={resource.name}
            />
          </div>
        )
      }

      // JSON files - use data preview
      if (resource.mimeType === 'application/json' || fileExt === 'json') {
        try {
          JSON.parse(content)  // Validate JSON
          return (
            <div className="max-h-[60vh] overflow-auto">
              <DataPreview
                content={content}
                mimeType="application/json"
                fileName={resource.name}
              />
            </div>
          )
        } catch {
          // If JSON parsing fails, fall through to syntax highlighter
        }
      }

      // Text content with syntax highlighting (default)
      return (
        <div className="relative">
          <div className="absolute top-2 right-2 z-10">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleCopy}
              title="Copy content"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <div className="max-h-[60vh] overflow-auto">
            <CodeBlock language={getLanguage()} className="text-sm" showLineNumbers>
              {content}
            </CodeBlock>
          </div>
        </div>
      )
    }

    // If content is an object (JSON)
    if (contentType === 'object') {
      return (
        <div className="max-h-[60vh] overflow-auto">
          <DataPreview
            content={JSON.stringify(content, null, 2)}
            mimeType="application/json"
            fileName={resource.name}
          />
        </div>
      )
    }

    // Fallback for other types
    return (
      <div className="p-4 bg-muted rounded-lg">
        <pre className="text-sm overflow-auto max-h-[60vh]">
          {String(content)}
        </pre>
      </div>
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>{resource.name}</span>
            <div className="flex items-center gap-2">
              {content && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopy}
                  title="Copy content"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-hidden">
          {renderContent()}
        </div>

        <div className="pt-4 border-t">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-4">
              <span>Type: {resource.mimeType || 'Unknown'}</span>
              <span>•</span>
              <span>ID: {resource.id.slice(0, 8)}...</span>
            </div>
            {resource.uri && resource.uri.startsWith('http') && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-2"
                onClick={() => window.open(resource.uri, '_blank')}
              >
                <ExternalLink className="h-3 w-3" />
                Open External
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}