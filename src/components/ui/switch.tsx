import { cn } from "@/lib/utils"

interface SwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  size?: "sm" | "md"
  disabled?: boolean
  className?: string
}

export function Switch({ 
  checked, 
  onCheckedChange, 
  size = "md", 
  disabled = false, 
  className 
}: SwitchProps) {
  const sizeClasses = {
    sm: "h-4 w-7",
    md: "h-6 w-11"
  }
  
  const thumbSizeClasses = {
    sm: "h-3 w-3",
    md: "h-5 w-5"
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "peer inline-flex shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        sizeClasses[size],
        checked ? "bg-primary" : "bg-input",
        className
      )}
    >
      <span
        className={cn(
          "pointer-events-none block rounded-full bg-background shadow-lg ring-0 transition-transform",
          thumbSizeClasses[size],
          checked ? (size === "sm" ? "translate-x-3" : "translate-x-5") : "translate-x-0"
        )}
      />
    </button>
  )
}