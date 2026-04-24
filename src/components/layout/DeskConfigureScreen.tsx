import { useState, useEffect } from 'react'
import { ScreenHeader } from './ScreenHeader'
import { Button } from '@/components/ui/button'
import { Plus, CheckCircle, XCircle, AlertCircle, ChevronRight, Loader2, ArrowLeft, Trash2 } from 'lucide-react'
import { DeskConfigForm } from '@/components/desk/DeskConfigForm'
import { ConfirmDeskDeletionDialog } from '@/components/desk/ConfirmDeskDeletionDialog'
import { MCPServerBrowser, type ServerTemplate } from '@/components/mcp'
import { MCPServerConfig, SupportedServerConfig, type ServerConfig, type ConnectionTestResult } from '@/components/mcp'
import { useDesk, useDesks } from '@/contexts/DeskContext'
import { useMCPServerData, useMCPServerActions } from '@/hooks/useMCPServers'
import { updateDesk } from '@/lib/api'
import { useError } from '@/contexts/ErrorContext'
import { ErrorType } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { MagicButton } from '@/components/ui/MagicButton'
import { generateWorkspaceEnrichment } from '@/lib/magic-operations'
import { transformServerConfig } from '@/components/mcp/utils/transformServerConfig'
import type { MCPServer, ServerConnectionState } from '@/lib/api'

interface DeskConfigureScreenProps {
  deskId: string
}

type ViewMode = 'main' | 'browser' | 'config'

interface ExtendedMCPServer extends MCPServer {
  status?: ServerConnectionState
  capabilities?: any
}

