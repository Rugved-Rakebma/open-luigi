/**
 * File utility functions
 */

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) {
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
      if (diffHours === 0) {
        const diffMinutes = Math.floor(diffMs / (1000 * 60))
        if (diffMinutes === 0) {
          return 'Just now'
        }
        return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`
      }
      return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
    }
    
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} week${Math.floor(diffDays / 7) === 1 ? '' : 's'} ago`
    
    return date.toLocaleDateString()
  } catch {
    return dateString
  }
}

export function getFileExtension(filename: string): string {
  const parts = filename.split('.')
  return parts.length > 1 ? parts.pop()?.toLowerCase() || '' : ''
}

export function getFileType(filename: string): 'image' | 'code' | 'data' | 'document' | 'text' | 'unknown' {
  const ext = getFileExtension(filename)
  
  const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico']
  const codeExts = ['js', 'jsx', 'ts', 'tsx', 'py', 'rs', 'go', 'java', 'cpp', 'c', 'cs', 'php', 'rb', 'swift', 'kt', 'scala', 'r', 'dart']
  const dataExts = ['json', 'csv', 'tsv', 'xml', 'yaml', 'yml', 'toml']
  const docExts = ['md', 'markdown', 'pdf', 'doc', 'docx', 'txt', 'rtf']
  
  if (imageExts.includes(ext)) return 'image'
  if (codeExts.includes(ext)) return 'code'
  if (dataExts.includes(ext)) return 'data'
  if (docExts.includes(ext)) return 'document'
  if (ext === 'txt' || ext === 'log') return 'text'
  
  return 'unknown'
}