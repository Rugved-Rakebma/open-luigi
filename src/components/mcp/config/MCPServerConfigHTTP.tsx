import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Eye, EyeOff, Plus, X } from 'lucide-react'

interface MCPServerConfigHTTPProps {
  url: string
  onUrlChange: (url: string) => void
  headers: { key: string; value: string }[]
  maskedHeaders: Set<number>
  onAddHeader: () => void
  onUpdateHeader: (index: number, field: 'key' | 'value', value: string) => void
  onRemoveHeader: (index: number) => void
  onToggleHeaderMask: (index: number) => void
  isLocked?: boolean
  disabled?: boolean
}

export function MCPServerConfigHTTP({
  url,
  onUrlChange,
  headers,
  maskedHeaders,
  onAddHeader,
  onUpdateHeader,
  onRemoveHeader,
  onToggleHeaderMask,
  isLocked = false,
  disabled = false
}: MCPServerConfigHTTPProps) {
  return (
    <>
      {/* Server URL */}
      <div>
        <label htmlFor="server-url" className="block mb-2 text-xs font-normal text-muted-foreground/60 uppercase tracking-wider">
          Server URL
        </label>
        <Input
          id="server-url"
          placeholder="https://api.example.com/mcp"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
          disabled={disabled || isLocked}
        />
      </div>

      {/* HTTP Headers */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-normal text-muted-foreground/60 uppercase tracking-wider">
            Authentication Headers
          </label>
          <button
            onClick={onAddHeader}
            disabled={disabled || isLocked}
            className="flex items-center gap-1 text-xs text-muted-foreground/80 hover:text-foreground px-2 py-1 rounded transition-colors hover:bg-muted/30 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Header</span>
          </button>
        </div>
        {headers.map((header, index) => (
          <div key={index} className="flex gap-2">
            <Input
              placeholder="Header name (e.g., Authorization)"
              value={header.key}
              onChange={(e) => onUpdateHeader(index, 'key', e.target.value)}
              className="w-1/3"
              disabled={disabled}
            />
            <div className="relative flex-1">
              <Input
                placeholder="Header value"
                type={maskedHeaders.has(index) ? 'password' : 'text'}
                value={header.value}
                onChange={(e) => onUpdateHeader(index, 'value', e.target.value)}
                disabled={disabled}
              />
              <Button
                variant="ghost"
                size="sm"
                className="absolute right-8 top-1/2 -translate-y-1/2 h-6 w-6 p-0"
                onClick={() => onToggleHeaderMask(index)}
              >
                {maskedHeaders.has(index) ? (
                  <Eye className="h-3 w-3" />
                ) : (
                  <EyeOff className="h-3 w-3" />
                )}
              </Button>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onRemoveHeader(index)}
              disabled={disabled}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </>
  )
}