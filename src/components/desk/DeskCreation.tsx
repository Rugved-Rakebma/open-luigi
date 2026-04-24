import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { MCPServerBrowser, type ServerTemplate } from '@/components/mcp'
import { MCPServerConfig, SupportedServerConfig, type ServerConfig, type ConnectionTestResult } from '@/components/mcp'
import { transformServerConfig } from '@/components/mcp/utils/transformServerConfig'
import { DeskConfigForm } from './DeskConfigForm'
import { MagicButton } from '@/components/ui/MagicButton'
import { AppLogo } from '@/components/ui/app-logo'
import { generateWorkspaceEnrichment } from '@/lib/magic-operations'
import { Loader2, X, ArrowLeft } from 'lucide-react'
import { createDesk, mcpAddServer } from '@/lib/api'
import { useDesk } from '@/contexts/DeskContext'
import { ProviderApiKeySettings } from '@/components/settings/ProviderApiKeySettings'

interface DeskCreationProps {
  onClose?: () => void
  isOnboarding?: boolean
  onComplete?: () => void
}

interface ConfiguredServer {
  name: string
  config: ServerConfig
  testResult: ConnectionTestResult
  isVerified: boolean
}

type Step = 'apikey' | 'browser' | 'config' | 'desk'

export function DeskCreation({ onClose, isOnboarding = false, onComplete }: DeskCreationProps) {
  const [currentStep, setCurrentStep] = useState<Step>(isOnboarding ? 'apikey' : 'browser')
  const { state, refreshDesks, selectDesk } = useDesk()

  // Server Selection
  const [selectedTemplate, setSelectedTemplate] = useState<ServerTemplate | null>(null)
  const [selectedServer, setSelectedServer] = useState<ConfiguredServer | null>(null)
  const [templateCredentials, setTemplateCredentials] = useState<Record<string, string>>({})

  // Step 3: Desk Configuration
  const [deskName, setDeskName] = useState('')
  const [deskCategory, setDeskCategory] = useState('')
  const [deskDescription, setDeskDescription] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [workflowStarters, setWorkflowStarters] = useState<string[]>([])
  const [contextKeys, setContextKeys] = useState<Array<{ key: string; description: string }>>([])

  // Loading state for magic generation
  const [isGenerating, setIsGenerating] = useState(false)

  // Loading state for desk creation
  const [isCreating, setIsCreating] = useState(false)

  // Handle template selection
  const handleTemplateSelect = (template: ServerTemplate) => {
    setSelectedTemplate(template)
    setCurrentStep('config')
  }

  // Handle custom server selection
  const handleCustomSelect = () => {
    setSelectedTemplate(null)
    setCurrentStep('config')
  }

  // Handle server configuration completion
  const handleServerComplete = (config: ServerConfig, testResult: ConnectionTestResult) => {
    setSelectedServer({
      name: config.name,
      config,
      testResult,
      isVerified: true
    })
    // Auto-advance to desk configuration after successful server configuration
    setCurrentStep('desk')
  }

  // Handle prefilled server completion
  const handlePrefilledComplete = async (config: ServerConfig, capabilities: any, generatedDeskConfig: {
    deskName: string
    deskCategory: string
    deskDescription: string
    systemPrompt: string
    workflowStarters?: string[]
    contextKeys?: Array<{ key: string; description: string }>
  }) => {
    setSelectedServer({
      name: config.name,
      config,
      testResult: { success: true, capabilities },
      isVerified: true
    })
    // Auto-populate all desk configuration fields if generated
    if (generatedDeskConfig) {
      setDeskName(generatedDeskConfig.deskName)
      setDeskCategory(generatedDeskConfig.deskCategory)
      setDeskDescription(generatedDeskConfig.deskDescription)
      setSystemPrompt(generatedDeskConfig.systemPrompt)
      setWorkflowStarters(generatedDeskConfig.workflowStarters || [])
      setContextKeys(generatedDeskConfig.contextKeys || [])
    }
    // Auto-advance to desk configuration after successful server configuration
    setCurrentStep('desk')
  }


  // Generate all desk configuration fields with AI
  const handleMagicButtonClick = async () => {
    if (!selectedServer?.isVerified) return

    setIsGenerating(true)
    try {
      const config = await generateWorkspaceEnrichment(
        {
          name: selectedServer.name,
          packageName: selectedServer.config.type === 'package'
            ? (selectedServer.config as any).packageName || ''
            : '',
          // Template servers have descriptions, custom servers rely on tool descriptions
          description: selectedTemplate?.description || ''
        },
        {
          // Tool descriptions provide primary context for workspace enrichment
          tools: selectedServer.testResult?.capabilities?.tools?.map((t: any) => ({
            name: t.name,
            description: t.description
          })) || [],
          resources: selectedServer.testResult?.capabilities?.resources || [],
          prompts: selectedServer.testResult?.capabilities?.prompts || []
        },
        state.activeDesk?.id || 'default'
      )

      // Update all 4 fields with generated configuration
      setDeskName(config.deskName)
      setDeskCategory(config.deskCategory)
      setDeskDescription(config.deskDescription)
      setSystemPrompt(config.systemPrompt)
    } catch (error) {
      console.error('Failed to generate desk configuration:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  // Navigation handlers

  const handlePrevious = () => {
    if (currentStep === 'desk') {
      setCurrentStep('config')
    } else if (currentStep === 'config') {
      setCurrentStep('browser')
    } else if (currentStep === 'browser' && isOnboarding) {
      setCurrentStep('apikey')
    }
  }


  const handleCancel = () => {
    if (isOnboarding) {
      console.log('Cannot cancel during onboarding')
      return
    }
    if (onClose) {
      onClose()
    }
  }

  const handleCreateDesk = async () => {
    setIsCreating(true)

    try {
      // Prepare enriched workspace data for mcp_config field
      const enrichedData = {
        workflowStarters: workflowStarters || [],
        contextKeys: contextKeys || []
      }

      // Step 1: Create the desk with enriched data
      const newDesk = await createDesk(
        deskName.trim(),
        deskCategory || 'personal',
        deskDescription.trim() || '',
        systemPrompt.trim() || '',
        JSON.stringify(enrichedData) // Pass enriched data as JSON string
      )

      console.log('✅ Desk created:', newDesk)

      // Step 2: Save MCP server if configured
      if (selectedServer?.isVerified && selectedServer.config) {
        try {
          const configToSave = transformServerConfig(selectedServer.config)
          await mcpAddServer(newDesk.id, configToSave as any)
        } catch (error) {
          console.error('Failed to add MCP server:', error)
          // Continue with desk creation even if server fails
        }
      }

      // Step 3: Refresh and select the new desk
      await refreshDesks()

      selectDesk(newDesk)

      // Step 4: Complete the flow
      if (onComplete) {
        onComplete()
      } else if (onClose) {
        onClose()
      }

    } catch (error) {
      console.error('Failed to create desk:', error)
    } finally {
      setIsCreating(false)
    }
  }

  // Step sub-heading
  const getStepSubHeading = () => {
    switch (currentStep) {
      case 'apikey': return 'Add your API key to get started'
      case 'browser': return 'Select the tools you want to use in this space'
      case 'config': return 'Provide your credentials and connect your account'
      case 'desk': return 'Finalize Workspace information and behavior instructions'
      default: return ''
    }
  }


  // Check if we can proceed to next step
  const canProceed = () => {
    switch (currentStep) {
      case 'browser': return false // Server selection auto-advances
      case 'config': return false // Server configuration auto-advances
      case 'desk': return deskName.trim().length > 0
      default: return false
    }
  }

  // Render step indicator
  const renderStepIndicator = () => {
    const totalSteps = isOnboarding ? 4 : 3
    const stepNumber = isOnboarding
      ? (currentStep === 'apikey' ? 1 : currentStep === 'browser' ? 2 : currentStep === 'config' ? 3 : 4)
      : (currentStep === 'browser' ? 1 : currentStep === 'config' ? 2 : 3)
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span>Step {stepNumber} of {totalSteps}</span>
      </div>
    )
  }

  // Render current step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 'apikey':
        return (
          <div className="h-full overflow-y-auto px-8 py-6">
            <div className="max-w-2xl mx-auto space-y-8">
              <div className="text-center space-y-2">
                <h3 className="text-lg font-semibold">Configure your AI Provider</h3>
                <p className="text-sm text-muted-foreground">
                  Add at least one API key to enable AI chat. You can add more later in Settings.
                </p>
              </div>

              <div className="space-y-6">
                <ProviderApiKeySettings provider="anthropic" compact={false} />
                <div className="border-t" />
                <ProviderApiKeySettings provider="gemini" compact={false} />
                <div className="border-t" />
                <ProviderApiKeySettings provider="openai" compact={false} />
              </div>
            </div>
          </div>
        )
      case 'browser':
        return (
          <div className="h-full overflow-y-auto px-8 py-6">
            <div className="max-w-4xl mx-auto">
              <MCPServerBrowser
                onSelectTemplate={handleTemplateSelect}
                onSelectCustom={handleCustomSelect}
              />
            </div>
          </div>
        )
      case 'config':
        return (
          <div className="h-full overflow-y-auto px-8 py-6">
            <div className="max-w-4xl mx-auto">
              <Button
                variant="ghost"
                onClick={() => setCurrentStep('browser')}
                className="mb-6 -ml-1"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Selection
              </Button>
              {selectedTemplate ? (
                <SupportedServerConfig
                  template={selectedTemplate}
                  initialCredentials={templateCredentials}
                  onCredentialsChange={setTemplateCredentials}
                  onSave={(config, capabilities, deskConfig) => {
                    handlePrefilledComplete(config, capabilities, deskConfig)
                    setTemplateCredentials({}) // Clear after successful save
                  }}
                />
              ) : (
                <MCPServerConfig
                  onSave={handleServerComplete}
                  onCancel={handlePrevious}
                />
              )}
            </div>
          </div>
        )
      case 'desk':
        return (
          <div className="h-full overflow-y-auto">
            <div className="max-w-4xl mx-auto px-8 py-6">
              {renderDeskConfig()}
            </div>
          </div>
        )
      default:
        return null
    }
  }

  // Step 2: Desk Configuration
  const renderDeskConfig = () => (
    <DeskConfigForm
      deskName={deskName}
      deskCategory={deskCategory}
      deskDescription={deskDescription}
      systemPrompt={systemPrompt}
      onDeskNameChange={setDeskName}
      onDeskCategoryChange={setDeskCategory}
      onDeskDescriptionChange={setDeskDescription}
      onSystemPromptChange={setSystemPrompt}
      disabled={isGenerating}
    />
  )

  return (
    <div className="h-full flex flex-col bg-background/50">
      {/* Fixed Header - Always visible for both steps */}
      <div className="px-6 py-4 border-b bg-background">
        <div className="flex items-center justify-between">
          {/* Left side - Logo and title */}
          <div className="flex items-center gap-4">
            {/* Logo - height matches the two lines of text */}
            <AppLogo
              className="text-primary"
              height={40}
              width={40}
            />
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-semibold">Setup your Workspace</h2>
              <span className="text-muted-foreground">•</span>
              <p className="text-sm text-muted-foreground">{getStepSubHeading()}</p>
            </div>
          </div>

          {/* Right side - Magic button or close */}
          <div className="flex items-center gap-3">
            {currentStep === 'desk' && selectedServer?.isVerified && (
              <MagicButton
                text="Generate"
                onClick={handleMagicButtonClick}
                isLoading={isGenerating}
              />
            )}
            {!isOnboarding && onClose && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCancel}
                className="h-9 w-9"
              >
                <X className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {renderStepContent()}
      </div>

      {/* Fixed Footer - Always visible for both steps */}
      <div className="flex justify-between items-center px-6 py-4 border-t bg-background">
        {/* Left side - Step indicator */}
        {renderStepIndicator()}

        {/* Right side - Navigation buttons or info */}
        <div className="flex items-center gap-3">
          {/* API key step - Continue button */}
          {currentStep === 'apikey' && (
            <>
              <span className="text-xs text-muted-foreground">
                At least one API key is needed for chat to work
              </span>
              <Button onClick={() => setCurrentStep('browser')}>
                Continue
              </Button>
            </>
          )}

          {/* Browser/Config steps - Info message */}
          {(currentStep === 'browser' || currentStep === 'config') && (
            <span className="text-sm text-muted-foreground">
              {currentStep === 'browser' ? 'Select a server to continue' : 'Configure and test server to continue'}
            </span>
          )}

          {/* Desk step - Navigation buttons */}
          {currentStep === 'desk' && (
            <>
              <Button variant="ghost" onClick={handlePrevious}>
                Back
              </Button>
              <Button
                onClick={handleCreateDesk}
                disabled={isCreating || !canProceed()}
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  'Continue'
                )}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}