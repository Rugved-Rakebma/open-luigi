import { useEffect, useRef, useState, RefObject } from 'react'

interface UseAutoScrollOptions {
  threshold?: number
}

export function useAutoScroll(
  dependency: any[], // What triggers scroll (e.g., message count)
  options: UseAutoScrollOptions = {}
): {
  scrollRef: RefObject<HTMLDivElement>
  isUserScrolling: boolean
  scrollToEnd: (behavior?: ScrollBehavior) => void
  scrollToLastMessage: (behavior?: ScrollBehavior) => void
} {
  const {
    threshold = 100
  } = options

  const scrollRef = useRef<HTMLDivElement>(null)
  const [isUserScrolling, setIsUserScrolling] = useState(false)

  // Scroll to the absolute bottom of the container
  const scrollToEnd = (behavior: ScrollBehavior = 'smooth') => {
    if (!scrollRef.current) return
    
    const container = scrollRef.current
    container.scrollTo({
      top: container.scrollHeight,
      behavior
    })
  }

  // Scroll to show the last message (at the top of viewport with padding)
  const scrollToLastMessage = (behavior: ScrollBehavior = 'smooth') => {
    if (!scrollRef.current) return
    
    const container = scrollRef.current
    const messages = container.querySelectorAll('[data-message-id]')
    
    if (messages.length === 0) {
      // No messages, scroll to bottom
      scrollToEnd(behavior)
      return
    }
    
    // Scroll to top of last message with small offset
    const lastMessage = messages[messages.length - 1] as HTMLElement
    container.scrollTo({
      top: lastMessage.offsetTop - 100,
      behavior
    })
  }

  // Detect user scrolling
  useEffect(() => {
    const element = scrollRef.current
    if (!element) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = element
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight
      const userHasScrolled = distanceFromBottom > threshold

      setIsUserScrolling(userHasScrolled)
    }

    element.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      element.removeEventListener('scroll', handleScroll)
    }
  }, [threshold])

  // Auto-scroll effect - for new messages in ongoing conversations
  useEffect(() => {
    if (isUserScrolling || !scrollRef.current) return
    if (dependency[0] === 0) return // Skip if no items
    
    // Use requestAnimationFrame to ensure DOM is ready
    requestAnimationFrame(() => {
      scrollToLastMessage('smooth')
    })
  }, dependency)

  return {
    scrollRef,
    isUserScrolling,
    scrollToEnd,
    scrollToLastMessage
  }
}