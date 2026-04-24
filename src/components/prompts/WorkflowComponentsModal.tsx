import { useState } from 'react'
import { FileText, Database, Code, Filter, Search, Settings, ChevronRight, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { PromptEditorModal } from './PromptEditorModal'
import type { GeneratedPrompt, GeneratedResource, PromptVariable } from '@/lib/desk-types'
import { useError } from '@/contexts/ErrorContext'
import { ErrorType } from '@/lib/errors'

interface WorkflowComponentsModalProps {
  isOpen: boolean
  onClose: () => void
  generatedPrompt: GeneratedPrompt | null
  deskId: string
  conversationId?: number
  onSavePrompt: (prompt: { title: string; content: string; variables: PromptVariable[] }) => Promise<void>
}

// Resource type icons
const RESOURCE_ICONS = {
  tool_params: Database,
  query: Search,
  config: Settings,
  schema: Code,
  filter: Filter,
}

// Resource type colors
const RESOURCE_TYPE_COLORS = {
  tool_params: 'text-blue-500',
  query: 'text-green-500',
  config: 'text-purple-500',
  schema: 'text-orange-500',
  filter: 'text-yellow-500',
}

export function WorkflowComponentsModal({
  isOpen,
  onClose,
  generatedPrompt,
  deskId: _deskId,
  conversationId,
  onSavePrompt
}: WorkflowComponentsModalProps) {
  const { showError } = useError()
  const [selectedResource, setSelectedResource] = useState<GeneratedResource | null>(null)
  const [showPromptEditor, setShowPromptEditor] = useState(false)
  const [savingResources, setSavingResources] = useState<Set<string>>(new Set())
  const [savedResources, _setSavedResources] = useState<Set<string>>(new Set())

  if (!generatedPrompt) return null

  const { title, content, variables, workflow, resources = [] } = generatedPrompt

  // Save a single resource
  const handleSaveResource = async (resource: GeneratedResource) => {
    const resourceKey = `${resource.type}-${resource.name}`
    if (savedResources.has(resourceKey)) {
      console.log('Resource already saved')
      return
    }

    setSavingResources(prev => new Set([...prev, resourceKey]))
    
    try {
      // Resource saving from tool params is not yet implemented
      console.log('Resource save requested:', resource.name, resource.type)
      showError(ErrorType.UNKNOWN, 'Saving resources from workflow extraction is not yet available.')
    } catch (error) {
      console.error('Failed to save resource:', error)
      showError(ErrorType.UNKNOWN, `Failed to save resource: ${error}`)
    } finally {
      setSavingResources(prev => {
        const next = new Set(prev)
        next.delete(resourceKey)
        return next
      })
    }
  }

  // Save all resources
  const handleSaveAllResources = async () => {
    const unsavedResources = resources.filter(r => 
      !savedResources.has(`${r.type}-${r.name}`)
    )
    
    if (unsavedResources.length === 0) {
      console.log('All resources already saved')
      return
    }

    for (const resource of unsavedResources) {
      await handleSaveResource(resource)
    }
  }

  // Get icon for resource type
  const getResourceIcon = (type: GeneratedResource['type']) => {
    const Icon = RESOURCE_ICONS[type] || FileText
    return Icon
  }

  return (
    <>
      <Dialog open={isOpen && !showPromptEditor} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Workflow Components</DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Extracted {resources.length + 1} components from conversation
            </p>
          </DialogHeader>

          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6">
              {/* Prompt Component */}
              <div>
                <h3 className="text-sm font-medium mb-3">Initiation Prompt</h3>
                <Card className="p-6 hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => setShowPromptEditor(true)}>
                  <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <FileText className="w-5 h-5 text-primary mt-0.5" />
                    <div className="flex-1">
                      <h3 className="font-medium text-sm">{title}</h3>
                      {workflow && (
                        <p className="text-xs text-muted-foreground mt-2">{workflow.summary}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-3 line-clamp-2">
                        "{content.substring(0, 150)}..."
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {workflow && workflow.stages.length > 0 && (
                          <Badge variant="secondary" className="text-xs font-light bg-muted/50 border-0">
                            {workflow.stages.length} workflow steps
                          </Badge>
                        )}
                        {variables && variables.length > 0 && (
                          <Badge variant="secondary" className="text-xs font-light bg-muted/50 border-0">
                            {variables.length} variables
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-auto p-1"
                      onClick={(e) => {
                        e.stopPropagation()
                        setShowPromptEditor(true)
                      }}
                    >
                      <Save className="w-4 h-4" />
                    </Button>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              </Card>
            </div>

              {/* Resources Components */}
              {resources.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium">Resources</h3>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleSaveAllResources}
                      disabled={resources.every(r => savedResources.has(`${r.type}-${r.name}`))}
                    >
                      <Save className="w-3 h-3 mr-1" />
                      Save All
                    </Button>
                  </div>
                  
                  <div className="space-y-3">
                    {resources.map((resource, idx) => {
                      const Icon = getResourceIcon(resource.type)
                      const colorClass = RESOURCE_TYPE_COLORS[resource.type]
                      const resourceKey = `${resource.type}-${resource.name}`
                      const isSaved = savedResources.has(resourceKey)
                      const isSaving = savingResources.has(resourceKey)
                      
                      return (
                        <Card 
                          key={idx}
                          className="p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                          onClick={() => setSelectedResource(resource)}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex items-start space-x-3 flex-1">
                              <Icon className={`w-4 h-4 mt-0.5 ${colorClass}`} />
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-medium text-sm">{resource.name}</h4>
                                  <Badge variant="secondary" className="text-xs font-light bg-muted/50 border-0">
                                    {resource.type.replace('_', ' ')}
                                  </Badge>
                                  {isSaved && (
                                    <Badge variant="secondary" className="text-xs font-light text-green-500 bg-green-500/10 border-0">
                                      Saved
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground mt-2">
                                  {resource.description}
                                </p>
                                <p className="text-xs text-muted-foreground mt-2">
                                  Source: {resource.source}
                                </p>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-auto p-1"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleSaveResource(resource)
                              }}
                              disabled={isSaved || isSaving}
                            >
                              {isSaving ? (
                                <span className="text-xs">Saving...</span>
                              ) : isSaved ? (
                                <span className="text-xs text-green-500">✓</span>
                              ) : (
                                <Save className="w-4 h-4" />
                              )}
                            </Button>
                          </div>
                        </Card>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Prompt Editor Modal */}
      {showPromptEditor && (
        <PromptEditorModal
          isOpen={showPromptEditor}
          onClose={() => setShowPromptEditor(false)}
          onSave={async (prompt) => {
            await onSavePrompt(prompt)
            setShowPromptEditor(false)
          }}
          initialData={{
            title,
            content,
            variables,
            workflow
          }}
          mode="create"
          title="Save Workflow Prompt"
          saveButtonText="Save Prompt"
          conversationId={conversationId}
        />
      )}

      {/* Resource Details Modal */}
      {selectedResource && (
        <Dialog open={!!selectedResource} onOpenChange={() => setSelectedResource(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {(() => {
                  const Icon = getResourceIcon(selectedResource.type)
                  const colorClass = RESOURCE_TYPE_COLORS[selectedResource.type]
                  return <Icon className={`w-5 h-5 ${colorClass}`} />
                })()}
                {selectedResource.name}
              </DialogTitle>
            </DialogHeader>
            
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium mb-1">Description</h3>
                  <p className="text-sm text-muted-foreground">{selectedResource.description}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium mb-1">Type</h3>
                  <Badge variant="secondary" className="font-light border-0 bg-muted/50">{selectedResource.type.replace('_', ' ')}</Badge>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium mb-1">Source</h3>
                  <p className="text-sm text-muted-foreground">{selectedResource.source}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-medium mb-1">Content Template</h3>
                  <pre className="bg-muted p-3 rounded-md text-xs overflow-x-auto">
                    {JSON.stringify(selectedResource.contentTemplate, null, 2)}
                  </pre>
                </div>
              </div>
            </ScrollArea>
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedResource(null)}>
                Close
              </Button>
              <Button 
                onClick={() => {
                  handleSaveResource(selectedResource)
                  setSelectedResource(null)
                }}
                disabled={savedResources.has(`${selectedResource.type}-${selectedResource.name}`)}
              >
                <Save className="w-4 h-4 mr-2" />
                Save Resource
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}