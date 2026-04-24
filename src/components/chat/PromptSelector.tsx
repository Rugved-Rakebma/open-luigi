import React, { useEffect, useRef } from 'react'
import { Command } from 'lucide-react'
import type { Prompt } from '@/lib/desk-types'
import { cn } from '@/lib/utils'

interface PromptSelectorProps {
  prompts: Prompt[]
  selectedIndex: number
  onSelect: (prompt: Prompt) => void
  onIndexChange: (index: number) => void
  onClose: () => void
}

export const PromptSelector = React.memo(({
  prompts,
  selectedIndex,
  onSelect,
  onIndexChange,
  onClose
}: PromptSelectorProps) => {
  const listRef = useRef<HTMLDivElement>(null)
  const selectedRef = useRef<HTMLDivElement>(null)

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          if (selectedIndex < prompts.length - 1) {
            onIndexChange(selectedIndex + 1)
          }
          break
        case 'ArrowUp':
          e.preventDefault()
          if (selectedIndex > 0) {
            onIndexChange(selectedIndex - 1)
          }
          break
        case 'Escape':
          e.preventDefault()
          onClose()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedIndex, prompts, onIndexChange, onClose])

  // Scroll selected item into view
  useEffect(() => {
    if (selectedRef.current && listRef.current) {
      const listRect = listRef.current.getBoundingClientRect()
      const selectedRect = selectedRef.current.getBoundingClientRect()
      
      if (selectedRect.bottom > listRect.bottom) {
        selectedRef.current.scrollIntoView({ block: 'end', behavior: 'smooth' })
      } else if (selectedRect.top < listRect.top) {
        selectedRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' })
      }
    }
  }, [selectedIndex])

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()
        if (prompts[selectedIndex]) {
          onSelect(prompts[selectedIndex])
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        onIndexChange(Math.min(selectedIndex + 1, prompts.length - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        onIndexChange(Math.max(selectedIndex - 1, 0))
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [prompts, selectedIndex, onSelect, onIndexChange])

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (listRef.current && !listRef.current.contains(e.target as Node)) {
        onClose()
      }
    }

    setTimeout(() => {
      document.addEventListener('mousedown', handleClickOutside)
    }, 0)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [onClose])

  if (prompts.length === 0) {
    return (
      <div className="absolute bottom-full mb-2 w-full max-w-md bg-card rounded-lg shadow-lg border border-border p-4">
        <p className="text-sm text-muted-foreground text-center">
          No prompts found. Create your first prompt in the Prompts screen.
        </p>
      </div>
    )
  }

  return (
    <div 
      ref={listRef}
      className="absolute bottom-full mb-2 w-full max-w-md bg-card rounded-lg shadow-lg border border-border overflow-hidden"
    >
      <div className="max-h-[200px] overflow-y-auto">
        {prompts.map((prompt, index) => (
          <div
            key={prompt.id}
            ref={index === selectedIndex ? selectedRef : null}
            className={cn(
              "px-4 py-3 cursor-pointer transition-colors",
              "hover:bg-accent",
              index === selectedIndex && "bg-accent"
            )}
            onClick={() => onSelect(prompt)}
            onMouseEnter={() => onIndexChange(index)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Command className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                    {prompt.title}
                  </h4>
                </div>
                {prompt.variables.length > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 ml-6">
                    {prompt.variables.length} parameter{prompt.variables.length > 1 ? 's' : ''}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="border-t border-gray-200 dark:border-gray-700 px-4 py-2">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          ↑↓ Navigate • Tab Select • Esc Cancel
        </p>
      </div>
    </div>
  )
})

PromptSelector.displayName = 'PromptSelector'

export default PromptSelector