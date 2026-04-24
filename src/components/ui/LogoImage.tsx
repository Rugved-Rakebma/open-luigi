import { useState } from 'react'
import { cn } from '@/lib/utils'
import { BRANDFETCH_CLIENT_ID } from '@/lib/constants'

export interface LogoImageProps {
  /** BrandFetch domain (e.g., "browserbase.com") */
  brandFetch?: string
  /** Server name for initials fallback */
  name: string
  /** Size in Tailwind units (default: 8 = 32px) */
  size?: number
  /** Additional CSS classes */
  className?: string
}

type FallbackState = 'brandfetch' | 'initials'

export function LogoImage({
  brandFetch,
  name,
  size = 8,
  className
}: LogoImageProps) {
  const [fallbackState, setFallbackState] = useState<FallbackState>(
    brandFetch ? 'brandfetch' : 'initials'
  )

  const handleError = () => {
    setFallbackState('initials')
  }

  // Map size to Tailwind classes (Tailwind requires complete class names for JIT)
  const sizeMap: Record<number, string> = {
    6: 'w-6 h-6',
    8: 'w-8 h-8',
    10: 'w-10 h-10',
    12: 'w-12 h-12',
    16: 'w-16 h-16',
  }

  const sizeClass = sizeMap[size] || 'w-8 h-8'
  const containerClasses = cn(
    sizeClass,
    'rounded border border-border flex items-center justify-center flex-shrink-0 overflow-hidden',
    className
  )

  // Initials fallback
  if (fallbackState === 'initials') {
    const initials = name.substring(0, 2).toUpperCase()
    return (
      <div className={containerClasses}>
        <span className="text-xs font-semibold text-muted-foreground">
          {initials}
        </span>
      </div>
    )
  }

  // BrandFetch image
  if (fallbackState === 'brandfetch' && brandFetch) {
    const imageSrc = `https://cdn.brandfetch.io/${brandFetch}?c=${BRANDFETCH_CLIENT_ID}`
    return (
      <div className={containerClasses}>
        <img
          src={imageSrc}
          alt={`${name} logo`}
          className="w-full h-full object-contain"
          onError={handleError}
        />
      </div>
    )
  }

  // Should never reach here, but fallback to initials
  return null
}
