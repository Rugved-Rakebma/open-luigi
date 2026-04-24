import { useState, useEffect } from 'react'
import { Sparkles, Zap } from 'lucide-react'

interface PromptSuggestionsProps {
  onSelectPrompt: (prompt: string) => void
  isVisible: boolean
  workflowStarters?: string[]
  conversationStarters?: string[]
}

// Default workflow starters - simple, actionable prompts
const DEFAULT_WORKFLOW_STARTERS = [
  "List my recent documents",
  "Show today's tasks and events",
  "Check server connection status",
  "Find files modified this week",
  "Summarize recent activity"
]

// Conversation starters - simple discovery prompts
const CONVERSATION_STARTERS = [
  "What tools do you have access to?",
  "What can you help me with?",
  "Show me how to use your tools"
]

export function PromptSuggestions({ onSelectPrompt, isVisible, workflowStarters, conversationStarters }: PromptSuggestionsProps) {
  const [animateIn, setAnimateIn] = useState(false)

  useEffect(() => {
    if (isVisible) {
      // Delay animation for smooth appearance
      const timer = setTimeout(() => setAnimateIn(true), 200)
      return () => clearTimeout(timer)
    } else {
      setAnimateIn(false)
    }
  }, [isVisible])

  if (!isVisible) return null

  // Use provided workflowStarters or fall back to defaults
  // Ensure workflowStarters is an array before using it
  const effectiveWorkflowStarters = Array.isArray(workflowStarters) && workflowStarters.length > 0
    ? workflowStarters // Use all workflow starters
    : DEFAULT_WORKFLOW_STARTERS

  // Use provided conversationStarters or fall back to defaults
  const effectiveConversationStarters = Array.isArray(conversationStarters) && conversationStarters.length > 0
    ? conversationStarters // Use all conversation starters
    : CONVERSATION_STARTERS

  return (
    <div className="px-4 pb-4 space-y-6">
      {/* Workflow Starters - animates in second (top section) */}
      <div
        className="transition-all duration-1000 ease-out"
        style={{
          opacity: animateIn ? 1 : 0,
          transform: animateIn ? 'translateY(0)' : 'translateY(-12px)',
          transitionDelay: '1200ms'
        }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-3.5 h-3.5 text-muted-foreground/60" />
          <span className="text-xs text-muted-foreground/60 font-medium">Workflow Starters</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {effectiveWorkflowStarters.map((suggestion, index) => (
            <button
              key={`workflow-${index}`}
              onClick={() => onSelectPrompt(suggestion)}
              className="px-2 py-1 text-xs text-foreground/80 bg-muted/10
                       rounded-lg border border-border/30
                       hover:bg-muted/30 transition-colors cursor-pointer"
              style={{
                opacity: animateIn ? 1 : 0,
                transform: animateIn ? 'translateY(0)' : 'translateY(-10px)',
                transition: 'all 1000ms ease-out',
                transitionDelay: `${1500 + index * 150}ms`
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Starters - animates in first (bottom section) */}
      <div
        className="transition-all duration-1000 ease-out"
        style={{
          opacity: animateIn ? 1 : 0,
          transform: animateIn ? 'translateY(0)' : 'translateY(-12px)',
          transitionDelay: '0ms'
        }}
      >
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-muted-foreground/60" />
          <span className="text-xs text-muted-foreground/60 font-medium">Conversation Starters</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {effectiveConversationStarters.map((suggestion, index) => (
            <button
              key={`conversation-${index}`}
              onClick={() => onSelectPrompt(suggestion)}
              className="px-2 py-1 text-xs text-foreground/80 bg-muted/10
                       rounded-lg border border-border/30
                       hover:bg-muted/30 transition-colors cursor-pointer"
              style={{
                opacity: animateIn ? 1 : 0,
                transform: animateIn ? 'translateY(0)' : 'translateY(-10px)',
                transition: 'all 1000ms ease-out',
                transitionDelay: `${300 + index * 150}ms`
              }}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}