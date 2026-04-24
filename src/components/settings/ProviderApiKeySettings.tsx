import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AlertCircle, CheckCircle, Eye, EyeOff, Key, Trash2 } from 'lucide-react'
import { invoke } from '@tauri-apps/api/core'
import { useError } from '@/contexts/ErrorContext'
import { InlineError } from '@/components/ui/InlineError'
import { InfoLink } from '@/components/ui/InfoLink'
import { ErrorType } from '@/lib/errors'
import type { LLMProvider, ApiKeyStatus } from '@/lib/llm-types'

// Provider configuration - all differences isolated here
const PROVIDER_CONFIGS = {
  anthropic: {
    displayName: 'Anthropic Claude',
    provider: 'anthropic' as const,
    keyPrefix: 'sk-ant-',
    docsUrl: 'https://console.anthropic.com/settings/keys',
    docsLinkText: 'Anthropic Console',
    placeholder: 'sk-ant-...',
    modelDescription: 'Claude models',
    shortName: 'Claude',
  },
  gemini: {
    displayName: 'Google Gemini',
    provider: 'gemini' as const,
    keyPrefix: 'AIza',
    docsUrl: 'https://makersuite.google.com/app/apikey',
    docsLinkText: 'Google AI Studio',
    placeholder: 'AIza...',
    modelDescription: 'Gemini models',
    shortName: 'Gemini',
  },
  openai: {
    displayName: 'OpenAI',
    provider: 'openai' as const,
    keyPrefix: 'sk-',
    docsUrl: 'https://platform.openai.com/api-keys',
    docsLinkText: 'OpenAI Platform',
    placeholder: 'sk-...',
    modelDescription: 'GPT models',
    shortName: 'OpenAI models',
  },
} as const

type ProviderKey = keyof typeof PROVIDER_CONFIGS

interface ProviderApiKeySettingsProps {
  provider: ProviderKey
  onStatusChange?: (isSet: boolean) => void
  onSaveComplete?: () => void // Callback when API key is saved successfully
  compact?: boolean // Hide header/description for dialog use
}

