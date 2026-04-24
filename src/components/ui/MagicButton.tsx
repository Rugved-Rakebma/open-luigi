import { Sparkles, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MagicButtonProps {
  text?: string
  onClick: () => void
  isLoading?: boolean
  disabled?: boolean
  className?: string
}

export function MagicButton({
  text,
  onClick,
  isLoading = false,
  disabled = false,
  className
}: MagicButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className={cn(
        "inline-flex items-center justify-center px-3 py-1 rounded-md text-sm font-medium transition-all",
        // Normal state: yellow text, icon and border with transparent background
        "border border-primary-accent text-primary-accent",
        // Hover state: yellow background with theme background color for text and border
        "hover:bg-primary-accent hover:text-background hover:border-background",
        "focus:outline-none focus:ring-2 focus:ring-primary-accent focus:ring-offset-2",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        // Loading state has same appearance as hover
        isLoading && "bg-primary-accent text-background border-background",
        className
      )}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Sparkles className="w-4 h-4" />
      )}
      {text && <span className="ml-2">{text}</span>}
    </button>
  )
}