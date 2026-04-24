import { Input } from '@/components/ui/input'

interface MCPServerConfigNPMProps {
  packageName: string
  onPackageNameChange: (name: string) => void
  isLocked?: boolean
  disabled?: boolean
}

export function MCPServerConfigNPM({
  packageName,
  onPackageNameChange,
  isLocked = false,
  disabled = false
}: MCPServerConfigNPMProps) {
  return (
    <div>
      <label htmlFor="package-name" className="block mb-2 text-xs font-normal text-muted-foreground/60 uppercase tracking-wider">
        NPM Package
      </label>
      <Input
        id="package-name"
        placeholder="@modelcontextprotocol/server-example"
        value={packageName}
        onChange={(e) => onPackageNameChange(e.target.value)}
        disabled={disabled || isLocked}
      />
      <p className="text-xs text-muted-foreground mt-1">
        The MCP server npm package name (will be run with npx)
      </p>
    </div>
  )
}