export function ProviderApiKeySettings({ provider, onStatusChange, onSaveComplete, compact = false }: ProviderApiKeySettingsProps) {
  const config = PROVIDER_CONFIGS[provider]

  const [apiKeyStatus, setApiKeyStatus] = useState<ApiKeyStatus>({ isSet: false })
  const [newApiKey, setNewApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isValidating, setIsValidating] = useState(false)
  const [validationError, setValidationError] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const { showError } = useError()

  const providerValue: LLMProvider = config.provider

  useEffect(() => {
    loadApiKeyStatus()
  }, [provider])

  const loadApiKeyStatus = async () => {
    try {
      const status = await invoke<ApiKeyStatus>('get_llm_api_key_status', { provider: providerValue })
      setApiKeyStatus(status)

      if (!status.isSet) {
        setIsEditing(true)
      }
    } catch (error) {
      console.error(`Failed to load ${config.displayName} API key status:`, error)
      showError(ErrorType.DATABASE, `Failed to load ${config.displayName} API key settings`)
    }
  }

  const validateApiKey = async (apiKey: string): Promise<boolean> => {
    if (!apiKey.trim()) {
      setValidationError('API key is required')
      return false
    }

    if (!apiKey.startsWith(config.keyPrefix)) {
      setValidationError(`Invalid API key format. ${config.displayName} API keys should start with "${config.keyPrefix}"`)
      return false
    }

    if (apiKey.length < 20) {
      setValidationError('API key appears to be too short')
      return false
    }

    setValidationError('')
    setIsValidating(true)

    try {
      await invoke<boolean>('validate_llm_api_key', { provider: providerValue, apiKey })
      setIsValidating(false)
      return true
    } catch (error) {
      setIsValidating(false)
      const errorMessage = typeof error === 'string' ? error : 'Failed to validate API key'
      setValidationError(errorMessage)
      return false
    }
  }

  const handleSaveApiKey = async () => {
    if (!newApiKey.trim()) {
      setValidationError('API key is required')
      return
    }

    const isValid = await validateApiKey(newApiKey)
    if (!isValid) {
      return
    }

    setIsLoading(true)
    try {
      await invoke('set_llm_api_key', { provider: providerValue, apiKey: newApiKey })
      await loadApiKeyStatus()
      setNewApiKey('')
      setIsEditing(false)
      setValidationError('')
      showError(ErrorType.NETWORK, `${config.displayName} API key saved successfully!`)
      onStatusChange?.(true)
      onSaveComplete?.()
    } catch (error) {
      console.error(`Failed to save ${config.displayName} API key:`, error)
      const errorMessage = typeof error === 'string' ? error : 'Failed to save API key'
      setValidationError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleClearApiKey = async () => {
    if (!confirm(`Are you sure you want to clear your ${config.displayName} API key? You will need to enter it again to use ${config.shortName} for chat.`)) {
      return
    }

    setIsLoading(true)
    try {
      await invoke('clear_llm_api_key', { provider: providerValue })
      await loadApiKeyStatus()
      setIsEditing(true)
      showError(ErrorType.NETWORK, `${config.displayName} API key cleared successfully`)
      onStatusChange?.(false)
    } catch (error) {
      console.error(`Failed to clear ${config.displayName} API key:`, error)
      showError(ErrorType.DATABASE, 'Failed to clear API key')
    } finally {
      setIsLoading(false)
    }
  }

  const handleCancel = () => {
    setNewApiKey('')
    setValidationError('')
    setIsEditing(false)
  }

  return (
    <div className="space-y-4">
      {!compact && (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium flex items-center gap-2">
              <Key className="h-5 w-5" />
              {config.displayName} API Key
              <InfoLink
                url={config.docsUrl}
                tooltip={`Get your ${config.displayName} API key`}
              />
            </h3>
            <div className={`w-2 h-2 rounded-full ${apiKeyStatus.isSet ? 'bg-green-500' : 'bg-red-500'}`} />
          </div>
          <p className="text-sm text-muted-foreground">
            Configure your {config.displayName} API key to enable chat functionality with {config.modelDescription}. Your API key is stored securely and encrypted.
          </p>
        </>
      )}
      <div className="space-y-2">
        {!isEditing && apiKeyStatus.isSet ? (
          // Display existing API key
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm text-success">
              <CheckCircle className="h-4 w-4" />
              <span>{config.displayName} API key is configured</span>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  id="existing-key"
                  value={apiKeyStatus.maskedKey || '••••••••••••'}
                  readOnly
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditing(true)}
                >
                  Change Key
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearApiKey}
                  disabled={isLoading}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          // Edit/Add API key form
          <div className="space-y-2">
            {!apiKeyStatus.isSet && (
              <div className="flex items-center gap-2 text-sm text-warning">
                <AlertCircle className="h-4 w-4" />
                <span>{config.displayName} API key required to use {config.modelDescription}. Your API key is encrypted and stored locally on your device.</span>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="new-api-key"
                    type={showApiKey ? 'text' : 'password'}
                    value={newApiKey}
                    onChange={(e) => {
                      setNewApiKey(e.target.value)
                      setValidationError('')
                    }}
                    placeholder={config.placeholder}
                    className="pr-10"
                    disabled={isLoading || isValidating}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowApiKey(!showApiKey)}
                    disabled={isLoading || isValidating}
                  >
                    {showApiKey ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                <Button
                  size="sm"
                  onClick={handleSaveApiKey}
                  disabled={isLoading || isValidating || !newApiKey.trim()}
                  className="flex items-center gap-2"
                >
                  {isLoading || isValidating ? (
                    <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                  ) : (
                    <CheckCircle className="h-4 w-4" />
                  )}
                  {isValidating ? 'Validating...' : isLoading ? 'Saving...' : 'Save API Key'}
                </Button>

                {apiKeyStatus.isSet && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancel}
                    disabled={isLoading || isValidating}
                  >
                    Cancel
                  </Button>
                )}
              </div>

              <InlineError message={validationError} />

              <p className="text-xs text-muted-foreground">
                You can get your API key from the{' '}
                <a
                  href={config.docsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {config.docsLinkText}
                </a>
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
