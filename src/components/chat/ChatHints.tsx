import React, { useState, useEffect } from 'react'
import type { Prompt } from '@/lib/desk-types'

interface ChatHintsProps {
  inputValue: string
  showPromptSelector: boolean
  activePrompt: Prompt | null
  isLoading?: boolean
}

/**
 * Displays contextual hints for the chat input with cycling animation for multiple hints
 */
// Helper function to emphasize special characters
const formatHintText = (text: string): React.ReactNode => {
  // Replace / and : with emphasized versions
  const parts = text.split(/([/:])/)
  return parts.map((part, index) => {
    if (part === '/' || part === ':') {
      return (
        <span key={index} className="font-bold text-foreground">
          {part}
        </span>
      )
    }
    return part
  })
}

export const ChatHints = React.memo(({
  inputValue,
  showPromptSelector,
  activePrompt,
  isLoading = false
}: ChatHintsProps) => {
  // Define hint arrays for different states
  const emptyInputHints = [
    "Type / to use a prompt to initiate a workflow",
    "Type : to browse and attach resources"
  ]
  
  // Current hint index for cycling
  const [hintIndex, setHintIndex] = useState(0)
  
  // Determine which hints to show based on state
  const getHints = (): string[] => {
    // Don't show hints while loading
    if (isLoading) return []
    
    if (showPromptSelector) {
      return ["Use arrow keys or type to find the prompt. Hit Tab to select it."]
    }
    
    if (activePrompt) {
      return ["Use Tab to jump to the next parameter."]
    }
    
    if (!inputValue) {
      return emptyInputHints
    }
    
    // No hint for regular typing
    return []
  }

  const hints = getHints()
  
  // Cycle through hints when we have multiple
  useEffect(() => {
    // Only cycle if we have multiple hints and we're showing empty input hints
    if (!inputValue && !isLoading && !showPromptSelector && !activePrompt) {
      if (emptyInputHints.length > 1) {
        const timer = setInterval(() => {
          setHintIndex(prev => (prev + 1) % emptyInputHints.length)
        }, 3000)
        
        return () => clearInterval(timer)
      }
    } else {
      // Reset index when state changes
      setHintIndex(0)
    }
  }, [inputValue, isLoading, showPromptSelector, activePrompt])
  
  // Get current and previous hints for smooth transition
  const currentHint = hints[hintIndex] || ""
  const prevIndex = hintIndex === 0 ? hints.length - 1 : hintIndex - 1
  const prevHint = hints[prevIndex] || ""
  
  // Track if we're transitioning
  const [isTransitioning, setIsTransitioning] = useState(false)
  
  // Trigger transition animation when index changes
  useEffect(() => {
    if (hints.length > 1) {
      setIsTransitioning(true)
      const timer = setTimeout(() => {
        setIsTransitioning(false)
      }, 300) // Match animation duration
      return () => clearTimeout(timer)
    }
  }, [hintIndex])

  // Always render the container to prevent layout shift
  return (
    <div className="mt-2 px-4 h-5 relative overflow-hidden">
      {hints.length > 1 && isTransitioning && prevHint && (
        <p 
          key={`prev-${prevHint}-${prevIndex}`}
          className="text-xs text-gray-600 dark:text-gray-400 absolute inset-x-4 animate-slide-out-down"
        >
          {formatHintText(prevHint)}
        </p>
      )}
      
      {currentHint && (
        <p 
          key={`current-${currentHint}-${hintIndex}`}
          className={`text-xs text-gray-600 dark:text-gray-400 absolute inset-x-4 ${
            hints.length > 1 && isTransitioning ? 'animate-slide-down' : ''
          }`}
        >
          {formatHintText(currentHint)}
        </p>
      )}
    </div>
  )
})

ChatHints.displayName = 'ChatHints'

export default ChatHints