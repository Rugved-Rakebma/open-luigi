import { useEffect, useRef } from 'react'

interface GestureOptions {
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  onSwipeUp?: () => void
  threshold?: number
  enabled?: boolean
  enableVertical?: boolean // Only process vertical swipes when true
}

export function useGestures({
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  threshold = 50,
  enabled = true,
  enableVertical = false
}: GestureOptions) {
  const startX = useRef<number | null>(null)
  const startY = useRef<number | null>(null)
  const isTwoFingerGesture = useRef(false)
  const isWheelGestureActive = useRef(false)
  const wheelEndTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!enabled) return

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault()
        isTwoFingerGesture.current = true
        startX.current = e.touches[0].clientX
        startY.current = e.touches[0].clientY
      } else {
        isTwoFingerGesture.current = false
        startX.current = null
        startY.current = null
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (isTwoFingerGesture.current && e.touches.length === 2) {
        e.preventDefault()
      }
    }

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isTwoFingerGesture.current || startX.current === null || startY.current === null) {
        return
      }

      const endX = e.changedTouches[0].clientX
      const endY = e.changedTouches[0].clientY
      const deltaX = endX - startX.current
      const deltaY = endY - startY.current

      // Check horizontal swipes first (always enabled)
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > threshold) {
        if (deltaX > 0) {
          onSwipeRight?.()
        } else {
          onSwipeLeft?.()
        }
      }
      // Check vertical swipes only when enabled and upward
      else if (enableVertical && Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > threshold) {
        if (deltaY > 0) { // Positive deltaY means upward swipe
          onSwipeUp?.()
        }
        // Ignore downward swipes (deltaY < 0)
      }

      startX.current = null
      startY.current = null
      isTwoFingerGesture.current = false
    }

    const handleWheel = (e: WheelEvent) => {
      // Check horizontal swipes first (always enabled)
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > threshold) {
        e.preventDefault()
        
        // Only trigger once per gesture
        if (!isWheelGestureActive.current) {
          isWheelGestureActive.current = true
          
          if (e.deltaX > 0) {
            onSwipeRight?.()
          } else {
            onSwipeLeft?.()
          }
        }
        
        // Clear any existing timer
        if (wheelEndTimer.current) {
          clearTimeout(wheelEndTimer.current)
        }
        
        // Set a timer to reset the gesture after user stops swiping
        wheelEndTimer.current = setTimeout(() => {
          isWheelGestureActive.current = false
        }, 50)
      }
      // Check vertical swipes only when enabled and downward
      else if (enableVertical && Math.abs(e.deltaY) > Math.abs(e.deltaX) && Math.abs(e.deltaY) > threshold) {
        e.preventDefault()
        
        // Only trigger once per gesture
        if (!isWheelGestureActive.current) {
          isWheelGestureActive.current = true
          
          if (e.deltaY > 0) { // Positive deltaY means downward swipe
            onSwipeUp?.()
          }
          // Ignore upward swipes (deltaY < 0)
        }
        
        // Clear any existing timer
        if (wheelEndTimer.current) {
          clearTimeout(wheelEndTimer.current)
        }
        
        // Set a timer to reset the gesture after user stops swiping
        wheelEndTimer.current = setTimeout(() => {
          isWheelGestureActive.current = false
        }, 50)
      }
    }

    document.addEventListener('touchstart', handleTouchStart, { passive: false })
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd, { passive: false })
    document.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      document.removeEventListener('touchstart', handleTouchStart)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
      document.removeEventListener('wheel', handleWheel)
      
      if (wheelEndTimer.current) {
        clearTimeout(wheelEndTimer.current)
      }
    }
  }, [onSwipeLeft, onSwipeRight, onSwipeUp, threshold, enabled, enableVertical])
}