import React from 'react'
import { ChevronDown } from 'lucide-react'
import type { LLMModel, ModelInfo } from '@/lib/llm-types'
import { getProviderDisplayName } from '@/lib/llm-types'

interface ModelDropdownProps {
  activeModel: LLMModel | null
  availableModels: LLMModel[]
  modelInfo: Map<string, ModelInfo>
  onModelChange: (model: LLMModel) => void
  disabled?: boolean
  className?: string
}

export const ModelDropdown: React.FC<ModelDropdownProps> = ({
  activeModel,
  availableModels,
  modelInfo,
  onModelChange,
  disabled = false,
  className = ''
}) => {
  const [isOpen, setIsOpen] = React.useState(false)
  const dropdownRef = React.useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  // Group models by provider
  const modelsByProvider = React.useMemo(() => {
    const groups = new Map<string, LLMModel[]>()
    
    for (const model of availableModels) {
      const provider = model.provider
      if (!groups.has(provider)) {
        groups.set(provider, [])
      }
      groups.get(provider)!.push(model)
    }
    
    return groups
  }, [availableModels])

  const handleModelSelect = (model: LLMModel) => {
    onModelChange(model)
    setIsOpen(false)
  }

  const getModelKey = (model: LLMModel) => `${model.provider}:${model.model}`

  const getModelTierBadge = (tier: string) => {
    switch (tier) {
      case 'fast':
        return <span className="text-xs text-green-600 dark:text-green-400">Fast</span>
      case 'balanced':
        return <span className="text-xs text-blue-600 dark:text-blue-400">Balanced</span>
      case 'premium':
        return <span className="text-xs text-purple-600 dark:text-purple-400">Premium</span>
      default:
        return null
    }
  }

  if (!activeModel) {
    return <span className="text-xs text-gray-500 dark:text-gray-400">No model selected</span>
  }

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled || availableModels.length <= 1}
        className={`
          flex items-center gap-1 px-2 py-1 rounded-md
          text-xs text-gray-600 dark:text-gray-400
          hover:bg-gray-100 dark:hover:bg-gray-800
          transition-colors
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
      >
        <span>{modelInfo.get(getModelKey(activeModel))?.displayName || activeModel.model}</span>
        {availableModels.length > 1 && (
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && availableModels.length > 1 && (
        <div className="absolute bottom-full right-0 mb-2 w-72 max-h-96 overflow-auto rounded-lg border border-border bg-card shadow-lg z-50">
          <div className="p-1">
            {Array.from(modelsByProvider.entries()).map(([provider, models]) => (
              <div key={provider} className="mb-2">
                <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                  {getProviderDisplayName(provider as any)}
                </div>
                {models.map((model) => {
                  const info = modelInfo.get(getModelKey(model))
                  const isActive = getModelKey(model) === getModelKey(activeModel)
                  
                  return (
                    <button
                      key={getModelKey(model)}
                      onClick={() => handleModelSelect(model)}
                      className={`
                        w-full text-left px-3 py-2 rounded-md
                        transition-colors
                        ${isActive 
                          ? 'bg-accent' 
                          : 'hover:bg-accent/50'
                        }
                      `}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium text-foreground">
                            {info?.displayName || model.model}
                          </div>
                          {info && (
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-muted-foreground">
                                {(info.contextWindow / 1000).toFixed(0)}K context
                              </span>
                              {getModelTierBadge(info.tier)}
                            </div>
                          )}
                        </div>
                        {isActive && (
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default ModelDropdown