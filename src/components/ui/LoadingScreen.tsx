import { useEffect, useState } from 'react'
import { AppLogo } from './app-logo'
import { cn } from '@/lib/utils'

interface LoadingScreenProps {
  // Content
  text?: string

  // Layout
  variant?: 'fullscreen' | 'container' | 'inline'

  // Logo
  logoSize?: number
  logoOpacity?: number
  showLogo?: boolean

  // Text
  textSize?: 'sm' | 'base' | 'lg'
  textDelay?: number

  // Styling
  className?: string

  // Accessibility
  ariaLabel?: string
}

export function LoadingScreen({
  text,
  variant = 'container',
  logoSize,
  logoOpacity = 0.5,
  showLogo = true,
  textSize,
  textDelay = 300,
  className,
  ariaLabel
}: LoadingScreenProps) {
  const [showText, setShowText] = useState(textDelay === 0)

  // Delayed text reveal
  useEffect(() => {
    if (text && textDelay > 0) {
      const timer = setTimeout(() => setShowText(true), textDelay)
      return () => clearTimeout(timer)
    }
  }, [text, textDelay])

  // Variant configurations
  const configs = {
    fullscreen: { container: 'h-screen', logo: 80, text: 'lg' },
    container: { container: 'h-full', logo: 64, text: 'base' },
    inline: { container: 'py-2', logo: 32, text: 'sm' }
  }

  const config = configs[variant]
  const finalLogoSize = logoSize || config.logo
  const finalTextSize = textSize || config.text

  const containerClass = cn(
    variant === 'inline'
      ? 'flex items-center gap-3'
      : 'flex items-center justify-center',
    config.container,
    className
  )

  const textSizeClass = {
    sm: 'text-sm',
    base: 'text-base',
    lg: 'text-lg'
  }[finalTextSize]

  return (
    <div
      className={containerClass}
      role="status"
      aria-live="polite"
      aria-label={ariaLabel || text || "Loading"}
    >
      <div className={variant === 'inline' ? 'flex items-center gap-3' : 'text-center'}>
        {showLogo && (
          <div
            style={{ opacity: logoOpacity }}
            className="loading-screen-logo"
          >
            <AppLogo
              width={finalLogoSize}
              height={finalLogoSize}
              className={cn(
                "text-muted-foreground",
                variant !== 'inline' && "mx-auto"
              )}
              animated={true}
              aria-hidden="true"
            />
          </div>
        )}

        {/* Screen reader text */}
        <span className="sr-only">
          {text || "Loading, please wait"}
        </span>

        {/* Visual text */}
        {text && showText && (
          <p
            className={cn(
              textSizeClass,
              'text-muted-foreground',
              variant !== 'inline' && 'mt-4 max-w-md',
              'animate-in fade-in-0 slide-in-from-bottom-1 duration-400'
            )}
            aria-hidden="true"
          >
            {text}
          </p>
        )}
      </div>
    </div>
  )
}
