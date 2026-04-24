import { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  AlertCircle,
  AlertTriangle,
  Loader2,
  Package,
  Globe,
  Eye,
  EyeOff,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Key,
  User
} from 'lucide-react'
import { AppLogo } from '@/components/ui/app-logo'
import { LogoImage } from '@/components/ui/LogoImage'
import {
  mcpTestConnection,
  type MCPCapabilities,
  searchVaultByProvider,
  getVaultCredential,
  type VaultCredentialInfo
} from '@/lib/api'
import { generateWorkspaceEnrichment } from '@/lib/magic-operations'
import type { ServerTemplate } from './MCPServerBrowser'
import { transformServerConfig } from './utils/transformServerConfig'
import { type NPMServerConfig, HTTPServerConfig } from './utils/MCPTypes'

interface SupportedServerConfigProps {
  template: ServerTemplate
  onSave: (config: NPMServerConfig | HTTPServerConfig, capabilities: MCPCapabilities, workspaceEnrichment: {
    deskName: string
    deskCategory: string
    deskDescription: string
    systemPrompt: string
    workflowStarters?: string[]
    contextKeys?: Array<{ key: string; description: string }>
  }) => void | Promise<void>
  initialCredentials?: Record<string, string>
  onCredentialsChange?: (credentials: Record<string, string>) => void
}

interface CredentialField {
  key: string
  value: string
  masked: boolean
}

interface Tool {
  name: string
  description?: string
}

