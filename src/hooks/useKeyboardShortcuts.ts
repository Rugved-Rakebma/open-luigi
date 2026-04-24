import { useEffect } from 'react'

interface KeyboardShortcutOptions {
  onNextDesk?: () => void
  onPreviousDesk?: () => void
  onExpandDesk?: () => void
  onCollapseDesk?: () => void
  enabled?: boolean
}

export function useKeyboardShortcuts({
  onNextDesk,
  onPreviousDesk,
  onExpandDesk,
  onCollapseDesk,
  enabled = true
}: KeyboardShortcutOptions) {
  useEffect(() => {
    if (!enabled) return

    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle CMD key combinations (Meta key on macOS)
      if (!event.metaKey) return

      // Check for arrow key combinations
      switch (event.key) {
        case 'ArrowRight':
          event.preventDefault()
          onNextDesk?.()
          break
        case 'ArrowLeft':
          event.preventDefault()
          onPreviousDesk?.()
          break
        case 'ArrowDown':
          event.preventDefault()
          onExpandDesk?.()
          break
        case 'ArrowUp':
          event.preventDefault()
          onCollapseDesk?.()
          break
      }
    }

    // Attach global event listener
    document.addEventListener('keydown', handleKeyDown)

    // Cleanup event listener on unmount
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onNextDesk, onPreviousDesk, onExpandDesk, onCollapseDesk, enabled])
}