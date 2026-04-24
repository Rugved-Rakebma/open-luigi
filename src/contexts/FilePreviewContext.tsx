import React, { createContext, useContext, useState, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import type { FileResource } from '@/components/file-preview/FilePreviewPanel'

interface FilePreviewContextValue {
  isOpen: boolean
  currentFile: FileResource | null
  openFile: (filePath: string) => Promise<void>
  closePreview: () => void
  isLoading: boolean
  error: string | null
}

const FilePreviewContext = createContext<FilePreviewContextValue | null>(null)

export function FilePreviewProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false)
  const [currentFile, setCurrentFile] = useState<FileResource | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const openFile = useCallback(async (filePath: string) => {
    setIsLoading(true)
    setError(null)
    
    try {
      // Try to get resource details first
      let resource
      try {
        // First try to get the resource by its ID (if filePath is actually an ID)
        resource = await invoke<any>('get_resource', {
          resourceId: filePath
        })
      } catch {
        // If that fails, try to add/get by file path
        try {
          resource = await invoke<any>('add_or_get_resource', {
            filePath: filePath
          })
        } catch (err) {
          // If both fail, create a minimal resource object
          console.error('Failed to get resource info:', err)
          resource = {
            id: filePath,
            path: filePath,
            name: filePath.split('/').pop() || filePath.split('\\').pop() || 'Unknown'
          }
        }
      }
      
      // Use the actual file path from the resource
      const actualPath = resource.path || filePath
      
      // Load file content based on type
      const fileExt = actualPath.split('.').pop()?.toLowerCase() || ''
      let content: string | undefined
      
      // For text-based files, load content
      const textExtensions = [
        'md', 'markdown', 'txt', 'log',
        'json', 'csv', 'tsv', 'xml', 'yaml', 'yml', 'toml',
        'js', 'jsx', 'ts', 'tsx', 'py', 'rs', 'go', 'java',
        'c', 'cpp', 'cs', 'php', 'rb', 'swift', 'kt', 'scala',
        'r', 'sql', 'sh', 'bash', 'css', 'scss', 'html', 'vue', 'svelte'
      ]
      
      if (textExtensions.includes(fileExt)) {
        // Read file content via backend command
        try {
          content = await invoke<string>('read_file_content', { filePath: actualPath })
        } catch (err) {
          console.error('Failed to read file content:', err)
          // File content will be undefined, but we can still show metadata
        }
      }
      
      const fileResource: FileResource = {
        id: resource.id || filePath,
        path: resource.path || filePath,
        name: resource.name || filePath.split('/').pop() || filePath.split('\\').pop() || 'Unknown',
        file_type: resource.file_type,
        mime_type: resource.mime_type,
        size_bytes: resource.size_bytes,
        checksum: resource.checksum,
        last_modified: resource.updated_at || resource.created_at,
        content
      }
      
      setCurrentFile(fileResource)
      setIsOpen(true)
    } catch (err) {
      console.error('Failed to open file:', err)
      setError(err instanceof Error ? err.message : 'Failed to open file')
    } finally {
      setIsLoading(false)
    }
  }, [])
  
  const closePreview = useCallback(() => {
    setIsOpen(false)
    // Keep current file for animation to complete
    setTimeout(() => {
      setCurrentFile(null)
      setError(null)
    }, 300)
  }, [])
  
  const value: FilePreviewContextValue = {
    isOpen,
    currentFile,
    openFile,
    closePreview,
    isLoading,
    error
  }
  
  return (
    <FilePreviewContext.Provider value={value}>
      {children}
    </FilePreviewContext.Provider>
  )
}

export function useFilePreview() {
  const context = useContext(FilePreviewContext)
  if (!context) {
    throw new Error('useFilePreview must be used within FilePreviewProvider')
  }
  return context
}