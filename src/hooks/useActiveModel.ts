import { useState, useEffect, useCallback } from 'react'
import { invoke } from '@tauri-apps/api/core'
import type { LLMModel, LLMProvider, ModelInfo, ApiKeyStatus } from '@/lib/llm-types'

interface UseActiveModelReturn {
  activeModel: LLMModel | null
  availableModels: LLMModel[]
  modelInfo: Map<string, ModelInfo>
  isLoading: boolean
  error: string | null
  setActiveModel: (model: LLMModel) => Promise<void>
  refreshModels: () => Promise<void>
}

export function useActiveModel(): UseActiveModelReturn {
  const [activeModel, setActiveModelState] = useState<LLMModel | null>(null)
  const [availableModels, setAvailableModels] = useState<LLMModel[]>([])
  const [modelInfo, setModelInfo] = useState<Map<string, ModelInfo>>(new Map())
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Load active model and available models
  const loadModels = useCallback(async () => {
    try {
      setIsLoading(true)
      setError(null)

      // Get current active model
      const currentModel = await invoke<LLMModel>('get_active_model')
      setActiveModelState(currentModel)

      // Check if this is the default model that hasn't been persisted yet
      // If the backend returns a model but the store doesn't have it saved,
      // we should persist it to ensure consistency
      try {
        // Try to set the model to persist it if it's the default
        await invoke('set_active_model', { model: currentModel })
      } catch {
        // Ignore errors - this is just to ensure the default is persisted
      }

      // Get all providers
      const providers = await invoke<LLMProvider[]>('get_available_providers')

      // Get models for each provider and check API key status
      const allModels: LLMModel[] = []
      const infoMap = new Map<string, ModelInfo>()

      // ALWAYS fetch info for active model first (ensures display name is available)
      const activeModelInfo = await invoke<ModelInfo>('get_model_info', { model: currentModel })
      const activeModelKey = `${currentModel.provider}:${currentModel.model}`
      infoMap.set(activeModelKey, activeModelInfo)

      for (const provider of providers) {
        // Check if API key is configured for this provider
        const apiKeyStatus = await invoke<ApiKeyStatus>('get_llm_api_key_status', { provider })

        if (apiKeyStatus.isSet) {
          // Get models for this provider
          const providerModels = await invoke<LLMModel[]>('get_provider_models', { provider })

          // Get info for each model
          for (const model of providerModels) {
            const info = await invoke<ModelInfo>('get_model_info', { model })
            const modelKey = `${model.provider}:${model.model}`
            infoMap.set(modelKey, info)
            allModels.push(model)
          }
        }
      }

      setAvailableModels(allModels)
      setModelInfo(infoMap)
    } catch (err) {
      console.error('Failed to load models:', err)
      setError(err instanceof Error ? err.message : 'Failed to load models')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Set active model
  const setActiveModel = useCallback(async (model: LLMModel) => {
    try {
      await invoke('set_active_model', { model })
      setActiveModelState(model)
    } catch (err) {
      console.error('Failed to set active model:', err)
      throw err
    }
  }, [])

  // Load models on mount
  useEffect(() => {
    loadModels()
  }, [loadModels])

  return {
    activeModel,
    availableModels,
    modelInfo,
    isLoading,
    error,
    setActiveModel,
    refreshModels: loadModels
  }
}