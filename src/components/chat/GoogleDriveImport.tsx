import React, { useState } from 'react'
import { Cloud, FileText, Folder, Search, Download, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useMCPServers } from '@/hooks/useMCPServers'
import { invoke } from '@tauri-apps/api/core'
import { cn } from '@/lib/utils'

interface GoogleDriveImportProps {
  deskId: string
  conversationId: number
  onImport: (fileId: string, fileName: string, mimeType: string) => void
  isOpen: boolean
  onClose: () => void
}

interface GoogleDriveFile {
  id: string
  name: string
  mimeType: string
  size?: number
  modifiedTime?: string
  iconLink?: string
  webViewLink?: string
}

export function GoogleDriveImport({
  deskId,
  onImport,
  isOpen,
  onClose
}: GoogleDriveImportProps) {
  const { servers } = useMCPServers(deskId)
  const [searchQuery, setSearchQuery] = useState('')
  const [files, setFiles] = useState<GoogleDriveFile[]>([])
  const [selectedFile, setSelectedFile] = useState<GoogleDriveFile | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Find Google Drive MCP server
  const googleDriveServer = servers.find(s => 
    s.name.toLowerCase().includes('google') || 
    s.name.toLowerCase().includes('drive') ||
    s.name.toLowerCase().includes('gsuite')
  )
  
  const hasGoogleDriveServer = !!googleDriveServer && (googleDriveServer as any).status === 'connected'
  
  const searchFiles = async () => {
    if (!hasGoogleDriveServer || !searchQuery.trim()) return
    
    setLoading(true)
    setError(null)
    
    try {
      // Call Google Drive search through MCP
      const result = await invoke('mcp_call_tool', {
        deskId,
        toolName: 'google-drive_search_files',
        params: {
          query: searchQuery,
          pageSize: 20
        }
      })
      
      if (result && typeof result === 'object' && 'files' in result) {
        setFiles((result as any).files || [])
      } else {
        setFiles([])
      }
    } catch (err) {
      setError('Failed to search Google Drive: ' + String(err))
      setFiles([])
    } finally {
      setLoading(false)
    }
  }
  
  const listRecentFiles = async () => {
    if (!hasGoogleDriveServer) return
    
    setLoading(true)
    setError(null)
    
    try {
      // List recent files
      const result = await invoke('mcp_call_tool', {
        deskId,
        toolName: 'google-drive_list_files',
        params: {
          orderBy: 'modifiedTime desc',
          pageSize: 20
        }
      })
      
      if (result && typeof result === 'object' && 'files' in result) {
        setFiles((result as any).files || [])
      } else {
        setFiles([])
      }
    } catch (err) {
      setError('Failed to list Google Drive files: ' + String(err))
      setFiles([])
    } finally {
      setLoading(false)
    }
  }
  
  const handleImport = async () => {
    if (!selectedFile) return
    
    setLoading(true)
    setError(null)
    
    try {
      // Download or export the file based on type
      let toolName = 'google-drive_download_file'
      let params: any = { fileId: selectedFile.id }
      
      // For Google Workspace files, use export instead
      if (selectedFile.mimeType.startsWith('application/vnd.google-apps.')) {
        toolName = 'google-drive_export_file'
        // Determine export format based on file type
        let exportMimeType = 'text/plain'
        if (selectedFile.mimeType.includes('document')) {
          exportMimeType = 'text/markdown' 
        } else if (selectedFile.mimeType.includes('spreadsheet')) {
          exportMimeType = 'text/csv'
        } else if (selectedFile.mimeType.includes('presentation')) {
          exportMimeType = 'text/plain'
        }
        params.mimeType = exportMimeType
      }
      
      await invoke('mcp_call_tool', {
        deskId,
        toolName,
        params
      })
      
      // Create a temporary file path for the imported content
      // const tempPath = `/tmp/gdrive_${selectedFile.id}_${selectedFile.name}`
      
      // Save content to temp file (would need backend support)
      // For now, we'll pass the Google Drive reference
      onImport(selectedFile.id, selectedFile.name, selectedFile.mimeType)
      
      onClose()
    } catch (err) {
      setError('Failed to import file: ' + String(err))
    } finally {
      setLoading(false)
    }
  }
  
  // Load recent files on open
  React.useEffect(() => {
    if (isOpen && hasGoogleDriveServer) {
      listRecentFiles()
    }
  }, [isOpen, hasGoogleDriveServer])
  
  const getFileIcon = (mimeType: string) => {
    if (mimeType.includes('folder')) return <Folder className="w-5 h-5" />
    if (mimeType.includes('document') || mimeType.includes('text')) return <FileText className="w-5 h-5" />
    return <Cloud className="w-5 h-5" />
  }
  
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return ''
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
  }
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[70vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cloud className="w-5 h-5" />
            Import from Google Drive
          </DialogTitle>
        </DialogHeader>
        
        {!hasGoogleDriveServer ? (
          <div className="py-8 text-center">
            <Cloud className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">
              No Google Drive MCP server connected
            </p>
            <p className="text-sm text-muted-foreground">
              Add a Google Drive MCP server in your desk settings to enable file import
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Search bar */}
            <div className="flex gap-2">
              <Input
                placeholder="Search Google Drive..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && searchFiles()}
                className="flex-1"
              />
              <Button
                onClick={searchFiles}
                disabled={loading || !searchQuery.trim()}
                size="icon"
              >
                <Search className="w-4 h-4" />
              </Button>
            </div>
            
            {/* Error display */}
            {error && (
              <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm">
                {error}
              </div>
            )}
            
            {/* File list */}
            <div className="border rounded-lg max-h-[300px] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-muted-foreground">
                  Loading files...
                </div>
              ) : files.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  {searchQuery ? 'No files found' : 'No recent files'}
                </div>
              ) : (
                <div className="divide-y">
                  {files.map((file) => (
                    <button
                      key={file.id}
                      onClick={() => setSelectedFile(file)}
                      className={cn(
                        "w-full p-3 text-left hover:bg-muted/50 transition-colors flex items-center gap-3",
                        selectedFile?.id === file.id && "bg-muted"
                      )}
                    >
                      {getFileIcon(file.mimeType)}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate">{file.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatFileSize(file.size)}
                          {file.modifiedTime && ` • Modified ${new Date(file.modifiedTime).toLocaleDateString()}`}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            {/* Selected file info */}
            {selectedFile && (
              <div className="p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getFileIcon(selectedFile.mimeType)}
                    <span className="font-medium">{selectedFile.name}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSelectedFile(null)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
            
            {/* Action buttons */}
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleImport}
                disabled={!selectedFile || loading}
                className="gap-2"
              >
                <Download className="w-4 h-4" />
                Import File
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}