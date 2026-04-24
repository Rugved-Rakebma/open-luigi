import { useState, useRef, useEffect } from 'react'

interface EditableTitleProps {
  value: string
  onChange: (newValue: string) => void
  textSize?: 'sm' | 'base' | 'lg' | 'xl'
  placeholder?: string
  className?: string
}

export function EditableTitle({ 
  value, 
  onChange, 
  textSize = 'lg',
  placeholder = 'Enter title...',
  className = ''
}: EditableTitleProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState(value)
  const inputRef = useRef<HTMLInputElement>(null)

  const textSizeClasses = {
    sm: 'text-sm',
    base: 'text-base', 
    lg: 'text-lg',
    xl: 'text-xl'
  }

  const paddingClasses = 'px-1 py-0.5'

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  useEffect(() => {
    setEditValue(value)
  }, [value])

  const handleClick = () => {
    setIsEditing(true)
  }

  const handleBlur = () => {
    setIsEditing(false)
    if (editValue.trim() !== value) {
      onChange(editValue.trim() || value)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      setIsEditing(false)
      if (editValue.trim() !== value) {
        onChange(editValue.trim() || value)
      }
    } else if (e.key === 'Escape') {
      setEditValue(value)
      setIsEditing(false)
    }
  }

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`
          font-semibold bg-transparent border-none outline-none w-full
          ${textSizeClasses[textSize]} ${paddingClasses} ${className}
          focus:ring-1 focus:ring-primary/20 rounded
        `}
      />
    )
  }

  return (
    <button
      onClick={handleClick}
      className={`
        font-semibold text-left bg-transparent border-none outline-none w-full
        ${textSizeClasses[textSize]} ${paddingClasses} ${className}
        hover:bg-muted/50 rounded transition-colors cursor-text
      `}
    >
      {value || placeholder}
    </button>
  )
}