export function DeskConfigureScreen({ deskId }: DeskConfigureScreenProps) {
  const { desks, refreshDesks } = useDesks()
  const { deleteDesk } = useDesk()
  const { servers: storeServers, statuses } = useMCPServerData(deskId)
  const actions = useMCPServerActions(deskId)
  const { showError } = useError()

  // Create extended servers with status and capabilities
  const servers: ExtendedMCPServer[] = storeServers.map(server => ({
    ...server,
    status: statuses[server.id.toString()],
    capabilities: statuses[server.id.toString()]?.capabilities
  }))

  // Find current desk
  const currentDesk = desks.find(d => d.id === deskId)

  // Form state
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [hasChanges, setHasChanges] = useState(false)

  // View state
  const [view, setView] = useState<ViewMode>('main')
  const [previousView, setPreviousView] = useState<'main' | 'browser'>('main')
  const [selectedTemplate, setSelectedTemplate] = useState<ServerTemplate | null>(null)
  const [editingServer, setEditingServer] = useState<ExtendedMCPServer | null>(null)
  const [templateCredentials, setTemplateCredentials] = useState<Record<string, string>>({})

  // Delete confirmation state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  // Initialize form with current desk data
  useEffect(() => {
    if (currentDesk) {
      setName(currentDesk.name)
      setCategory(currentDesk.category)
      setDescription(currentDesk.description || '')
      setSystemPrompt(currentDesk.systemPrompt || '')
      setHasChanges(false)
    }
  }, [currentDesk])

  // Track changes
  useEffect(() => {
    if (!currentDesk) return

    const changed =
      name !== currentDesk.name ||
      category !== currentDesk.category ||
      description !== (currentDesk.description || '') ||
      systemPrompt !== (currentDesk.systemPrompt || '')

    setHasChanges(changed)
  }, [name, category, description, systemPrompt, currentDesk])

  // Save changes
  const handleSave = async () => {
    if (!currentDesk || !hasChanges) return

    setIsSaving(true)
    try {
      await updateDesk(currentDesk.id, name, category, description, systemPrompt)
      await refreshDesks()
      setHasChanges(false)
    } catch (error) {
      console.error('Failed to update desk:', error)
      showError(ErrorType.UNKNOWN, 'Failed to update workspace configuration')
    } finally {
      setIsSaving(false)
    }
  }

  // Generate configuration with AI
  const handleMagicGeneration = async () => {
    setIsGenerating(true)
    try {
      let serverInfo = {
        name: currentDesk?.name || 'General Workspace',
        packageName: 'general',
        description: currentDesk?.description || 'A general purpose workspace'
      }

      let capabilities = {
        tools: [],
        resources: [],
        prompts: []
      }

      // If servers are connected, use their capabilities
      if (servers && servers.length > 0) {
        const firstServer = servers[0]
        const serverCapabilities = (firstServer as any).capabilities || {}
        serverInfo = {
          name: firstServer.name,
          packageName: firstServer.name,
          description: `MCP server providing ${serverCapabilities.tools?.length || 0} tools`
        }
        capabilities = {
          tools: serverCapabilities.tools?.map((t: any) => ({
            name: t.name,
            description: t.description
          })) || [],
          resources: serverCapabilities.resources || [],
          prompts: serverCapabilities.prompts || []
        }
      }

      const enrichment = await generateWorkspaceEnrichment(serverInfo, capabilities, '')

      setName(enrichment.deskName)
      setCategory(enrichment.deskCategory)
      setDescription(enrichment.deskDescription)
      setSystemPrompt(enrichment.systemPrompt)
    } catch (error) {
      console.error('Failed to generate configuration:', error)
      showError(ErrorType.UNKNOWN, 'Failed to generate configuration')
    } finally {
      setIsGenerating(false)
    }
  }

  // Get server status
  const getServerStatus = (serverId: string) => {
    const status = statuses[serverId]
    if (!status || status.status === 'Disconnected') {
      return { icon: XCircle, color: 'text-red-500', text: 'Offline' }
    }
    if (status.status === 'Connected') {
      return { icon: CheckCircle, color: 'text-green-500', text: 'Connected' }
    }
    if (status.status === 'Connecting') {
      return { icon: Loader2, color: 'text-yellow-500', text: 'Connecting' }
    }
    return { icon: XCircle, color: 'text-red-500', text: 'Error' }
  }

  // Handle server management
  const handleAddConnection = () => {
    setPreviousView('main')
    setSelectedTemplate(null)
    setEditingServer(null)
    setView('browser')
  }

  const handleEditServer = (server: ExtendedMCPServer) => {
    setEditingServer(server)
    setSelectedTemplate(null)
    setPreviousView('main')
    setView('config')
  }

  const handleTemplateSelect = (template: ServerTemplate) => {
    setSelectedTemplate(template)
    setPreviousView('browser')
    setView('config')
  }

  const handleCustomSelect = () => {
    setSelectedTemplate(null)
    setPreviousView('browser')
    setView('config')
  }

  const handleBack = () => {
    if (view === 'config') {
      setView(previousView)
      if (previousView === 'main') {
        setEditingServer(null)
        setSelectedTemplate(null)
      }
    } else if (view === 'browser') {
      setView('main')
      setSelectedTemplate(null)
    }
  }

  const handleServerConfigComplete = async (config: ServerConfig, _testResult: ConnectionTestResult) => {
    try {
      const configToSave = transformServerConfig(config) as any

      if (editingServer) {
        // Edit mode: Check if server was connected
        const server = servers.find(s => s.id === editingServer.id)
        const wasConnected = server?.status?.status === 'Connected'

        // Disconnect if connected
        if (wasConnected) {
          await actions.disconnectServer(editingServer.id.toString())
        }

        // Update server config
        await actions.updateServer(editingServer.id, configToSave)

        // Reconnect if was connected
        if (wasConnected) {
          await actions.connectServer(editingServer.id.toString())
        }
      } else {
        // Add mode: Create new server
        await actions.addServer(configToSave)
      }

      setView('main')
      setEditingServer(null)
      setSelectedTemplate(null)
    } catch (error) {
      console.error('Failed to save MCP server:', error)
      showError(ErrorType.NETWORK, 'Failed to save MCP server')
    }
  }

  // Handle desk deletion
  const handleDeleteDesk = async () => {
    if (!currentDesk) return

    try {
      await deleteDesk(currentDesk.id)
      // User will be automatically redirected to another desk by DeskContext
    } catch (error) {
      console.error('Failed to delete desk:', error)
      showError(ErrorType.UNKNOWN, 'Failed to delete workspace')
    }
  }

  // Render main view content
  const renderMainView = () => (
    <div className="flex-1 overflow-auto p-8">
      <div className="max-w-4xl mx-auto space-y-8">
          {/* Desk Configuration */}
          <div className="space-y-4">
            <div className="flex justify-end">
              <MagicButton
                text="Generate with AI"
                onClick={handleMagicGeneration}
                isLoading={isGenerating}
              />
            </div>

            <DeskConfigForm
              deskName={name}
              deskCategory={category}
              deskDescription={description}
              systemPrompt={systemPrompt}
              onDeskNameChange={setName}
              onDeskCategoryChange={setCategory}
              onDeskDescriptionChange={setDescription}
              onSystemPromptChange={setSystemPrompt}
              disabled={isSaving || isGenerating}
            />

              {hasChanges && (
                <div className="flex justify-end">
                  <Button
                    onClick={handleSave}
                    disabled={isSaving}
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Changes'
                    )}
                  </Button>
                </div>
              )}
          </div>

          {/* Connections */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Connections</h2>
                <p className="text-sm text-muted-foreground">Manage MCP servers and external services that power your workspace</p>
              </div>
              <Button onClick={handleAddConnection} size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Add Connection
              </Button>
            </div>

            {servers.length === 0 ? (
              <div className="text-center py-8 px-4 rounded-lg border border-dashed">
                <p className="text-sm text-muted-foreground mb-3">
                  No connections configured yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Add MCP servers to enhance your workspace with tools and capabilities
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {servers.map((server) => {
                  const status = getServerStatus(server.id.toString())
                  const serverStatus = statuses[server.id.toString()]
                  const toolCount = serverStatus?.capabilities?.tools?.length || 0
                  const isDisconnected = !serverStatus || serverStatus.status === 'Disconnected'
                  const hasError = serverStatus?.status === 'Error'

                  return (
                    <button
                      key={server.id}
                      onClick={() => handleEditServer(server)}
                      className="w-full p-4 rounded-lg border hover:bg-muted/50 transition-colors text-left group"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <status.icon className={cn("h-5 w-5", status.color)} />
                          <div>
                            <div className="font-medium">{server.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {isDisconnected ? (
                                hasError ? (
                                  <span className="flex items-center gap-1 text-red-500">
                                    <AlertCircle className="h-3 w-3" />
                                    Connection failed
                                  </span>
                                ) : (
                                  'Not connected'
                                )
                              ) : (
                                `${toolCount} tools available`
                              )}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Delete Workspace Section - Hidden for Help Desk */}
          {currentDesk?.name !== 'Help Desk' && (
            <div className="flex items-start justify-between pt-8 border-t">
              <div>
                <h2 className="text-lg font-semibold text-red-600">Danger Zone</h2>
                <p className="text-sm text-muted-foreground">Permanently delete this workspace and all associated data</p>
              </div>

              <Button
                variant="destructive"
                size="sm"
                onClick={() => setShowDeleteDialog(true)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Workspace
              </Button>
            </div>
          )}
      </div>
    </div>
  )

  // Render browser view
  const renderBrowserView = () => (
    <div className="flex-1 overflow-y-auto">
      <div className="px-8 py-6">
        <div className="max-w-4xl mx-auto">
          <MCPServerBrowser
            onSelectTemplate={handleTemplateSelect}
            onSelectCustom={handleCustomSelect}
            onBack={handleBack}
          />
        </div>
      </div>
    </div>
  )

  // Render config view
  const renderConfigView = () => (
    <div className="flex-1 overflow-y-auto">
      <div className="px-8 py-6">
        <div className="max-w-4xl mx-auto">
        {previousView === 'browser' && (
          <Button
            variant="ghost"
            onClick={() => {
              setView('browser')
              // Keep selectedTemplate and credentials for going back
            }}
            className="mb-6 -ml-1"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Selection
          </Button>
        )}
        {selectedTemplate ? (
          <SupportedServerConfig
            template={selectedTemplate}
            initialCredentials={templateCredentials}
            onCredentialsChange={setTemplateCredentials}
            onSave={async (config, capabilities, _systemPrompt) => {
              await handleServerConfigComplete(config, { success: true, capabilities })
              setTemplateCredentials({}) // Clear after successful save
              // Note: systemPrompt could be saved here if needed for workspace config
            }}
          />
        ) : (
          <MCPServerConfig
            editServer={editingServer}
            onSave={handleServerConfigComplete}
            onBack={previousView === 'main' ? handleBack : undefined}
            backLabel={previousView === 'main' ? 'Back to Workspace' : undefined}
            onDelete={async (serverId: string) => {
              await actions.deleteServer(parseInt(serverId))
              setView('main')
              setEditingServer(null)
            }}
          />
        )}
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full">
      <ScreenHeader
        title="Configure The Workspace"
        subtitle="Customize your workspace settings and manage MCP server connections"
      />

      {view === 'main' && renderMainView()}
      {view === 'browser' && renderBrowserView()}
      {view === 'config' && renderConfigView()}

      {/* Delete Confirmation Dialog */}
      {currentDesk && (
        <ConfirmDeskDeletionDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          deskId={currentDesk.id}
          deskName={currentDesk.name}
          onConfirm={handleDeleteDesk}
        />
      )}
    </div>
  )
}