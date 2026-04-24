import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { invoke } from '@tauri-apps/api/core'
import type { LLMProvider, ApiKeyStatus } from '@/lib/llm-types'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { ProviderApiKeySettings } from './ProviderApiKeySettings'

type Provider = 'anthropic' | 'gemini' | 'openai'

const PROVIDERS = [
  { id: 'anthropic' as Provider, label: 'Anthropic Claude' },
  { id: 'gemini' as Provider, label: 'Google Gemini' },
  { id: 'openai' as Provider, label: 'OpenAI' },
]

export function ApiKeySettings() {
  const [statuses, setStatuses] = useState<Record<Provider, ApiKeyStatus>>({
    anthropic: { isSet: false },
    gemini: { isSet: false },
    openai: { isSet: false },
  })
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null)

  const loadAllStatuses = useCallback(async () => {
    const newStatuses: Record<Provider, ApiKeyStatus> = { anthropic: { isSet: false }, gemini: { isSet: false }, openai: { isSet: false } }
    for (const provider of PROVIDERS) {
      try {
        const status = await invoke<ApiKeyStatus>('get_llm_api_key_status', {
          provider: provider.id as LLMProvider
        })
        newStatuses[provider.id] = status
      } catch (error) {
        console.error(`Failed to load ${provider.label} status:`, error)
      }
    }
    setStatuses(newStatuses)
  }, [])

  useEffect(() => {
    loadAllStatuses()
  }, [loadAllStatuses])

  const handleStatusChange = useCallback(async (provider: Provider, isSet: boolean) => {
    setStatuses(prev => ({
      ...prev,
      [provider]: { isSet }
    }))
    await loadAllStatuses()
  }, [loadAllStatuses])

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-base font-semibold">API Keys</h2>
        <p className="text-sm text-muted-foreground">
          Configure your LLM provider API keys. Keys are encrypted and stored securely on your device.
        </p>
      </div>

      <div className="space-y-2">
        {PROVIDERS.map((provider) => {
          const status = statuses[provider.id]
          return (
            <div key={provider.id} className="flex items-center gap-2 text-sm">
              <span className="text-foreground">{provider.label}</span>
              <div className="flex-1 border-b border-dotted border-border"></div>
              <div className={`w-2 h-2 rounded-full ${status.isSet ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-xs text-muted-foreground min-w-[80px]">
                {status.isSet ? 'Configured' : 'Not Set'}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditingProvider(provider.id)}
                className="h-7 px-3"
              >
                {status.isSet ? 'Change' : 'Add Key'}
              </Button>
            </div>
          )
        })}
      </div>

      {/* Edit Dialog */}
      <Dialog open={editingProvider !== null} onOpenChange={(open) => !open && setEditingProvider(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingProvider && PROVIDERS.find(p => p.id === editingProvider)?.label}
            </DialogTitle>
            <DialogDescription>
              Configure your API key to enable chat functionality. Your key is encrypted and stored securely on your device.
            </DialogDescription>
          </DialogHeader>
          {editingProvider && (
            <ProviderApiKeySettings
              provider={editingProvider}
              onStatusChange={(isSet) => handleStatusChange(editingProvider, isSet)}
              onSaveComplete={() => setEditingProvider(null)}
              compact={true}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
