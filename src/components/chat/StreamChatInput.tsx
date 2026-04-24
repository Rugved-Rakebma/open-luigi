/**
 * StreamChatInput Component
 * 
 * Unified chat input component for the message stream architecture.
 * Provides a consistent input interface with stream-aware state management.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Send, Paperclip, Loader2, Square, Upload, FileText } from 'lucide-react'
import { invoke } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import { useFileDrop } from '@/hooks/useFileDrop'
import { MagicButton } from '@/components/ui/MagicButton'
import { streamUtils } from '@/lib/message-stream-utils'
import type { 
  MessageStream, 
  ToolExecutionStreamItem 
} from '@/lib/message-stream-types'
import type { Prompt, GeneratedPrompt } from '@/lib/desk-types'
import { useActiveModel } from '@/hooks/useActiveModel'
import { usePrompts } from '@/hooks/usePrompts'
import { useMagicOperation } from '@/hooks/useMagicOperation'
import { MAGIC_OPERATIONS } from '@/lib/magic-operations'
import { WorkflowComponentsModal } from '@/components/prompts/WorkflowComponentsModal'
import { useError } from '@/contexts/ErrorContext'
import { ErrorType } from '@/lib/errors'
import ModelDropdown from './ModelDropdown'
import PromptSelector from './PromptSelector'
import ChatHints from './ChatHints'
import { ResourceSelector } from './ResourceSelector'
import { FileAttachment, type AttachedFile } from './FileAttachment'
import { GoogleDriveImport } from './GoogleDriveImport'
import { type ContextFile } from './ConversationContext'
import { ResourceChipContainer } from './ResourceChip'
import * as promptUtils from '@/lib/prompt-utils'

interface StreamChatInputProps {
  stream: MessageStream
  onSendMessage: (content: string, fileResourceIds?: string[]) => Promise<void>
  onCancelInteraction?: () => void
  deskId: string
  conversationId?: number | null
  disabled?: boolean
  placeholder?: string
  className?: string
  isGeneratingComponents?: boolean
  initialResources?: any[]
  value?: string
  onValueChange?: (value: string) => void
}

export const StreamChatInput = React.memo(React.forwardRef<{ setValue: (value: string) => void }, StreamChatInputProps>(({
  stream,
  onSendMessage,
  onCancelInteraction,
  deskId,
  conversationId,
  disabled = false,
  placeholder = 'Type your message...',
  className = '',
  isGeneratingComponents = false,
  initialResources = [],
  value: externalValue,
  onValueChange
}, ref) => {
  const [inputValue, setInputValue] = useState(externalValue || '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([])
  const [draggedFiles, setDraggedFiles] = useState<File[]>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { activeModel, availableModels, modelInfo, setActiveModel } = useActiveModel()
  const { prompts, searchPrompts } = usePrompts(deskId)
  
  // Prompt selector state
  const [showPromptSelector, setShowPromptSelector] = useState(false)
  const [promptSearchQuery, setPromptSearchQuery] = useState('')
  const [selectedPromptIndex, setSelectedPromptIndex] = useState(0)
  const [activePrompt, setActivePrompt] = useState<Prompt | null>(null)
  const [paramValues, setParamValues] = useState<Record<string, string>>({})
  
  // Resource selector state
  const [showResourceSelector, setShowResourceSelector] = useState(false)
  const [resourceSearchQuery, setResourceSearchQuery] = useState('')
  const [showGoogleDriveImport, setShowGoogleDriveImport] = useState(false)
  
  // Conversation context state - persists across messages
  const [contextFiles, setContextFiles] = useState<ContextFile[]>([])
  
  // Error context for notifications - must be before any callbacks that use it
  const { showError } = useError()
  
  // File picker handler using simple file path reference
  const handleGoogleDriveImport = useCallback(async (fileId: string, fileName: string, mimeType: string) => {
    try {
      // Add Google Drive file reference to context
      const contextFile: ContextFile = {
        id: `gdrive_${fileId}`,
        name: fileName,
        type: 'resource',
        resourceId: fileId,
        addedAt: new Date(),
        isIncluded: true,
        metadata: {
          source: 'google-drive',
          mimeType: mimeType
        }
      }
      setContextFiles(prev => [...prev, contextFile])
      setShowGoogleDriveImport(false)
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      showError(ErrorType.UNKNOWN, `Failed to import from Google Drive: ${errorMessage}`)
    }
  }, [showError])

  const handleFilePickerClick = useCallback(async () => {
    try {
      const selected = await open({
        multiple: true,
        directory: false,
        title: 'Select files to attach'
      })
      
      if (selected) {
        const paths = Array.isArray(selected) ? selected : [selected]
        
        for (const path of paths) {
          // Add file to global resource pool (or get existing)
          const resource = await invoke<any>('add_or_get_resource', {
            filePath: path
          })
          
          // Check if resource has the expected structure
          if (!resource || !resource.id) {
            throw new Error('Invalid resource returned from backend: ' + JSON.stringify(resource))
          }
          
          // Add to context files
          const fileName = path.split('/').pop() || path.split('\\').pop() || 'file'
          const contextFile: ContextFile = {
            id: (resource as any).id,
            name: fileName,
            type: 'attachment',
            resourceId: (resource as any).id,
            addedAt: new Date(),
            isIncluded: true
          }
          setContextFiles(prev => [...prev, contextFile])
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      showError(ErrorType.UNKNOWN, `Failed to attach file: ${errorMessage}`)
    }
  }, [deskId, conversationId, showError])
  
  // Load initial resources when conversation changes
  // initialResources includes both conversation resources and Help Desk resources (merged in ChatInterface)
  useEffect(() => {
    const allResourceFiles: ContextFile[] = []

    // Convert initialResources to ContextFile format
    if (initialResources && initialResources.length > 0) {
      for (const resource of initialResources) {
        allResourceFiles.push({
          id: resource.id,
          name: resource.name,
          type: 'resource' as const,
          resourceId: resource.id,
          addedAt: new Date(resource.created_at || resource.createdAt || new Date()),
          isIncluded: true
        })
      }
    }

    setContextFiles(allResourceFiles)
    setAttachedFiles([])
    setActivePrompt(null)
    setParamValues({})
    setInputValue('')
  }, [conversationId, initialResources])
  
  // Setup drag and drop using shared hook
  const { isDragging } = useFileDrop({
    enabled: true,
    onDrop: async (paths) => {
      // Clear any UI state from dragging
      setDraggedFiles([])
      
      // Process dropped files using same logic as file picker
      for (const filePath of paths) {
        try {
          // Add file to global resource pool (same as file picker)
          const resource = await invoke<any>('add_or_get_resource', {
            filePath
          })
          
          // Add to context files
          const fileName = filePath.split('/').pop() || filePath.split('\\').pop() || 'file'
          const contextFile: ContextFile = {
            id: resource.id,
            name: fileName,
            type: 'attachment',
            resourceId: resource.id,
            addedAt: new Date(),
            isIncluded: true
          }
          setContextFiles(prev => [...prev, contextFile])
        } catch (error: any) {
          showError(ErrorType.UNKNOWN, `Failed to attach file: ${error.message}`)
        }
      }
    }
  })
  
  // Note: We lose the ability to show file names WHILE dragging (draggedFiles)
  // but the drop functionality remains intact
  
  // Workflow components modal state
  const [showWorkflowComponents, setShowWorkflowComponents] = useState(false)
  const [generatedPrompt, setGeneratedPrompt] = useState<GeneratedPrompt | null>(null)
  
  // Magic operation for workflow extraction with resources
  const { execute: extractWorkflow, isLoading: isExtractingWorkflow } = useMagicOperation(
    MAGIC_OPERATIONS.CONVERSATION_TO_COMPONENTS,
    deskId,
    {
      onSuccess: (result) => {
        try {
          // Parse the structured JSON response with resources
          const structuredData = JSON.parse(result)
          
          setGeneratedPrompt({
            title: structuredData.name,
            content: structuredData.content,
            variables: [], // Will be auto-detected
            workflow: structuredData.workflow,
            resources: structuredData.resources || []
          })
          setShowWorkflowComponents(true)
          
          // Process resources if any were identified
        } catch (error) {
          showError(ErrorType.UNKNOWN, 'Failed to parse workflow response')
        }
      },
      onError: (error) => {
        showError(ErrorType.UNKNOWN, error.message || 'An error occurred while extracting the workflow')
      }
    }
  )
  

  // Focus input when loading completes
  useEffect(() => {
    if (!stream.isLoading && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [stream.isLoading])

  // Focus input on mount
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [])

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current
    if (textarea) {
      textarea.style.height = 'auto'
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`
    }
  }, [inputValue])

  // Get filtered prompts based on search query
  const filteredPrompts = promptSearchQuery 
    ? searchPrompts(promptSearchQuery)
    : prompts

  // Expose setValue method via ref
  React.useImperativeHandle(ref, () => ({
    setValue: (value: string) => {
      setInputValue(value)
      onValueChange?.(value)
      if (textareaRef.current) {
        textareaRef.current.value = value
        textareaRef.current.focus()
      }
    }
  }), [onValueChange])

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setInputValue(value)
    onValueChange?.(value)
    
    // Check for resource selector trigger ':'
    const lastChar = value[value.length - 1]
    const secondLastChar = value[value.length - 2]
    
    // Trigger resource selector if ':' is typed at start or after a space
    if (lastChar === ':' && (!secondLastChar || secondLastChar === ' ' || secondLastChar === '\n')) {
      setShowResourceSelector(true)
      setResourceSearchQuery('')
      setShowPromptSelector(false)
    } else if (showResourceSelector) {
      // Update resource search if selector is showing
      const colonIndex = value.lastIndexOf(':')
      if (colonIndex >= 0) {
        const query = value.slice(colonIndex + 1)
        setResourceSearchQuery(query)
      } else {
        setShowResourceSelector(false)
        setResourceSearchQuery('')
      }
    }
    
    // Check for slash command at the beginning
    if (value === '/') {
      setShowPromptSelector(true)
      setPromptSearchQuery('')
      setSelectedPromptIndex(0)
      setShowResourceSelector(false)
    } else if (value.startsWith('/') && !activePrompt && !showResourceSelector) {
      // Update search query if we're in prompt selection mode
      const query = value.slice(1)
      setPromptSearchQuery(query)
      setSelectedPromptIndex(0)
    } else if (!value.startsWith('/') && !showResourceSelector) {
      // Hide selector if user deletes the slash
      setShowPromptSelector(false)
      setPromptSearchQuery('')
    }
    
    // Clear active prompt if user clears the input
    if (!value) {
      setActivePrompt(null)
      setParamValues({})
      setShowResourceSelector(false)
      setResourceSearchQuery('')
    }
  }

  // File handling functions
  const processFile = useCallback(async (file: File): Promise<AttachedFile> => {
    const id = `file-${Date.now()}-${Math.random()}`
    const attachment: AttachedFile = {
      id,
      file,
      status: 'pending',
    }
    
    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => {
        setAttachedFiles(prev => prev.map(f => 
          f.id === id ? { ...f, preview: e.target?.result as string } : f
        ))
      }
      reader.readAsDataURL(file)
    }
    
    return attachment
  }, [])
  
  const handleFilesSelected = useCallback(async (files: FileList) => {
    const validFiles: AttachedFile[] = []
    
    // Process each file
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      
      // Validate file size (10MB limit for now)
      if (file.size > 10 * 1024 * 1024) {
        showError(
          ErrorType.VALIDATION,
          `File "${file.name}" is too large. Maximum size is 10MB.`
        )
        continue
      }
      
      const attachment = await processFile(file)
      validFiles.push(attachment)
    }
    
    setAttachedFiles(prev => [...prev, ...validFiles])
    
    // Upload files to create resources
    for (const attachment of validFiles) {
      uploadFileAsResource(attachment)
    }
  }, [processFile, showError])
  
  const uploadFileAsResource = useCallback(async (attachment: AttachedFile) => {
    // This function is only called for File objects from clipboard paste
    // which we still can't handle without file paths
    // File upload without path not supported - use file picker or drag & drop
    setAttachedFiles(prev => prev.map(f => 
      f.id === attachment.id 
        ? { ...f, status: 'error', errorMessage: 'Please use file picker or drag & drop' } 
        : f
    ))
    showError(
      ErrorType.VALIDATION,
      'Pasting files is not supported. Please use the paperclip button or drag & drop files.'
    )
  }, [showError])
  
  const removeAttachment = useCallback((id: string) => {
    setAttachedFiles(prev => prev.filter(f => f.id !== id))
  }, [])
  
  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Get files being dragged
    if (e.dataTransfer.items) {
      const files: File[] = []
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        if (e.dataTransfer.items[i].kind === 'file') {
          // We can't access the actual file during drag, but we know it's a file
          files.push(new File([], e.dataTransfer.items[i].type || 'Unknown file'))
        }
      }
      if (files.length > 0 && !isDragging) {
        setDraggedFiles(files)
        // isDragging is now from useFileDrop hook
      }
    }
  }, [isDragging])
  
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      const files: File[] = []
      for (let i = 0; i < e.dataTransfer.items.length; i++) {
        if (e.dataTransfer.items[i].kind === 'file') {
          files.push(new File([], e.dataTransfer.items[i].type || 'Unknown file'))
        }
      }
      setDraggedFiles(files)
    }
  }, [])
  
  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDraggedFiles([])
  }, [])
  
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    // Don't process files here - Tauri's native API will handle the actual drop
    // This just prevents the browser's default behavior
  }, [])
  
  // Handle paste events for images
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData.items
    const files: File[] = []
    
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile()
        if (file) {
          files.push(file)
        }
      }
    }
    
    if (files.length > 0) {
      const fileList = new DataTransfer()
      files.forEach(file => fileList.items.add(file))
      handleFilesSelected(fileList.files)
    }
  }, [handleFilesSelected])

  // Handle prompt selection
  const handlePromptSelect = (prompt: Prompt) => {
    // Format the prompt content with single braces
    const formattedContent = promptUtils.formatPromptForDisplay(prompt)

    // Get default values
    const defaults = promptUtils.getDefaultParameterValues(prompt)

    setInputValue(formattedContent)
    setActivePrompt(prompt)
    setParamValues(defaults)
    setShowPromptSelector(false)
    setPromptSearchQuery('')

    // Focus on the first parameter if any
    const parameters = promptUtils.findParameters(formattedContent)
    if (parameters.length > 0 && textareaRef.current) {
      const firstParam = parameters[0]
      // Set selection to the parameter content (excluding braces)
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus()
          textareaRef.current.setSelectionRange(firstParam.start + 1, firstParam.end - 1)
        }
      }, 0)
    }
  }

  // Handle resource selection
  const handleResourceSelect = async (resource: any) => {
    // Clear the entire search text including colon
    const colonIndex = inputValue.lastIndexOf(':')
    const beforeColon = inputValue.slice(0, colonIndex)
    
    // Clear the colon and search text from input completely
    setInputValue(beforeColon.trim())
    setShowResourceSelector(false)
    setResourceSearchQuery('')
    
    // Add to conversation context
    const contextFile: ContextFile = {
      id: `resource-${resource.id}`,
      name: resource.name,
      type: 'resource',
      resourceId: resource.id,
      addedAt: new Date(),
      isIncluded: true  // Default to included
    }
    
    // Check if already in context
    const exists = contextFiles.some(f => f.resourceId === resource.id)
    if (!exists) {
      setContextFiles(prev => [...prev, contextFile])
    }
    
    // Refocus the input
    if (textareaRef.current) {
      textareaRef.current.focus()
    }
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Check if we have text or files to send
    const hasText = inputValue.trim().length > 0
    const hasFiles = attachedFiles.some(f => f.status === 'ready')
    const hasContext = contextFiles.length > 0
    
    if ((!hasText && !hasFiles && !hasContext) || isSubmitting || disabled || stream.isLoading) {
      return
    }

    setIsSubmitting(true)
    
    try {
      // Extract final text if we have an active prompt
      let finalText = inputValue.trim()
      if (activePrompt) {
        finalText = promptUtils.extractFinalText(finalText, paramValues)
      }
      
      // Combine file resource IDs from both attached files and context files
      const attachedResourceIds = attachedFiles
        .filter(f => f.status === 'ready' && f.resourceId)
        .map(f => f.resourceId!)

      const contextResourceIds = contextFiles
        .filter(f => f.resourceId && f.isIncluded !== false)  // Only include files not explicitly excluded
        .map(f => f.resourceId!)

      // Combine and deduplicate (Help Desk resources already in contextFiles)
      const allFileResourceIds = [...new Set([
        ...attachedResourceIds,
        ...contextResourceIds
      ])]
      
      // Log files being sent
      if (allFileResourceIds.length > 0) {
        // Sending message with attached files
      }
      
      // Send message with all file IDs
      await onSendMessage(finalText, allFileResourceIds)
      setInputValue('')
      setActivePrompt(null)
      setParamValues({})
      
      // Note: attachedFiles are already moved to contextFiles during upload,
      // so we don't need to do anything with them here
      
      // Refocus input after sending
      if (textareaRef.current) {
        textareaRef.current.focus()
      }
    } catch (error) {
      // Keep the input value on error so user can retry
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Handle Enter key
    if (e.key === 'Enter' && !e.shiftKey) {
      // IMPORTANT: Don't send message if a selector is open
      if (showPromptSelector || showResourceSelector) {
        // Let the selector handle Enter key for selection
        // Don't prevent default or submit
        return
      }
      
      // Only send message if no selectors are open
      e.preventDefault()
      handleSubmit(e)
    } else if (e.key === 'Tab') {
      if (showPromptSelector && filteredPrompts.length > 0) {
        // Tab selects the highlighted prompt
        e.preventDefault()
        handlePromptSelect(filteredPrompts[selectedPromptIndex])
      } else if (showResourceSelector) {
        // Tab should also work for resource selector
        // The ResourceSelector component handles this internally
        return
      } else if (activePrompt) {
        // Tab navigates to next parameter
        e.preventDefault()
        
        // Find the next parameter
        const cursorPos = textareaRef.current?.selectionStart || 0
        const nextParam = promptUtils.getNextParameter(inputValue, cursorPos)
        
        if (nextParam && textareaRef.current) {
          // Move to next parameter
          textareaRef.current.setSelectionRange(nextParam.start + 1, nextParam.end - 1)
        }
      }
    } else if (e.key === 'Escape') {
      if (showPromptSelector) {
        e.preventDefault()
        setShowPromptSelector(false)
        setPromptSearchQuery('')
      } else if (showResourceSelector) {
        e.preventDefault()
        setShowResourceSelector(false)
        setResourceSearchQuery('')
      }
    }
  }

  // Get current stream status
  const getStreamStatus = () => {
    if (stream.error) {
      return {
        text: 'Error occurred',
        color: 'text-red-500',
        showRetry: true
      }
    }
    
    if (stream.isLoading) {
      const activeTools = stream.items.filter(
        item => streamUtils.typeGuards.isToolExecutionStreamItem(item) && 
                streamUtils.status.isStreamItemLoading(item)
      ) as ToolExecutionStreamItem[]

      if (activeTools.length > 0) {
        return {
          text: `Executing ${activeTools.length} tool${activeTools.length > 1 ? 's' : ''}...`,
          color: 'text-blue-500',
          showRetry: false
        }
      }
      
      // Get provider display name
      const getProviderName = () => {
        if (!activeModel) return 'AI'
        const provider = activeModel.provider.toLowerCase()
        switch (provider) {
          case 'anthropic': return 'Claude'
          case 'gemini': return 'Gemini'
          case 'openai': return 'ChatGPT'
          default: return 'AI'
        }
      }

      return {
        text: `${getProviderName()} is thinking...`,
        color: 'text-muted-foreground',
        showRetry: false
      }
    }
    
    return {
      text: 'Ready to chat',
      color: 'text-gray-500',
      showRetry: false
    }
  }

  const streamStatus = getStreamStatus()
  const isInputDisabled = disabled || isSubmitting || stream.isLoading

  // Handle removing a file from context
  const handleRemoveFromContext = (fileId: string) => {
    setContextFiles(prev => prev.filter(f => f.id !== fileId))
  }

  // Handle toggling file inclusion in context
  const handleToggleFile = (fileId: string) => {
    setContextFiles(prev => prev.map(f => 
      f.id === fileId 
        ? { ...f, isIncluded: f.isIncluded === false ? true : false }
        : f
    ))
  }

  // Handle adding a resource through the UI
  // const handleAddResource = () => {
  //   // Could trigger the resource selector here
  //   // For now, users can type ':' to add resources
  //   if (textareaRef.current) {
  //     textareaRef.current.value = ':'
  //     textareaRef.current.focus()
  //     setInputValue(':')
  //     setShowResourceSelector(true)
  //     setResourceSearchQuery('')
  //   }
  // }

  return (
    <div 
      className={`p-4 ${className} relative`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm rounded-lg border-2 border-dashed border-primary animate-in fade-in duration-200">
          <div className="text-center space-y-4 p-8">
            <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Upload className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-1">Drop files to attach</h3>
              <p className="text-sm text-muted-foreground">
                {draggedFiles.length > 0 
                  ? `${draggedFiles.length} file${draggedFiles.length > 1 ? 's' : ''} ready to attach`
                  : 'Release to add files to your message'}
              </p>
            </div>
            {draggedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 justify-center max-w-md">
                {draggedFiles.slice(0, 5).map((file, idx) => (
                  <div key={idx} className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted text-sm">
                    <FileText className="w-4 h-4 text-muted-foreground" />
                    <span className="truncate max-w-[150px]">
                      {file.name || `File ${idx + 1}`}
                    </span>
                  </div>
                ))}
                {draggedFiles.length > 5 && (
                  <div className="px-3 py-1.5 rounded-md bg-muted text-sm text-muted-foreground">
                    +{draggedFiles.length - 5} more
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            handleFilesSelected(e.target.files)
          }
        }}
      />
      
      
      {/* File attachments display - temporary until sent */}
      {attachedFiles.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {attachedFiles.map(attachment => (
            <FileAttachment
              key={attachment.id}
              attachment={attachment}
              onRemove={removeAttachment}
            />
          ))}
        </div>
      )}
      
      <div className="rounded-lg border border-border shadow-sm bg-input relative">
        {/* Resource chips inside input container */}
        {contextFiles.length > 0 && (
          <div className="px-4 pt-3">
            <ResourceChipContainer
              files={contextFiles}
              onRemoveFile={handleRemoveFromContext}
              onToggleFile={handleToggleFile}
            />
          </div>
        )}
        
        <div className="px-3 pb-3">
          {/* Prompt Selector */}
        {showPromptSelector && (
          <PromptSelector
            prompts={filteredPrompts}
            selectedIndex={selectedPromptIndex}
            onSelect={handlePromptSelect}
            onIndexChange={setSelectedPromptIndex}
            onClose={() => {
              setShowPromptSelector(false)
              setPromptSearchQuery('')
            }}
          />
        )}
        
        {/* Resource Selector */}
        {showResourceSelector && (
          <ResourceSelector
            deskId={deskId}
            searchQuery={resourceSearchQuery}
            onSelect={handleResourceSelect}
            onClose={() => {
              setShowResourceSelector(false)
              setResourceSearchQuery('')
            }}
          />
        )}
        
          {/* Input Area */}
          <div className="flex items-center py-3">
          {stream.isLoading ? (
            <div className="flex items-center space-x-2 w-full">
              <Loader2 className="w-4 h-4 animate-spin text-blue-500 flex-shrink-0" />
              <span className="text-sm text-muted-foreground">
                {streamStatus.text}
              </span>
              {/* Active tool indicators */}
              {stream.items
                .filter(item => 
                  streamUtils.typeGuards.isToolExecutionStreamItem(item) && 
                  streamUtils.status.isStreamItemLoading(item)
                )
                .length > 0 && (
                  <span className="text-sm text-muted-foreground ml-auto">
                    ({stream.items
                      .filter(item => 
                        streamUtils.typeGuards.isToolExecutionStreamItem(item) && 
                        streamUtils.status.isStreamItemLoading(item)
                      )
                      .length} tools active)
                  </span>
                )}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder={placeholder}
              disabled={isInputDisabled}
              className={`
                w-full px-2 text-sm text-foreground
                placeholder-gray-500 dark:placeholder-gray-400
                bg-transparent border-none outline-none focus:outline-none
                focus:ring-0 focus:border-transparent
                resize-none min-h-[24px] max-h-[200px]
              `}
              style={{ outline: 'none', border: 'none' }}
              rows={1}
            />
          )}
        </div>

          {/* Bottom Controls */}
          <div className="flex items-center justify-between">
          {/* Left side buttons */}
          <div className={`flex items-center space-x-2 ${stream.isLoading ? 'opacity-50 pointer-events-none' : ''}`}>
            {/* Attachment button - using file picker */}
            <button
              type="button"
              className="p-1.5 border border-border rounded-md text-muted-foreground hover:text-foreground transition-colors"
              onClick={handleFilePickerClick}
              title="Attach files"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            
            {/* Google Drive import button - hidden for now */}
            {/* <button
              type="button"
              className="p-1.5 border border-border rounded-md text-muted-foreground hover:text-foreground transition-colors"
              onClick={() => setShowGoogleDriveImport(true)}
              title="Import from Google Drive"
            >
              <Cloud className="w-4 h-4" />
            </button> */}

            {/* Workflow button */}
            <MagicButton
              text="Workflow"
              onClick={() => {
                if (!conversationId) {
                  showError(ErrorType.VALIDATION, 'Start a conversation first to extract a workflow')
                  return
                }
                extractWorkflow({ conversationId })
              }}
              isLoading={isExtractingWorkflow}
              disabled={!conversationId}
            />
            
            {/* Components button - for generating UI components */}
            {false && (
              <MagicButton
                text="Components"
                onClick={() => {
                  if (!conversationId) {
                    showError(ErrorType.VALIDATION, 'Start a conversation first to generate components')
                    return
                  }
                  // Component generation removed
                }}
                disabled={!conversationId || isGeneratingComponents}
                isLoading={isGeneratingComponents}
              />
            )}
          </div>

          {/* Right side - Model dropdown and Send button */}
          <div className="flex items-center space-x-3">
            <ModelDropdown
              activeModel={activeModel}
              availableModels={availableModels}
              modelInfo={modelInfo}
              onModelChange={setActiveModel}
              disabled={isInputDisabled}
            />
            
            {stream.isLoading ? (
              <button
                onClick={() => onCancelInteraction?.()}
                className="p-1.5 rounded-md transition-colors bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                title="Stop interaction"
              >
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={isInputDisabled || !inputValue.trim()}
                className={`
                  p-1.5 rounded-md transition-colors
                  ${isInputDisabled || !inputValue.trim() 
                    ? 'bg-primary/50 text-primary-foreground cursor-not-allowed' 
                    : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                  }
                `}
              >
                {isSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
          </div>
        </div>
      </div>
      
      {/* Chat Hints */}
      <ChatHints
        inputValue={inputValue}
        showPromptSelector={showPromptSelector}
        activePrompt={activePrompt}
        isLoading={stream.isLoading}
      />
      
      {/* Workflow Components Modal */}
      {showWorkflowComponents && generatedPrompt && (
        <WorkflowComponentsModal
          isOpen={showWorkflowComponents}
          onClose={() => {
            setShowWorkflowComponents(false)
            setGeneratedPrompt(null)
          }}
          generatedPrompt={generatedPrompt}
          deskId={deskId}
          conversationId={conversationId ?? undefined}
          onSavePrompt={async (prompt) => {
            // Save the prompt to the database
            try {
              await invoke('create_prompt', {
                request: {
                  deskId,
                  title: prompt.title,
                  content: prompt.content,
                  variables: prompt.variables
                }
              })
              
              // Could show a success toast here
            } catch (error) {
              showError(ErrorType.UNKNOWN, 'Failed to save prompt')
            }
          }}
        />
      )}
      
      {/* Google Drive Import Modal */}
      {showGoogleDriveImport && conversationId && (
        <GoogleDriveImport
          deskId={deskId}
          conversationId={conversationId}
          onImport={handleGoogleDriveImport}
          isOpen={showGoogleDriveImport}
          onClose={() => setShowGoogleDriveImport(false)}
        />
      )}
    </div>
  )
}))

StreamChatInput.displayName = 'StreamChatInput'

// Export default
export default StreamChatInput