export function SupportedServerConfig({
  template,
  onSave,
  initialCredentials,
  onCredentialsChange
}: SupportedServerConfigProps) {
  // Extract config from template
  const serverConfig = template.config ? Object.values(template.config)[0] : undefined

  if (!serverConfig) {
    throw new Error('Template configuration is missing')
  }

  // Detect HTTP server by multiple methods
  const isHttpStreamable =
    serverConfig.command === 'http' ||
    template.metadata?.transportMethod === 'http' ||
    !!serverConfig.url

  // Extract URL template variables (e.g., {FIRECRAWL_API_KEY} from URL)
  const extractUrlTemplateVars = (url: string): string[] => {
    const matches = url.match(/\{([^}]+)\}/g)
    return matches ? matches.map(match => match.slice(1, -1)) : []
  }

  // Initialize credentials from env vars, headers, or URL template
  const initializeCredentials = (): CredentialField[] => {
    if (!serverConfig) return []

    let credentialKeys: string[] = []

    if (serverConfig.url) {
      // HTTP server with URL template - extract variables from URL
      credentialKeys.push(...extractUrlTemplateVars(serverConfig.url))
    }

    if (serverConfig.headers) {
      // HTTP server with header templates - extract variables from headers
      Object.values(serverConfig.headers).forEach(headerValue => {
        credentialKeys.push(...extractUrlTemplateVars(headerValue))
      })
    }

    if (serverConfig.env && !serverConfig.url && !serverConfig.headers) {
      // NPM package with env vars (only if not HTTP server)
      credentialKeys.push(...Object.keys(serverConfig.env))
    }

    // Remove duplicates
    const uniqueKeys = [...new Set(credentialKeys)]

    return uniqueKeys.map(key => ({
      key,
      value: initialCredentials?.[key] || '',
      masked: true
    }))
  }

  const [credentials, setCredentials] = useState<CredentialField[]>(initializeCredentials())
  const [isDiscovering, setIsDiscovering] = useState(true)
  const [discoveryResult, setDiscoveryResult] = useState<{
    success: boolean
    capabilities?: MCPCapabilities
    error?: string
  } | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [showTools, setShowTools] = useState(false)
  const [workspaceEnrichment, setWorkspaceEnrichment] = useState<{
    deskName: string
    deskCategory: string
    deskDescription: string
    systemPrompt: string
    workflowStarters?: string[]
    contextKeys?: Array<{ key: string; description: string }>
  } | null>(null)
  const [isGeneratingConfig, setIsGeneratingConfig] = useState(false)
  const [hasCompletedGeneration, setHasCompletedGeneration] = useState(false)
  const [showSystemPrompt, setShowSystemPrompt] = useState(false)
  const [enrichmentError, setEnrichmentError] = useState<string | null>(null)

  // Vault discovery state
  const [isSearchingVault, setIsSearchingVault] = useState(false)
  const [foundVaultCredentials, setFoundVaultCredentials] = useState<VaultCredentialInfo[]>([])
  const [hasSearchedVault, setHasSearchedVault] = useState(false)
  const [showVaultDropdown, setShowVaultDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Constants
  const MAX_VISIBLE_TOOLS = 20

  // Build test configuration with real or dummy credentials
  const buildTestConfig = useCallback((useRealCredentials: boolean) => {
    if (serverConfig.url || serverConfig.headers) {
      // HTTP server with URL and/or header templates
      let testUrl = serverConfig.url || ''

      // Replace template variables in URL
      if (serverConfig.url) {
        const urlVars = extractUrlTemplateVars(serverConfig.url)
        urlVars.forEach(varName => {
          const cred = credentials.find(c => c.key === varName)
          const value = useRealCredentials && cred?.value
            ? cred.value
            : 'dummy_value_for_testing'
          testUrl = testUrl.replace(`{${varName}}`, value)
        })
      }

      // Replace template variables in headers
      const testHeaders: Record<string, string> = {}
      if (serverConfig.headers) {
        Object.entries(serverConfig.headers).forEach(([headerKey, headerValue]) => {
          let resolvedValue = headerValue
          const headerVars = extractUrlTemplateVars(headerValue)
          headerVars.forEach(varName => {
            const cred = credentials.find(c => c.key === varName)
            const value = useRealCredentials && cred?.value
              ? cred.value
              : 'dummy_value_for_testing'
            resolvedValue = resolvedValue.replace(`{${varName}}`, value)
          })
          testHeaders[headerKey] = resolvedValue
        })
      }

      return {
        type: 'http-streamable' as const,
        name: template.name,
        url: testUrl,
        headers: testHeaders,
        envVars: []
      }
    } else {
      // NPM package (stdio transport)
      return {
        type: 'package' as const,
        name: template.name,
        packageName: serverConfig.args?.join(' ') || '',
        envVars: Object.keys(serverConfig.env || {}).map(key => {
          const cred = credentials.find(c => c.key === key)
          return {
            key,
            value: useRealCredentials && cred?.value ? cred.value : 'dummy_value_for_testing'
          }
        })
      }
    }
  }, [credentials, serverConfig, template.name])

  // Run discovery with real or dummy credentials
  const runDiscovery = useCallback(async (useRealCredentials: boolean) => {
    if (import.meta.env.DEV) {
      console.log(`🔍 [Discovery] Starting for ${template.name} with ${useRealCredentials ? 'REAL' : 'DUMMY'} credentials`)
    }
    setIsDiscovering(true)

    // Clear previous results when starting new discovery
    setDiscoveryResult(null)
    setWorkspaceEnrichment(null)
    setHasCompletedGeneration(false)
    setEnrichmentError(null)

    try {
      const testConfig = buildTestConfig(useRealCredentials)
      if (import.meta.env.DEV) {
        console.log('📋 [Discovery] Built config:', {
          type: testConfig.type,
          hasEnvVars: 'envVars' in testConfig && testConfig.envVars.length > 0,
          envVarKeys: 'envVars' in testConfig ? testConfig.envVars.map(e => e.key) : [],
          credsFilled: credentials.filter(c => c.value.trim().length > 0).length
        })
      }

      const transformedConfig = transformServerConfig(testConfig)
      const capabilities = await mcpTestConnection(transformedConfig as any)

      if (import.meta.env.DEV) {
        console.log(`✅ [Discovery] Success - found ${capabilities.tools?.length || 0} tools`)
      }
      setDiscoveryResult({
        success: true,
        capabilities
      })
    } catch (error) {
      console.error('❌ [Discovery] Failed:', error)
      setDiscoveryResult({
        success: false,
        error: error instanceof Error ? error.message : 'Server configuration appears to be invalid'
      })
    } finally {
      setIsDiscovering(false)
    }
  }, [buildTestConfig, template.name, credentials])

  // Manual discovery handler
  const handleDiscover = () => {
    runDiscovery(true) // Use current credentials
  }

  // Test connection with dummy values on mount ONLY (never re-run automatically)
  useEffect(() => {
    runDiscovery(false) // Auto-test with dummy values once
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only run on mount, runDiscovery intentionally excluded
  }, [])

  // Generate system prompt when tools are discovered
  useEffect(() => {
    const generatePrompt = async () => {
      if (!discoveryResult?.success || !discoveryResult.capabilities) {
        // Even if test failed, mark generation as complete
        setHasCompletedGeneration(true)
        return
      }

      setIsGeneratingConfig(true)
      setEnrichmentError(null)
      try {
        const enrichment = await generateWorkspaceEnrichment(
          {
            name: template.name,
            packageName: serverConfig?.args?.join(' ') || '',
            description: template.description
          },
          {
            tools: discoveryResult.capabilities.tools?.map((t: any) => ({
              name: t.name,
              description: t.description
            })) || [],
            resources: discoveryResult.capabilities.resources || [],
            prompts: discoveryResult.capabilities.prompts || []
          },
          'default'
        )
        setWorkspaceEnrichment(enrichment)
        // Auto-expand system prompt when generation succeeds
        setShowSystemPrompt(true)
      } catch (error) {
        console.error('Failed to generate desk configuration:', error)
        const errorMessage = error instanceof Error ? error.message : 'Failed to generate workspace behavior'
        setEnrichmentError(errorMessage)
        // Even if generation fails, we still have a valid server config
      } finally {
        setIsGeneratingConfig(false)
        setHasCompletedGeneration(true)
      }
    }

    generatePrompt()
  }, [discoveryResult, template, serverConfig])

  // Search vault for existing credentials after config generation
  useEffect(() => {
    const searchVault = async () => {
      // Only search after config generation is complete
      if (!hasCompletedGeneration || credentials.length === 0) return

      setIsSearchingVault(true)
      try {
        // Search using the template name as provider
        const found = await searchVaultByProvider(template.name)
        setFoundVaultCredentials(found)
      } catch (error) {
        console.error('Failed to search vault:', error)
      } finally {
        setIsSearchingVault(false)
        setHasSearchedVault(true)
      }
    }

    searchVault()
  }, [hasCompletedGeneration, template.name, credentials.length])

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowVaultDropdown(false)
      }
    }

    if (showVaultDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showVaultDropdown])

  // Update credential value
  const updateCredential = (index: number, value: string) => {
    setCredentials(prev => {
      const updated = prev.map((cred, i) =>
        i === index ? { ...cred, value } : cred
      )

      // Notify parent of changes
      if (onCredentialsChange) {
        const credMap = updated.reduce((acc, cred) => ({
          ...acc,
          [cred.key]: cred.value
        }), {} as Record<string, string>)
        onCredentialsChange(credMap)
      }

      return updated
    })
    setSaveError(null) // Clear error when user types
  }

  // Toggle credential visibility
  const toggleCredentialMask = (index: number) => {
    setCredentials(prev => prev.map((cred, i) =>
      i === index ? { ...cred, masked: !cred.masked } : cred
    ))
  }

  // Get friendly label for credential field
  const getCredentialLabel = (key: string): string => {
    const labels: Record<string, string> = {
      'AUTHORIZATION': 'Authorization Token',
      'API_KEY': 'API Key',
      'ACCESS_TOKEN': 'Access Token',
      'CLIENT_ID': 'Client ID',
      'CLIENT_SECRET': 'Client Secret',
      'AIRTABLE_ACCESS_TOKEN': 'Airtable Personal Access Token',
      'GITHUB_TOKEN': 'GitHub Personal Access Token',
      'SLACK_TOKEN': 'Slack Bot Token',
      'NOTION_TOKEN': 'Notion Integration Token',
      'LINEAR_API_KEY': 'Linear API Key',
      'ZENDESK_API_KEY': 'Zendesk API Key',
      'HUBSPOT_API_KEY': 'HubSpot Private App Key'
    }

    return labels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  // Use found vault credential
  const useVaultCredential = async (vaultCredential: VaultCredentialInfo) => {
    try {
      // Get the actual credential value from vault
      const credentialValue = await getVaultCredential(vaultCredential.id)

      // Update all credential fields with the value
      // (For simplicity, we'll use the same value for all fields if multiple)
      setCredentials(prev => {
        const updated = prev.map(cred => ({
          ...cred,
          value: credentialValue,
          masked: true
        }))

        // Notify parent of changes
        if (onCredentialsChange) {
          const credMap = updated.reduce((acc, cred) => ({
            ...acc,
            [cred.key]: credentialValue
          }), {} as Record<string, string>)
          onCredentialsChange(credMap)
        }

        return updated
      })

      setSaveError(null)
      setShowVaultDropdown(false) // Close dropdown after selection
    } catch (error) {
      console.error('Failed to retrieve vault credential:', error)
      setSaveError('Failed to retrieve credential from vault')
    }
  }


  // Check if ready to save
  const isReadyToSave = useCallback(() => {
    return credentials.every(cred => cred.value.trim().length > 0)
  }, [credentials])

  // Handle save
  const handleSave = async () => {
    if (!isReadyToSave() || !discoveryResult?.capabilities) return

    setIsSaving(true)
    setSaveError(null)

    try {
      // Build final config with user credentials
      let finalConfig

      if (serverConfig.url) {
        // HTTP server with URL template - replace template variables
        let finalUrl = serverConfig.url
        credentials.forEach(cred => {
          finalUrl = finalUrl.replace(`{${cred.key}}`, cred.value)
        })

        finalConfig = {
          type: 'http-streamable' as const,
          name: template.name,
          url: finalUrl,
          headers: {} as Record<string, string>,
          envVars: []
        }
      } else if (isHttpStreamable) {
        // HTTP streamable with args and headers
        finalConfig = {
          type: 'http-streamable' as const,
          name: template.name,
          url: serverConfig.args?.[0] || '',
          headers: credentials.reduce((acc, cred) => ({
            ...acc,
            [cred.key === 'AUTHORIZATION' ? 'Authorization' : cred.key]: cred.value
          }), {} as Record<string, string>),
          envVars: []
        }
      } else {
        // NPM package
        finalConfig = {
          type: 'package' as const,
          name: template.name,
          packageName: serverConfig.args?.join(' ') || '',
          envVars: credentials.map(cred => ({
            key: cred.key,
            value: cred.value
          }))
        }
      }

      // Test with real credentials before saving
      const transformedConfig = transformServerConfig(finalConfig)
      const capabilities = await mcpTestConnection(transformedConfig as any)

      await onSave(finalConfig, capabilities, workspaceEnrichment || {
        deskName: '',
        deskCategory: 'PERSONAL',
        deskDescription: '',
        systemPrompt: '',
        workflowStarters: [],
        contextKeys: []
      })
    } catch (error) {
      console.error('Failed to save server:', error)
      setSaveError(error instanceof Error ? error.message : 'Failed to connect with provided credentials')
      setIsSaving(false)
    }
  }

  return (
    <Card>
        <CardHeader>
          <div className="flex items-center gap-4 ">
            <LogoImage
              brandFetch={template.brandFetch}
              name={template.name}
              size={12}
            />
            <div className="flex-1">
              <CardTitle className="text-xl">{template.name}</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {template.description}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">

          {/* Server Availability - No border/padding */}
          <div>
            <div className="flex items-center justify-between">
              {/* Badges on the left */}
              <div className="flex items-center gap-4">
                {/* Transport Type */}
                <span className="flex items-center gap-1 px-2 py-1 bg-muted/50 rounded text-xs">
                  {isHttpStreamable ? (
                    <Globe className="w-3 h-3" />
                  ) : (
                    <Package className="w-3 h-3" />
                  )}
                  <span>{isHttpStreamable ? 'HTTP' : 'NPM'}</span>
                </span>

                {/* Auth Type */}
                <span className="flex items-center gap-1 px-2 py-1 bg-muted/50 rounded text-xs">
                  {template.metadata?.authMethod === 'oauth' ? (
                    <User className="w-3 h-3" />
                  ) : (
                    <Key className="w-3 h-3" />
                  )}
                  <span>{template.metadata?.authMethod === 'oauth' ? 'OAuth' : 'API Key'}</span>
                </span>

                {/* Classification */}
                {template.tested && (
                  <span className="flex items-center gap-1 px-2 py-1 bg-muted/50 rounded text-xs">
                    <AppLogo className="w-3 h-3" />
                    <span>Open Luigi</span>
                  </span>
                )}
              </div>
              {isDiscovering ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Discovering...</span>
                </div>
              ) : discoveryResult?.success ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-sm font-medium text-green-600 dark:text-green-500">Available</span>
                  </div>
                  {discoveryResult.capabilities?.tools && discoveryResult.capabilities.tools.length > 0 && (
                    <button
                      onClick={() => setShowTools(!showTools)}
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <span>{discoveryResult.capabilities.tools.length} tools</span>
                      {showTools ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-red-500" />
                  <span className="text-sm font-medium text-red-600 dark:text-red-500">Failed to Discover</span>
                </div>
              )}
            </div>

            {/* Expandable Tools List - No borders */}
            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${showTools ? 'max-h-96' : 'max-h-0'}`}>
              {discoveryResult?.success && discoveryResult.capabilities?.tools && (
                <div className="pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {discoveryResult.capabilities.tools.slice(0, MAX_VISIBLE_TOOLS).map((tool: Tool, index: number) => (
                      <span
                        key={index}
                        className="px-2 py-0.5 text-xs bg-muted/30 rounded"
                        title={tool.description}
                      >
                        {tool.name}
                      </span>
                    ))}
                    {discoveryResult.capabilities.tools.length > MAX_VISIBLE_TOOLS && (
                      <span className="px-2 py-0.5 text-xs text-muted-foreground">
                        +{discoveryResult.capabilities.tools.length - MAX_VISIBLE_TOOLS} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Workspace Behavior Section */}
          <div className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-m font-semibold">
                  Workspace Behavior
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  System instructions that guide and customize your AI for this workspace
                </p>
              </div>
              {isDiscovering ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Waiting for Discovery...</span>
                </div>
              ) : isGeneratingConfig ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Generating...</span>
                </div>
              ) : enrichmentError ? (
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-orange-500" />
                  <span className="text-sm font-medium text-orange-600 dark:text-orange-500">Generation Failed</span>
                </div>
              ) : workspaceEnrichment ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-sm font-medium text-green-600 dark:text-green-500">Generated</span>
                  </div>
                  <button
                    onClick={() => setShowSystemPrompt(!showSystemPrompt)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <span>{showSystemPrompt ? 'Hide' : 'Show'}</span>
                    {showSystemPrompt ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                </div>
              ) : null}
            </div>

            {/* Show enrichment error if generation failed */}
            {enrichmentError && (
              <div className="mt-3 flex items-start gap-2 p-3 bg-orange-500/10 border border-orange-500/20 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-orange-600 dark:text-orange-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm text-orange-600 dark:text-orange-500">
                    {enrichmentError}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    You can still connect this server. The workspace will work without custom behavior instructions.
                  </p>
                </div>
              </div>
            )}

            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${showSystemPrompt ? 'max-h-96' : 'max-h-0'}`}>
              {workspaceEnrichment && (
                <div className="mt-4">
                  <p className="text-sm text-foreground/90 leading-relaxed tracking-wider">
                    {workspaceEnrichment.systemPrompt}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Credentials Section */}
          {credentials.length > 0 && (
            <div className="pt-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-m font-semibold">
                      Your Connection Credentials
                    </h3>
                    {!isReadyToSave() && (
                      <div className="flex items-center gap-1.5 text-sm text-orange-600 dark:text-orange-500">
                        <AlertTriangle className="w-4 h-4" />
                        <span className="font-medium">{credentials.filter(c => !c.value.trim()).length} Required</span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    These are things like API keys and tokens you get from {template.name} to connect your account
                  </p>
                </div>

                {/* Vault Search Status on the right */}
                {hasCompletedGeneration && (
                  <div className="relative" ref={dropdownRef}>
                    {isSearchingVault ? (
                      <div className="flex items-center gap-2">
                        <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Searching Vault...</span>
                      </div>
                    ) : hasSearchedVault && foundVaultCredentials.length > 0 ? (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowVaultDropdown(!showVaultDropdown)}
                          disabled={isSaving}
                          className="flex items-center gap-2"
                        >
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          <span>{foundVaultCredentials.length} {foundVaultCredentials.length === 1 ? 'Key' : 'Keys'} Found</span>
                          <ChevronDown className={`w-3 h-3 transition-transform ${showVaultDropdown ? 'rotate-180' : ''}`} />
                        </Button>

                        {/* Dropdown Menu */}
                        {showVaultDropdown && (
                          <div className="absolute right-0 bottom-full mb-2 w-80 bg-popover border border-border rounded-lg shadow-lg z-50">
                            {foundVaultCredentials.map((vaultCred) => {
                              return (
                                <button
                                  key={vaultCred.id}
                                  onClick={() => useVaultCredential(vaultCred)}
                                  className="w-full text-left px-3 py-2 hover:bg-muted/50 transition-colors"
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="flex flex-col">
                                      <div className="text-[10px] text-muted-foreground">Used In Desk</div>
                                      <div className="text-sm font-medium">
                                        {vaultCred.usedInDesks && vaultCred.usedInDesks.length > 0
                                          ? vaultCred.usedInDesks[0]
                                          : 'Not associated with any desk'}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs">
                                      <span>USE</span>
                                      <ChevronDown className="w-4 h-4 -rotate-90" />
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </>
                    ) : null}
                  </div>
                )}
              </div>
              <div className="space-y-4">
                {credentials.map((cred, index) => (
                  <div key={cred.key} className="flex items-center gap-5">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full border border-border flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div className="w-64">
                      <Label htmlFor={`cred-${index}`} className="text-sm font-medium lowercase">
                        {getCredentialLabel(cred.key).toUpperCase()}
                      </Label>
                      {template.metadata?.credentialDocs?.[cred.key] && (
                        <a
                          href={template.metadata.credentialDocs[cred.key]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 mt-1"
                        >
                          <span>View documentation</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex-1 relative">
                      <Input
                        id={`cred-${index}`}
                        type={cred.masked ? 'password' : 'text'}
                        value={cred.value}
                        onChange={(e) => updateCredential(index, e.target.value)}
                        placeholder={`Enter your ${getCredentialLabel(cred.key).toLowerCase()}`}
                        className="pr-10"
                        disabled={isSaving}
                      />
                      <button
                        type="button"
                        onClick={() => toggleCredentialMask(index)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded"
                        disabled={isSaving}
                      >
                        {cred.masked ? (
                          <EyeOff className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <Eye className="w-4 h-4 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Error Message */}
          {saveError && (
            <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-500 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-red-600 dark:text-red-500">
                  {saveError}
                </p>
              </div>
            </div>
          )}

          {/* Footer with Security Note and Action Button */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5 text-xs">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>All credentials are encrypted and stored locally on your machine only</span>
            </div>
            <Button
              onClick={discoveryResult?.success ? handleSave : handleDiscover}
              disabled={
                isDiscovering ||
                isSaving ||
                (isGeneratingConfig && discoveryResult?.success) ||
                (discoveryResult?.success && (!isReadyToSave() || !hasCompletedGeneration))
              }
            >
              {isDiscovering ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Discovering...
                </>
              ) : !discoveryResult?.success ? (
                'Discover With Credentials'
              ) : isGeneratingConfig ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                `Connect ${template.name}`
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
  )
}