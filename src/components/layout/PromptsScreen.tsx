import { useState, useEffect } from 'react'
import { MessageCircle, Plus, Search, Trash2, Variable, Edit } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog'
import { useError } from '@/contexts/ErrorContext'
import { ErrorType } from '@/lib/errors'
import { getPromptsForDesk, createPrompt, deletePrompt, updatePrompt } from '@/lib/api'
import type { Prompt, PromptVariable } from '@/lib/desk-types'
import { format } from 'date-fns'
import { ScreenHeader } from './ScreenHeader'
import { PromptEditorModal } from '@/components/prompts'

interface PromptsScreenProps {
  deskId: string
}

export function PromptsScreen({ deskId }: PromptsScreenProps) {
  const { showError } = useError()
  const [prompts, setPrompts] = useState<Prompt[]>([])
  const [filteredPrompts, setFilteredPrompts] = useState<Prompt[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [promptToEdit, setPromptToEdit] = useState<Prompt | null>(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [promptToDelete, setPromptToDelete] = useState<Prompt | null>(null)

  // Load prompts on mount and when deskId changes
  useEffect(() => {
    loadPrompts()
  }, [deskId])

  // Filter prompts based on search query
  useEffect(() => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const filtered = prompts.filter(prompt => 
        prompt.title.toLowerCase().includes(query) ||
        prompt.content.toLowerCase().includes(query)
      )
      setFilteredPrompts(filtered)
    } else {
      setFilteredPrompts(prompts)
    }
  }, [searchQuery, prompts])


  const loadPrompts = async () => {
    try {
      setIsLoading(true)
      const loadedPrompts = await getPromptsForDesk(deskId)
      setPrompts(loadedPrompts)
      setFilteredPrompts(loadedPrompts)
    } catch (error) {
      showError(ErrorType.UNKNOWN, 'Failed to load prompts')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreatePrompt = async (prompt: { title: string; content: string; variables: PromptVariable[] }) => {
    try {
      await createPrompt(deskId, prompt.title, prompt.content, prompt.variables)
      setShowCreateDialog(false)
      loadPrompts()
    } catch (error) {
      showError(ErrorType.UNKNOWN, 'Failed to create prompt')
      throw error // Re-throw to let PromptEditorModal handle UI state
    }
  }

  const handleUpdatePrompt = async (prompt: { title: string; content: string; variables: PromptVariable[] }) => {
    if (!promptToEdit) return
    
    try {
      await updatePrompt(promptToEdit.id, prompt.title, prompt.content, prompt.variables)
      setShowEditDialog(false)
      setPromptToEdit(null)
      loadPrompts()
    } catch (error) {
      showError(ErrorType.UNKNOWN, 'Failed to update prompt')
      throw error // Re-throw to let PromptEditorModal handle UI state
    }
  }

  const handleDeletePrompt = async () => {
    if (!promptToDelete) return

    try {
      await deletePrompt(promptToDelete.id)
      setShowDeleteDialog(false)
      setPromptToDelete(null)
      loadPrompts()
    } catch (error) {
      showError(ErrorType.UNKNOWN, 'Failed to delete prompt')
    }
  }


  const renderPromptCard = (prompt: Prompt) => {
    const preview = prompt.content.length > 150 
      ? prompt.content.substring(0, 150) + '...' 
      : prompt.content

    return (
      <Card variant="flat" key={prompt.id} className="p-4 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-semibold text-lg">{prompt.title}</h3>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPromptToEdit(prompt)
                setShowEditDialog(true)
              }}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setPromptToDelete(prompt)
                setShowDeleteDialog(true)
              }}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <p className="text-sm text-muted-foreground mb-3 whitespace-pre-wrap">
          {preview}
        </p>
        
        {prompt.variables.length > 0 && (
          <div className="flex items-center gap-2 mb-2">
            <Variable className="h-4 w-4 text-muted-foreground" />
            <div className="flex gap-1 flex-wrap">
              {prompt.variables.map((variable, index) => (
                <span 
                  key={index}
                  className="text-xs bg-secondary px-2 py-1 rounded"
                  title={variable.description}
                >
                  {variable.name}
                  {variable.required && <span className="text-destructive ml-1">*</span>}
                </span>
              ))}
            </div>
          </div>
        )}
        
        <p className="text-xs text-muted-foreground">
          Created {format(new Date(prompt.createdAt), 'MMM d, yyyy')}
        </p>
      </Card>
    )
  }

  return (
    <div className="flex flex-col h-full bg-background">
      <ScreenHeader
        title="Prompts"
        subtitle="Manage your conversation prompts and templates"
        actionButton={{
          icon: Plus,
          text: "New Prompt",
          onClick: () => setShowCreateDialog(true)
        }}
      />

      {/* Main Content Container */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto px-8 py-6">
          {/* Search Bar */}
          <div className="relative mb-6">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search prompts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-muted-foreground">Loading prompts...</p>
          </div>
        ) : filteredPrompts.length === 0 ? (
          <Card variant="flat" className="p-8 text-center mt-8">
            <div className="max-w-md mx-auto">
              <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery ? 'No prompts found' : 'No prompts yet'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery 
                  ? 'Try adjusting your search query' 
                  : 'Create your first prompt template to get started'}
              </p>
              {!searchQuery && (
                <Button onClick={() => setShowCreateDialog(true)}>
                  Create First Prompt
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {filteredPrompts.map(renderPromptCard)}
          </div>
        )}
        </div>
      </div>

      {/* Create Prompt Dialog */}
      <PromptEditorModal
        isOpen={showCreateDialog}
        onClose={() => setShowCreateDialog(false)}
        onSave={handleCreatePrompt}
        mode="create"
        title="Create New Prompt"
        saveButtonText="Create Prompt"
      />

      {/* Edit Prompt Dialog */}
      <PromptEditorModal
        isOpen={showEditDialog}
        onClose={() => {
          setShowEditDialog(false)
          setPromptToEdit(null)
        }}
        onSave={handleUpdatePrompt}
        initialData={promptToEdit ? {
          title: promptToEdit.title,
          content: promptToEdit.content,
          variables: promptToEdit.variables
        } : undefined}
        mode="edit"
        title="Edit Prompt"
        saveButtonText="Update Prompt"
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Prompt</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{promptToDelete?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeletePrompt}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}