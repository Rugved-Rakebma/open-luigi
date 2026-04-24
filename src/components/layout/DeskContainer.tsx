import { useState, useEffect } from 'react'
import { MainLayout } from './MainLayout'
import { DeskCreation } from '@/components/desk/DeskCreation'
import { useDesk } from '@/contexts/DeskContext'
import { useGestures } from '@/hooks/useGestures'
import { cn } from '@/lib/utils'

interface DeskContainerProps {
  onLogout: () => void
}

export function DeskContainer({ onLogout }: DeskContainerProps) {
  const { state, selectDesk, nextDesk, previousDesk } = useDesk()
  const [showDeskCreation, setShowDeskCreation] = useState(false)
  const [hasInitialized, setHasInitialized] = useState(false)

  // Track which desks have been mounted (for state preservation)
  const [mountedDesks, setMountedDesks] = useState<Set<string>>(
    () => new Set(state.activeDesk?.id ? [state.activeDesk.id] : [])
  )

  // Gesture navigation only (keyboard shortcuts removed)
  useGestures({
    onSwipeLeft: nextDesk,
    onSwipeRight: previousDesk,
    enabled: true,
    threshold: 50
  })

  // Mark as initialized after first render
  useEffect(() => {
    if (state.activeDesk && !hasInitialized) {
      setHasInitialized(true)
    }
  }, [state.activeDesk, hasInitialized])

  // Mount desk when it becomes active
  useEffect(() => {
    if (state.activeDesk?.id && !mountedDesks.has(state.activeDesk.id)) {
      setMountedDesks(prev => new Set([...prev, state.activeDesk!.id]))
    }
  }, [state.activeDesk?.id, mountedDesks])

  const handleDeskChange = (desk: typeof state.desks[0]) => {
    selectDesk(desk)
  }


  const handleOpenDeskCreation = () => {
    setShowDeskCreation(true)
  }

  const handleCloseDeskCreation = () => {
    setShowDeskCreation(false)
  }

  // Show desk creation when no desks exist (first-time experience)
  if (state.desks.length === 0) {
    return (
      <div className="h-full bg-background">
        <DeskCreation
          onClose={() => {}}
          isOnboarding={true}
        />
      </div>
    )
  }

  return (
    <div className="h-full relative bg-background">
      {/* Tab-based MainLayout instances - only render mounted desks */}
      {state.desks.map((desk) => {
        const isActive = state.activeDesk?.id === desk.id
        const shouldMount = mountedDesks.has(desk.id)

        // Skip unmounted desks entirely
        if (!shouldMount) return null

        return (
          <div
            key={desk.id}
            className={cn(
              "absolute inset-0",
              // Only add transitions after initial render
              hasInitialized ? "transition-opacity duration-300 ease-out" : "",
              isActive
                ? "opacity-100 pointer-events-auto z-10"
                : "opacity-0 pointer-events-none z-0"
            )}
          >
            <MainLayout
              deskId={desk.id}
              onDeskChange={handleDeskChange}
              onOpenSettings={() => {}}
              onOpenDeskCreation={handleOpenDeskCreation}
              onLogout={onLogout}
            />
          </div>
        )
      })}

      {/* Desk Creation Overlay */}
      {showDeskCreation && (
        <div className="absolute inset-0 bg-background z-50">
          <DeskCreation onClose={handleCloseDeskCreation} />
        </div>
      )}
    </div>
  )
}