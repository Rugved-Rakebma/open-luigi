import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Eye, EyeOff, Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MCPServerConfigBaseProps {
  // Server name
  name: string
  onNameChange: (name: string) => void
  isNameLocked?: boolean

  // Server type
  serverType: 'package' | 'http-streamable'
  onTypeChange: (type: 'package' | 'http-streamable') => void
  isTypeLocked?: boolean

  // Environment variables
  envVars: { key: string; value: string }[]
  maskedEnvVars: Set<number>
  onAddEnvVar: () => void
  onUpdateEnvVar: (index: number, field: 'key' | 'value', value: string) => void
  onRemoveEnvVar: (index: number) => void
  onToggleEnvMask: (index: number) => void
  isEnvVarsLocked?: boolean

  // Template mode
  isTemplate?: boolean

  // Loading state
  disabled?: boolean
}

export function MCPServerConfigBase({
  name,
  onNameChange,
  isNameLocked = false,
  serverType,
  onTypeChange,
  isTypeLocked = false,
  envVars,
  maskedEnvVars,
  onAddEnvVar,
  onUpdateEnvVar,
  onRemoveEnvVar,
  onToggleEnvMask,
  isEnvVarsLocked = false,
  isTemplate = false,
  disabled = false
}: MCPServerConfigBaseProps) {
  return (
    <div className="space-y-4">
      {/* Server Name and Type - Single Row */}
      <div className="flex gap-4">
        {/* Server Name - takes available space */}
        <div className="flex-1">
          <Label htmlFor="server-name" variant="field">
            Server Name
          </Label>
          <Input
            id="server-name"
            placeholder="Enter server name"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            disabled={disabled || isNameLocked}
          />
        </div>

        {/* Server Type Dropdown */}
        <div className="w-48">
          <Label variant="field">
            Type
          </Label>
          <Select
            value={serverType}
            onValueChange={(value) => onTypeChange(value as 'package' | 'http-streamable')}
            disabled={disabled || isTypeLocked || isTemplate}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="package">NPM Package</SelectItem>
              <SelectItem value="http-streamable">HTTP Remote</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Environment Variables - Only for NPM packages */}
      {serverType === 'package' && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <Label variant="field" className="mb-0">
              Environment Variables
            </Label>
            <button
              onClick={onAddEnvVar}
              disabled={disabled || isEnvVarsLocked || isTemplate}
              className="flex items-center gap-1 text-xs text-muted-foreground/80 hover:text-foreground px-2 py-1 rounded transition-colors hover:bg-muted/30 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Variable</span>
            </button>
          </div>
          {envVars.map((env, index) => (
            <div key={index} className="flex gap-2">
              <Input
                placeholder="Variable name"
                value={env.key}
                onChange={(e) => onUpdateEnvVar(index, 'key', e.target.value)}
                className="w-1/3"
                disabled={disabled || isEnvVarsLocked || isTemplate}
              />
              <div className="relative flex-1">
                <Input
                  placeholder={isTemplate ? 'Enter value (required)' : 'Variable value'}
                  type={maskedEnvVars.has(index) ? 'password' : 'text'}
                  value={env.value}
                  onChange={(e) => onUpdateEnvVar(index, 'value', e.target.value)}
                  className={cn(
                    'pr-8',
                    isTemplate && !env.value && 'border-orange-500/50'
                  )}
                  disabled={disabled}
                />
                <button
                  type="button"
                  onClick={() => onToggleEnvMask(index)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {maskedEnvVars.has(index) ? (
                    <Eye className="h-3 w-3" />
                  ) : (
                    <EyeOff className="h-3 w-3" />
                  )}
                </button>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onRemoveEnvVar(index)}
                disabled={disabled || isEnvVarsLocked || isTemplate}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}