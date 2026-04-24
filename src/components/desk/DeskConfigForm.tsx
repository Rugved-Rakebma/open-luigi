import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface DeskConfigFormProps {
  // Form values
  deskName: string
  deskCategory: string
  deskDescription: string
  systemPrompt: string
  
  // Change handlers
  onDeskNameChange: (value: string) => void
  onDeskCategoryChange: (value: string) => void
  onDeskDescriptionChange: (value: string) => void
  onSystemPromptChange: (value: string) => void
  
  // Disabled state for forms
  disabled?: boolean
}

export function DeskConfigForm({
  deskName,
  deskCategory,
  deskDescription,
  systemPrompt,
  onDeskNameChange,
  onDeskCategoryChange,
  onDeskDescriptionChange,
  onSystemPromptChange,
  disabled = false
}: DeskConfigFormProps) {
  
  return (
    <div className="space-y-6">
      {/* Desk Name and Category - Same Row */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="desk-name" variant="field">Workspace name</Label>
          <Input
            id="desk-name"
            value={deskName}
            onChange={(e) => onDeskNameChange(e.target.value)}
            placeholder="e.g. Roadmap Dashboard"
            disabled={disabled}
          />
        </div>

        <div>
          <Label htmlFor="desk-category" variant="field">Category</Label>
          <Input
            id="desk-category"
            value={deskCategory}
            onChange={(e) => onDeskCategoryChange(e.target.value.toUpperCase())}
            placeholder="e.g. PERSONAL, WORK, TEAM"
            disabled={disabled}
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <Label htmlFor="desk-description" variant="field">Description</Label>
        <Input
          id="desk-description"
          value={deskDescription}
          onChange={(e) => onDeskDescriptionChange(e.target.value)}
          placeholder="e.g. Tracks Uniter issues for the Growth team"
          disabled={disabled}
        />
      </div>

      {/* System Prompt */}
      <div>
        <Label htmlFor="system-prompt" variant="field">System Instructions</Label>
        <Textarea
          id="system-prompt"
          value={systemPrompt}
          onChange={(e) => onSystemPromptChange(e.target.value)}
          placeholder="e.g. Act as a project manager. Always keep resources concise."
          className="min-h-[100px]"
          disabled={disabled}
        />
        <p className="text-xs text-muted-foreground mt-2">
          Your instructions guide how the AI should behave in this Workspace
        </p>
      </div>
    </div>
  )
}