import { useState, useMemo } from 'react'
import { Copy, WrapText, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TextFileViewerProps {
  content: string
  language?: string
  className?: string
}

export function TextFileViewer({ content, language = 'plaintext', className }: TextFileViewerProps) {
  const [wordWrap, setWordWrap] = useState(false)
  const [copied, setCopied] = useState(false)
  
  // Split content into lines for line numbers
  const lines = useMemo(() => content.split('\n'), [content])
  
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }
  
  // Get syntax highlighting class based on language
  const getLanguageClass = (lang: string) => {
    const languageMap: Record<string, string> = {
      'js': 'language-javascript',
      'jsx': 'language-javascript',
      'ts': 'language-typescript',
      'tsx': 'language-typescript',
      'py': 'language-python',
      'rs': 'language-rust',
      'go': 'language-go',
      'java': 'language-java',
      'cpp': 'language-cpp',
      'c': 'language-c',
      'cs': 'language-csharp',
      'php': 'language-php',
      'rb': 'language-ruby',
      'swift': 'language-swift',
      'kt': 'language-kotlin',
      'scala': 'language-scala',
      'r': 'language-r',
      'sql': 'language-sql',
      'sh': 'language-bash',
      'bash': 'language-bash',
      'css': 'language-css',
      'scss': 'language-scss',
      'html': 'language-html',
      'xml': 'language-xml',
      'json': 'language-json',
      'yaml': 'language-yaml',
      'yml': 'language-yaml',
      'toml': 'language-toml',
      'md': 'language-markdown',
      'txt': 'language-plaintext',
      'log': 'language-plaintext',
    }
    
    return languageMap[lang] || 'language-plaintext'
  }
  
  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {lines.length} lines
          </span>
          {language && language !== 'txt' && (
            <>
              <span className="text-muted-foreground">•</span>
              <span className="text-sm font-mono text-muted-foreground">
                {language.toUpperCase()}
              </span>
            </>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWordWrap(!wordWrap)}
            className={cn(
              "p-2 hover:bg-accent rounded-md transition-colors",
              wordWrap && "bg-accent"
            )}
            title="Toggle word wrap"
          >
            <WrapText className="w-4 h-4" />
          </button>
          <button
            onClick={handleCopy}
            className="p-2 hover:bg-accent rounded-md transition-colors"
            title="Copy to clipboard"
          >
            {copied ? (
              <Check className="w-4 h-4 text-green-500" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-auto bg-muted/10">
        <div className="flex">
          {/* Line numbers */}
          <div className="flex-shrink-0 select-none px-4 py-4 text-right bg-muted/20 border-r border-border">
            {lines.map((_, index) => (
              <div key={index} className="text-xs text-muted-foreground font-mono leading-6">
                {index + 1}
              </div>
            ))}
          </div>
          
          {/* Code content */}
          <div className="flex-1 px-4 py-4 overflow-x-auto">
            <pre className={cn(
              "text-sm font-mono leading-6",
              !wordWrap && "whitespace-pre",
              wordWrap && "whitespace-pre-wrap break-words"
            )}>
              <code className={getLanguageClass(language || 'plaintext')}>
                {content}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  )
}