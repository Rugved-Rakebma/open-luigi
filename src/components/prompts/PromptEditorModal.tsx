import { useState, useEffect, useRef } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useError } from '@/contexts/ErrorContext'
import { ErrorType } from '@/lib/errors'
import type { PromptVariable, WorkflowMetadata } from '@/lib/desk-types'

export interface PromptEditorModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (prompt: { title: string; content: string; variables: PromptVariable[] }) => Promise<void>
  initialData?: {
    title?: string
    content?: string
    variables?: PromptVariable[]
    workflow?: WorkflowMetadata
  }
  mode?: 'create' | 'edit' | 'preview'
  title?: string
  saveButtonText?: string
  conversationId?: number
}

export function PromptEditorModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  mode = 'create',
  title = 'Create New Prompt',
  saveButtonText = 'Create Prompt',
  conversationId
}: PromptEditorModalProps) {
  const { showError } = useError()
  
  // Form state
  const [promptTitle, setPromptTitle] = useState('')
  const [content, setContent] = useState('')
  const [variables, setVariables] = useState<PromptVariable[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [cursorPosition, setCursorPosition] = useState<number>(0)
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null)

  // Initialize form with initial data when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log('PromptEditorModal opened with:', {
        conversationId,
        hasWorkflow: !!initialData?.workflow,
        workflow: initialData?.workflow
      })
      setPromptTitle(initialData?.title || '')
      setContent(initialData?.content || '')
      setVariables(initialData?.variables || [])
      setCursorPosition(0)
    }
  }, [isOpen, initialData, conversationId])

  // Extract variables from content
  useEffect(() => {
    const variablePattern = /\{(\w+)\}/g
    const foundVariables = new Map<string, number>() // name -> first occurrence position
    let match
    
    while ((match = variablePattern.exec(content)) !== null) {
      if (!foundVariables.has(match[1])) {
        foundVariables.set(match[1], match.index)
      }
    }
    
    // Sort by position to maintain order
    const sortedVariables = Array.from(foundVariables.entries())
      .sort((a, b) => a[1] - b[1])
      .map(([name]) => name)
    
    // Update variables list, preserving existing metadata
    const newVariables = sortedVariables.map(name => {
      const existing = variables.find(v => v.name === name)
      return existing || { name, required: true }
    })
    
    setVariables(newVariables)
  }, [content])

  const handleSave = async () => {
    if (!promptTitle.trim() || !content.trim()) {
      showError(ErrorType.VALIDATION, 'Title and content are required')
      return
    }

    try {
      setIsSaving(true)
      await onSave({
        title: promptTitle,
        content,
        variables
      })
      onClose()
    } catch (error) {
      // Error handling is delegated to the parent component
    } finally {
      setIsSaving(false)
    }
  }

  const handleClose = () => {
    if (!isSaving) {
      onClose()
    }
  }

  const updateVariable = (index: number, field: keyof PromptVariable, value: any) => {
    const updated = [...variables]
    updated[index] = { ...updated[index], [field]: value }
    setVariables(updated)
  }

  const addVariableAtCursor = () => {
    // Generate unique variable name
    let counter = 1
    let varName = `variable${counter}`
    while (variables.some(v => v.name === varName)) {
      counter++
      varName = `variable${counter}`
    }
    
    // Insert at cursor position
    const before = content.substring(0, cursorPosition)
    const after = content.substring(cursorPosition)
    const newContent = `${before}{${varName}}${after}`
    
    setContent(newContent)
    
    // Update cursor position to after the inserted variable
    const newCursorPos = cursorPosition + varName.length + 2 // 2 for {}
    setCursorPosition(newCursorPos)
    
    // Focus back on textarea and set cursor
    setTimeout(() => {
      if (contentTextareaRef.current) {
        contentTextareaRef.current.focus()
        contentTextareaRef.current.setSelectionRange(newCursorPos, newCursorPos)
      }
    }, 0)
  }

  const removeVariable = (variableName: string) => {
    // Remove all occurrences from content
    const pattern = new RegExp(`\\{${variableName}\\}`, 'g')
    const newContent = content.replace(pattern, '')
    setContent(newContent)
    
    // The useEffect will automatically update the variables list
  }

  const renameVariable = (oldName: string, newName: string) => {
    if (!newName.trim() || newName === oldName) return
    
    // Check if new name already exists
    if (variables.some(v => v.name === newName)) {
      showError(ErrorType.VALIDATION, 'Variable name already exists')
      return
    }
    
    // Replace in content
    const pattern = new RegExp(`\\{${oldName}\\}`, 'g')
    const newContent = content.replace(pattern, `{${newName}}`)
    setContent(newContent)
  }


  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="p-4 pb-2">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            Create a reusable prompt template. Use {'{variableName}'} syntax to add variables.
          </DialogDescription>
        </DialogHeader>
        
        <ScrollArea className="flex-1 pr-4">
          <div className="space-y-4 p-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={promptTitle}
                onChange={(e) => setPromptTitle(e.target.value)}
                placeholder="Enter prompt title..."
                className="mt-1"
                disabled={mode === 'preview'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="content">Content</Label>
                {mode !== 'preview' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={addVariableAtCursor}
                    className="h-8 px-2"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Variable
                  </Button>
                )}
              </div>
              <Textarea
                id="content"
                ref={contentTextareaRef}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value)
                  setCursorPosition(e.target.selectionStart)
                }}
                onSelect={(e) => setCursorPosition(e.currentTarget.selectionStart)}
                placeholder="Write your prompt template here. Use {variableName} for variables..."
                className="mt-1 min-h-[200px] font-mono text-sm"
                disabled={mode === 'preview'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label>Variables</Label>
              </div>
              <div className="space-y-3 mt-2">
                {variables.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No variables yet. {mode !== 'preview' && "Add variables using the button above or type {'{variableName}'} in the content."}
                  </p>
                ) : (
                  variables.map((variable, index) => (
                    <div key={variable.name} className="p-3 border border-gray-200 dark:border-gray-700 rounded-md">
                      <div className="flex items-center gap-2">
                        <input
                          defaultValue={variable.name}
                          onBlur={(e) => {
                            const newName = e.target.value.replace(/\W/g, '') // Only allow word characters
                            if (newName !== variable.name && newName.trim()) {
                              renameVariable(variable.name, newName)
                            }
                          }}
                          className="font-mono text-sm flex-1 px-3 py-1.5 border border-gray-200 dark:border-gray-700 rounded-md bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                          placeholder="Variable name"
                          disabled={mode === 'preview'}
                        />
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={variable.required}
                            onChange={(e) => updateVariable(index, 'required', e.target.checked)}
                            className="rounded"
                            disabled={mode === 'preview'}
                          />
                          <span className="text-sm">Required</span>
                        </label>
                        {mode !== 'preview' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeVariable(variable.name)}
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Workflow Analysis Section */}
            {initialData?.workflow && (
              <details className="mt-4 p-3 border border-gray-200 dark:border-gray-700 rounded-md">
                <summary className="cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
                  Workflow Analysis (Debug Info)
                </summary>
                <div className="mt-3 space-y-3">
                  {initialData.workflow.summary && (
                    <div>
                      <Label className="text-xs text-gray-600 dark:text-gray-400">Summary</Label>
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-1">
                        {initialData.workflow.summary}
                      </p>
                    </div>
                  )}
                  {initialData.workflow.stages && initialData.workflow.stages.length > 0 && (
                    <div>
                      <Label className="text-xs text-gray-600 dark:text-gray-400">Stages</Label>
                      <ol className="list-decimal list-inside space-y-1 mt-1">
                        {initialData.workflow.stages.map((stage, i) => (
                          <li key={i} className="text-sm text-gray-700 dark:text-gray-300">
                            {stage}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </details>
            )}
          </div>
        </ScrollArea>

        <DialogFooter className="pt-4">
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" onClick={handleClose} disabled={isSaving}>
              Cancel
            </Button>
            <div className="flex items-center gap-2">
              {mode !== 'preview' && (
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving ? 'Saving...' : saveButtonText}
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}