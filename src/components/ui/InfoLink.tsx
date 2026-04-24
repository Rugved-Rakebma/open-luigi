import { Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { invoke } from '@tauri-apps/api/core'

interface InfoLinkProps {
  url: string
  tooltip?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function InfoLink({ url, tooltip = 'Learn more', className = '', size = 'sm' }: InfoLinkProps) {
  const handleClick = async () => {
    try {
      await invoke('open_external_url', { url })
    } catch (error) {
      console.error('Failed to open external URL:', error)
    }
  }

  const iconSize = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4', 
    lg: 'h-5 w-5'
  }[size]

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={`h-5 w-5 p-0 hover:bg-transparent ${className}`}
      onClick={handleClick}
      title={tooltip}
    >
      <Info className={`${iconSize} text-muted-foreground hover:text-foreground transition-colors`} />
    </Button>
  )
}