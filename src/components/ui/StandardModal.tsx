import * as React from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './dialog'
import { cn } from '@/lib/utils'

interface StandardModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  headerAction?: React.ReactNode  // For magic buttons, etc. in header
  footer?: React.ReactNode  // Footer content (buttons, etc.)
  children: React.ReactNode  // Main content
  className?: string  // Additional classes for DialogContent
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full'  // Predefined sizes
  contentClassName?: string  // Classes for the content area
}

const sizeClasses = {
  sm: 'max-w-md',
  md: 'max-w-2xl',
  lg: 'max-w-4xl',
  xl: 'max-w-6xl',
  full: 'max-w-7xl'
}

export function StandardModal({
  open,
  onOpenChange,
  title,
  description,
  headerAction,
  footer,
  children,
  className,
  size = 'md',
  contentClassName
}: StandardModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn(
        sizeClasses[size],
        "h-[80vh] p-2 flex flex-col",
        className
      )}>
        {/* Header - Always present, consistent padding */}
        <DialogHeader className="px-6 pt-6 pb-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <DialogTitle>{title}</DialogTitle>
              {description && (
                <DialogDescription className="mt-1">
                  {description}
                </DialogDescription>
              )}
            </div>
            {headerAction && (
              <div className="ml-4">
                {headerAction}
              </div>
            )}
          </div>
        </DialogHeader>
        
        {/* Content Area - Scrollable, flexible height */}
        <div className={cn(
          "flex-1 overflow-hidden px-6",
          contentClassName
        )}>
          {children}
        </div>
        
        {/* Footer - Optional, consistent styling */}
        {footer && (
          <DialogFooter className="px-6 py-4 border-t flex-shrink-0">
            {footer}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

// Export a variant specifically for forms
export function FormModal(props: StandardModalProps) {
  return (
    <StandardModal
      {...props}
      contentClassName={cn(
        "overflow-y-auto", // Forms often need scrolling
        props.contentClassName
      )}
    />
  )
}

// Export a variant specifically for selection/browse modals
export function SelectionModal(props: StandardModalProps) {
  return (
    <StandardModal
      {...props}
      size={props.size || 'lg'}  // Default to larger size for browsing
    />
  )
}