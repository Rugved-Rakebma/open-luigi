/**
 * Semantic color utilities for theme-aware components
 * These utilities provide consistent semantic coloring across themes
 */

export type SemanticColorType = 'warning' | 'info' | 'success' | 'error'

export interface SemanticColorSet {
  color: string
  foreground: string
  background: string
}

/**
 * Get semantic color CSS variables for a given type
 */
export function getSemanticColors(type: SemanticColorType): SemanticColorSet {
  switch (type) {
    case 'warning':
      return {
        color: 'var(--color-warning)',
        foreground: 'var(--color-warning-foreground)',
        background: 'var(--color-warning-background)'
      }
    case 'info':
      return {
        color: 'var(--color-info)',
        foreground: 'var(--color-info-foreground)',
        background: 'var(--color-info-background)'
      }
    case 'success':
      return {
        color: 'var(--color-success)',
        foreground: 'var(--color-success-foreground)',
        background: 'var(--color-success-background)'
      }
    case 'error':
      return {
        color: 'var(--color-destructive)',
        foreground: 'var(--color-destructive-foreground)',
        background: 'var(--color-destructive)',
      }
  }
}

/**
 * Create inline styles for semantic color components
 */
export function createSemanticStyles(type: SemanticColorType, variant: 'solid' | 'soft' = 'soft') {
  const colors = getSemanticColors(type)
  
  if (variant === 'solid') {
    return {
      backgroundColor: colors.color,
      color: colors.foreground,
      borderColor: colors.color,
    }
  }
  
  // 'soft' variant - background with border
  return {
    backgroundColor: colors.background,
    color: colors.foreground,
    borderColor: colors.color,
    borderWidth: '1px',
  }
}

/**
 * Create hover effect styles for interactive semantic elements
 */
export function createSemanticHoverStyles(_type: SemanticColorType) {
  // const colors = getSemanticColors(type) // TODO: Use colors for proper hover effects
  
  return {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => {
      e.currentTarget.style.opacity = '0.8'
    },
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => {
      e.currentTarget.style.opacity = '1'
    }
  }
}

/**
 * Get icon color for semantic type
 */
export function getSemanticIconColor(type: SemanticColorType): React.CSSProperties {
  const colors = getSemanticColors(type)
  return { color: colors.color }
}

/**
 * Get text color for semantic type
 */
export function getSemanticTextColor(type: SemanticColorType, secondary: boolean = false): React.CSSProperties {
  const colors = getSemanticColors(type)
  return { 
    color: secondary ? colors.color : colors.foreground,
    ...(secondary && { opacity: '0.8' })
  }
}