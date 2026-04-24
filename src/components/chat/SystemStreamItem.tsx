/**
 * SystemStreamItem Component
 * 
 * Displays system messages in the message stream for interaction status,
 * errors, and other system-level notifications.
 */

import React from 'react'
import { Info, AlertTriangle, XCircle, CheckCircle } from 'lucide-react'
import { StreamItemTimestamp } from './StreamItem'
import type { SystemStreamItem as SystemStreamItemType } from '@/lib/message-stream-types'

interface SystemStreamItemProps {
  item: SystemStreamItemType
  onClick?: () => void
  onRetry?: () => void
  isGrouped?: boolean
  isFirst?: boolean
  isLast?: boolean
  className?: string
}

export const SystemStreamItem = React.memo(({
  item,
  onClick,
  onRetry: _onRetry,
  className = ''
}: SystemStreamItemProps) => {
  const handleClick = () => {
    onClick?.()
  }

  // Get level-specific styling
  const getLevelStyles = () => {
    switch (item.level) {
      case 'info':
        return {
          borderColor: 'border-info',
          bgColor: 'bg-info-background',
          textColor: 'text-info-foreground',
          iconColor: 'text-info',
          icon: <Info className="w-4 h-4" />
        }
      case 'warning':
        return {
          borderColor: 'border-warning',
          bgColor: 'bg-warning-background',
          textColor: 'text-warning-foreground',
          iconColor: 'text-warning',
          icon: <AlertTriangle className="w-4 h-4" />
        }
      case 'error':
        return {
          borderColor: 'border-error',
          bgColor: 'bg-error-background',
          textColor: 'text-error-foreground',
          iconColor: 'text-error',
          icon: <XCircle className="w-4 h-4" />
        }
      default:
        return {
          borderColor: 'border-border',
          bgColor: 'bg-muted',
          textColor: 'text-foreground',
          iconColor: 'text-muted-foreground',
          icon: <CheckCircle className="w-4 h-4" />
        }
    }
  }

  const levelStyles = getLevelStyles()

  return (
    <div 
      className={`group flex items-start space-x-3 py-6 ${className}`}
      onClick={handleClick}
    >
      {/* Spacer to align with messages that have icons */}
      <div className="flex-shrink-0 w-8" />
      
      {/* System Message Content */}
      <div className={`
        flex-1 min-w-0 px-4 py-3 rounded-lg border-l-4 
        ${levelStyles.borderColor} ${levelStyles.bgColor} 
        shadow-sm
      `}>
        {/* Header with icon and title */}
        <div className="flex items-center mb-2">
          <div className="flex items-center space-x-2">
            <div className={`flex-shrink-0 ${levelStyles.iconColor}`}>
              {levelStyles.icon}
            </div>
            <span className={`text-sm font-medium ${levelStyles.textColor}`}>
              System Message
            </span>
          </div>
        </div>
        
        {/* Message content */}
        <p className={`text-sm ${levelStyles.textColor}`}>
          {item.content}
        </p>
      </div>
      
      {/* Right spacer to match message width */}
      <div className="flex-shrink-0 w-8" />
    </div>
  )
})

SystemStreamItem.displayName = 'SystemStreamItem'

// Specialized variants for different contexts
export const CompactSystemStreamItem = React.memo((props: SystemStreamItemProps) => {
  const { item } = props
  const levelStyles = {
    info: 'text-info',
    warning: 'text-warning',
    error: 'text-error'
  }

  return (
    <div className="flex items-center justify-center">
      <div className="flex items-center space-x-2 px-3 py-1 bg-muted rounded-full">
        <Info className={`w-4 h-4 ${levelStyles[item.level] || 'text-muted-foreground'}`} />
        <span className="text-xs text-foreground">
          {item.content}
        </span>
        <StreamItemTimestamp timestamp={item.timestamp} />
      </div>
    </div>
  )
})

CompactSystemStreamItem.displayName = 'CompactSystemStreamItem'

export const DetailedSystemStreamItem = React.memo((props: SystemStreamItemProps) => {
  return (
    <div className="space-y-2">
      <SystemStreamItem {...props} />
      
      {/* Additional metadata in detailed view */}
      <div className="text-xs text-muted-foreground text-center space-y-1">
        <div>Message ID: {props.item.id}</div>
        <div>Level: {props.item.level}</div>
        <div>Generated: {props.item.timestamp.toLocaleString()}</div>
      </div>
    </div>
  )
})

DetailedSystemStreamItem.displayName = 'DetailedSystemStreamItem'

// Export default
export default SystemStreamItem