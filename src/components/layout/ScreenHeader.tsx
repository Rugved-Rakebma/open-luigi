import { Button } from '@/components/ui/button'
import { LucideIcon, X } from 'lucide-react'

interface ActionButton {
  icon: LucideIcon
  text: string
  onClick: () => void
}

interface ScreenHeaderProps {
  title: string
  subtitle: string
  actionButton?: ActionButton
  onClose?: () => void
}

export function ScreenHeader({ title, subtitle, actionButton, onClose }: ScreenHeaderProps) {
  return (
    <div className="flex items-center justify-between p-8">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2">
        {actionButton && (
          <Button
            variant="outline"
            size="sm"
            onClick={actionButton.onClick}
            className="flex items-center gap-2 hover:bg-primary hover:text-white hover:border-primary"
          >
            <actionButton.icon className="h-4 w-4" />
            <span>{actionButton.text}</span>
          </Button>
        )}
        {onClose && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-9 w-9 hover:bg-muted"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>
    </div>
  )
}