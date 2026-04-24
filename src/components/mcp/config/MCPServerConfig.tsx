import { useState, useCallback, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { mcpTestConnection, type MCPCapabilities, type MCPServer } from '@/lib/api'
import type { ServerTemplate } from '../MCPServerBrowser'
import { MCPServerConfigBase } from './MCPServerConfigBase'
import { MCPServerConfigNPM } from './MCPServerConfigNPM'
import { MCPServerConfigHTTP } from './MCPServerConfigHTTP'
import { useServerConfig } from '../utils/useServerConfig'
import { transformServerConfig, transformServerFromBackend } from '../utils/transformServerConfig'
import type { ServerConfig as TypedServerConfig, NPMServerConfig, HTTPServerConfig } from '../utils/MCPTypes'
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog'

// Re-export for backwards compatibility
export type ServerConfig = TypedServerConfig

export interface ConnectionTestResult {
  success: boolean
  capabilities?: MCPCapabilities
  error?: string
}

interface MCPServerConfigProps {
  template?: ServerTemplate
  editServer?: MCPServer | null
  onSave: (config: ServerConfig, testResult: ConnectionTestResult) => void | Promise<void>
  onCancel?: () => void  // Optional - handled by parent components
  onBack?: () => void  // Optional back navigation
  backLabel?: string  // Optional label for back button
  onDelete?: (serverId: string) => void | Promise<void>  // Delete callback for edit mode
}

export function MCPServerConfig({
  template,
  editServer,
  onSave,
  onCancel: _onCancel,  // Prefixed with underscore to indicate it's intentionally unused
  onBack,
  backLabel,
  onDelete
}: MCPServerConfigProps) {
  // Initialize form state
  const getInitialConfig = (): TypedServerConfig => {
    if (editServer) {
      return transformServerFromBackend(editServer)
    }

    if (template && template.config) {
      const firstConfig = Object.values(template.config)[0]
      if (firstConfig) {
        const npmConfig: NPMServerConfig = {
          type: 'package',
          name: template.name,
          packageName: firstConfig.args?.join(' ') || '',
          envVars: Object.entries(firstConfig.env || {}).map(([key, _value]) => ({
            key,
            value: '' // Empty values for templates
          }))
        }
        return npmConfig
      }
    }

    const defaultConfig: NPMServerConfig = {
      type: 'package',
      name: '',
      packageName: '',
      envVars: []
    }
    return defaultConfig
  }

  // Use the custom hook for state management
  const {
    config,
    setConfig,
    maskedEnvVars,
    maskedHeaders,
    addEnvVar,
    updateEnvVar,
    removeEnvVar,
    toggleEnvMask,
    addHeader,
    updateHeader,
    removeHeader,
    toggleHeaderMask,
    updateName,
    updatePackageName,
    updateUrl,
    isValid
  } = useServerConfig(getInitialConfig())

  const [isLoading, setIsLoading] = useState(false)
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)


  // Convert headers for display
  const headers = useMemo(() => {
    if (config.type === 'http-streamable' && config.headers) {
      return Object.entries(config.headers).map(([key, value]) => ({ key, value }))
    }
    return []
  }, [config])

  // Header handlers wrapper for indexed operations
  const updateHeaderIndexed = useCallback((index: number, field: 'key' | 'value', value: string) => {
    const oldKey = headers[index]?.key
    if (field === 'key' && oldKey) {
      removeHeader(oldKey)
    }
    updateHeader(field === 'key' ? value : headers[index].key, field === 'value' ? value : headers[index].value)
  }, [headers, updateHeader, removeHeader])

  const removeHeaderIndexed = useCallback((index: number) => {
    const key = headers[index]?.key
    if (key) removeHeader(key)
  }, [headers, removeHeader])

  // Test connection
  const handleTest = async () => {
    if (!isValid()) return

    setIsLoading(true)
    setTestResult(null)

    try {
      const testConfig = transformServerConfig(config)
      const capabilities = await mcpTestConnection(testConfig as any)

      const result: ConnectionTestResult = {
        success: true,
        capabilities
      }

      setTestResult(result)
    } catch (error) {
      console.error('Connection test failed:', error)
      setTestResult({
        success: false,
        error: error instanceof Error ? error.message : 'Connection test failed'
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Handle save
  const handleSave = async () => {
    if (!testResult?.success) {
      setTestResult({
        success: false,
        error: 'Please test the connection before saving'
      })
      return
    }

    setIsSaving(true)
    try {
      await onSave(config, testResult)
    } finally {
      setIsSaving(false)
    }
  }

  // Handle server type change
  const handleTypeChange = (newType: 'package' | 'http-streamable') => {
    if (newType === 'http-streamable') {
      const httpConfig: HTTPServerConfig = {
        type: 'http-streamable',
        name: config.name,
        url: '',
        headers: { 'Authorization': '' },
        envVars: config.envVars
      }
      setConfig(httpConfig)
    } else {
      const npmConfig: NPMServerConfig = {
        type: 'package',
        name: config.name,
        packageName: '',
        envVars: config.envVars
      }
      setConfig(npmConfig)
    }
    setTestResult(null)
  }

  const isTemplate = !!template && !editServer
  const isEditMode = !!editServer

  // Handle delete confirmation
  const handleDeleteConfirm = async () => {
    if (editServer && onDelete) {
      setIsDeleting(true)
      try {
        await onDelete(editServer.id.toString())
      } finally {
        setIsDeleting(false)
      }
    }
    setShowDeleteDialog(false)
  }

  return (
    <>
      {/* Back button for edit mode (when coming from main view) */}
      {onBack && (
        <Button
          variant="ghost"
          onClick={onBack}
          className="mb-6 -ml-1"
        >
          ← {backLabel || 'Back'}
        </Button>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              {isEditMode ? 'Edit Server Configuration' : (isTemplate ? 'Configure Server' : 'Add Custom Server')}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {isEditMode
                ? `Update the configuration for ${editServer?.name || 'this server'}`
                : (isTemplate
                  ? `Set up ${template?.name || 'this server'} with your credentials`
                  : 'Configure a custom MCP server connection'
                )}
            </p>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
        {/* Base configuration (name, type, env vars) */}
        <MCPServerConfigBase
          name={config.name}
          onNameChange={updateName}
          isNameLocked={false}
          serverType={config.type}
          onTypeChange={handleTypeChange}
          isTypeLocked={isTemplate}
          envVars={config.envVars}
          maskedEnvVars={maskedEnvVars}
          onAddEnvVar={addEnvVar}
          onUpdateEnvVar={updateEnvVar}
          onRemoveEnvVar={removeEnvVar}
          onToggleEnvMask={toggleEnvMask}
          isEnvVarsLocked={isTemplate}
          isTemplate={isTemplate}
          disabled={isSaving}
        />

        {/* NPM-specific configuration */}
        {config.type === 'package' && (
          <MCPServerConfigNPM
            packageName={(config as NPMServerConfig).packageName}
            onPackageNameChange={updatePackageName}
            isLocked={isTemplate}
            disabled={isSaving}
          />
        )}

        {/* HTTP-specific configuration */}
        {config.type === 'http-streamable' && (
          <MCPServerConfigHTTP
            url={(config as HTTPServerConfig).url}
            onUrlChange={updateUrl}
            headers={headers}
            maskedHeaders={maskedHeaders}
            onAddHeader={addHeader}
            onUpdateHeader={updateHeaderIndexed}
            onRemoveHeader={removeHeaderIndexed}
            onToggleHeaderMask={toggleHeaderMask}
            isLocked={isTemplate}
            disabled={isSaving}
          />
        )}


        {/* Footer with Delete, Test Result, and Action Buttons */}
        <div className="flex items-center justify-between pt-4">
          {/* Left side - Delete button (edit mode) or Test Result */}
          <div className="flex items-center gap-3">
            {/* Delete Button - Only in Edit Mode */}
            {isEditMode && onDelete && (
              <Button
                variant="destructive"
                onClick={() => setShowDeleteDialog(true)}
                disabled={isDeleting || isSaving}
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Delete Server'
                )}
              </Button>
            )}

            {/* Test Result */}
            {testResult && (
              <div className="flex items-center gap-2 text-sm">
                {testResult.success ? (
                  <>
                    <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-500" />
                    <span className="text-green-600 dark:text-green-500 font-medium">
                      Connection successful
                    </span>
                    {testResult.capabilities && (
                      <span className="text-muted-foreground">
                        • {testResult.capabilities.tools.length} tools discovered
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-500" />
                    <span className="text-red-600 dark:text-red-500 font-medium">
                      Connection failed
                    </span>
                    <span className="text-muted-foreground">• {testResult.error}</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Right side - Test and Save Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={!isValid() || isLoading || isSaving}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                'Test Connection'
              )}
            </Button>
            <Button
              onClick={handleSave}
              disabled={!testResult?.success || isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                editServer ? 'Update Server' : 'Save Server'
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>

    {/* Delete Confirmation Dialog */}
    {isEditMode && (
      <ConfirmationDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={handleDeleteConfirm}
        title="Delete Server"
        description={`Are you sure you want to delete "${editServer?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
      />
    )}
    </>
  )
}