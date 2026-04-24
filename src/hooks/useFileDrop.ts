import { useState, useEffect, useRef } from 'react'
import { getCurrentWebviewWindow } from '@tauri-apps/api/webviewWindow'

interface UseFileDropOptions {
  onDrop: (files: string[]) => void | Promise<void>
  enabled?: boolean
}

// Global state for drag events
let globalListener: (() => void) | null = null
let dropHandlers = new Set<(files: string[]) => void | Promise<void>>()
let dragSubscribers = new Set<(isDragging: boolean) => void>()

// Setup the global listener once
async function setupGlobalListener() {
  if (globalListener) return
  
  try {
    const webviewWindow = getCurrentWebviewWindow()
    
    globalListener = await webviewWindow.onDragDropEvent(async (event) => {
      console.log('[useFileDrop] Drag event:', event)
      const payload = event.payload as any
      const { type, paths } = payload
      
      if (type === 'enter') {
        console.log('[useFileDrop] Drag enter')
        // Notify all subscribers that dragging started
        dragSubscribers.forEach(sub => sub(true))
      } else if (type === 'leave') {
        console.log('[useFileDrop] Drag leave')
        // Notify all subscribers that dragging stopped
        dragSubscribers.forEach(sub => sub(false))
      } else if (type === 'drop') {
        console.log('[useFileDrop] Drop event with paths:', paths)
        console.log('[useFileDrop] Number of handlers:', dropHandlers.size)
        // Notify all subscribers that dragging stopped
        dragSubscribers.forEach(sub => sub(false))
        
        // Call ALL drop handlers (they should check if they're the active view)
        if (paths && paths.length > 0) {
          dropHandlers.forEach(handler => {
            console.log('[useFileDrop] Calling handler')
            handler(paths)
          })
        }
      }
    })
  } catch (err) {
    console.error('Failed to setup global drag drop listener:', err)
  }
}

export function useFileDrop({ onDrop, enabled = true }: UseFileDropOptions) {
  const [isDragging, setIsDragging] = useState(false)
  const onDropRef = useRef(onDrop)
  onDropRef.current = onDrop
  
  useEffect(() => {
    console.log('[useFileDrop] Hook effect, enabled:', enabled)
    if (!enabled) return
    
    // Setup global listener if not already setup
    setupGlobalListener()
    
    // Subscribe to drag events
    const dragHandler = (dragging: boolean) => setIsDragging(dragging)
    dragSubscribers.add(dragHandler)
    console.log('[useFileDrop] Added drag subscriber, total:', dragSubscribers.size)
    
    // Add drop handler
    dropHandlers.add(onDropRef.current)
    console.log('[useFileDrop] Added drop handler, total:', dropHandlers.size)
    
    return () => {
      // Cleanup
      dragSubscribers.delete(dragHandler)
      dropHandlers.delete(onDropRef.current)
      console.log('[useFileDrop] Cleanup - handlers:', dropHandlers.size, 'subscribers:', dragSubscribers.size)
    }
  }, [enabled])
  
  return { isDragging }
}