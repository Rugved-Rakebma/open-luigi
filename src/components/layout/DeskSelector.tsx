import { useState, useRef, useEffect, useMemo } from 'react'
import { ChevronDown, Circle } from 'lucide-react'
import { useDesk } from '@/contexts/DeskContext'
import { useMCPServerContext } from '@/contexts/MCPServerContext'
import { cn } from '@/lib/utils'
import type { Desk } from '@/lib/desk-types'

interface DeskSelectorProps {
  currentDesk: Desk | null
  onDeskChange: (desk: Desk) => void
}

export function DeskSelector({ currentDesk, onDeskChange }: DeskSelectorProps) {
  const { state } = useDesk()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const mcpContext = useMCPServerContext()

  // Pre-compute stats for all desks to avoid hooks in render
  const deskStats = useMemo(() => {
    const stats: Record<string, { connectedCount: number }> = {}
    state.desks.forEach(desk => {
      stats[desk.id] = {
        connectedCount: mcpContext.getConnectedServersCount(desk.id)
      }
    })
    return stats
  }, [state.desks, mcpContext])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleDeskSelect = (desk: Desk) => {
    onDeskChange(desk)
    setIsOpen(false)
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Section Label */}
      <div className="mb-2">
        <span className="text-xs font-normal text-muted-foreground/60 uppercase tracking-wider">Workspaces</span>
      </div>
      
      {/* Dropdown Trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "w-full flex items-center justify-between",
          "px-3 py-2.5 rounded",
          "bg-muted/30 hover:bg-muted/50",
          "transition-all duration-200",
          "text-left",
          "border border-border/20"
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <Circle className="h-2 w-2 flex-shrink-0 fill-primary" />
          <div className="min-w-0">
            <div className="font-normal text-sm truncate text-foreground">{currentDesk?.name || 'Select Workspace'}</div>
            {currentDesk?.category && (
              <div className="text-xs text-muted-foreground truncate">
                {currentDesk.category}
              </div>
            )}
          </div>
        </div>
        <ChevronDown 
          className={cn(
            "h-3.5 w-3.5 flex-shrink-0 transition-transform duration-200 text-muted-foreground",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={cn(
          "absolute top-full left-0 right-0 mt-2 z-50",
          "bg-popover border border-border/50 rounded shadow-xl",
          "py-1 max-h-64 overflow-y-auto"
        )}>
          {/* Desk Options */}
          {state.desks.map((desk) => {
            const stats = deskStats[desk.id] || { connectedCount: 0 }
            return (
              <button
                key={desk.id}
                onClick={() => handleDeskSelect(desk)}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 text-left",
                  "hover:bg-muted/30",
                  "transition-colors duration-200",
                  desk.id === currentDesk?.id && "bg-muted/30"
                )}
              >
                <Circle 
                  className="h-2 w-2 flex-shrink-0" 
                  fill={desk.id === currentDesk?.id ? "#6961eb" : stats.connectedCount > 0 ? "#22c55e" : "transparent"}
                  color={desk.id === currentDesk?.id ? "#6961eb" : stats.connectedCount > 0 ? "#22c55e" : "currentColor"}
                />
                <div className="flex-1 min-w-0">
                  <div className="font-normal text-sm truncate text-foreground">{desk.name}</div>
                  {desk.category && (
                    <div className="text-xs text-muted-foreground truncate">
                      {desk.category}
                    </div>
                  )}
                </div>
                {stats.connectedCount > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {stats.connectedCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}