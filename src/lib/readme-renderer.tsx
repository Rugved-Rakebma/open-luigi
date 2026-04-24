/**
 * README-to-UI Renderer
 * 
 * Transforms standard README markdown into rich UI components.
 * Phase 1: Works with standard markdown (no LLM changes required)
 * Phase 2: Progressive enhancement with pattern detection
 * Phase 3: Custom syntax support (future)
 */

import { ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CodeBlock } from '@/components/common/CodeBlock'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Info,
  AlertCircle,
  CheckCircle,
  XCircle 
} from 'lucide-react'

interface ReadmeRendererProps {
  content: string
  onMCPAction?: (url: string) => void
  className?: string
}

/**
 * Check if content is README format (vs JSON dashboard config)
 */
export function isReadmeFormat(content: string): boolean {
  // If it starts with { and ends with }, likely JSON
  const trimmed = content.trim()
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      JSON.parse(trimmed)
      return false // Valid JSON, not README
    } catch {
      // Invalid JSON, treat as README
    }
  }
  
  // Check for markdown indicators
  return trimmed.includes('#') || 
         trimmed.includes('|') || 
         trimmed.includes('```') ||
         trimmed.includes('**') ||
         trimmed.includes('- ') ||
         trimmed.includes('>')
}


/**
 * Render README content with enhanced UI components
 */
export function renderReadmeContent({ 
  content, 
  onMCPAction,
  className = ''
}: ReadmeRendererProps): ReactNode {
  
  // Pre-process content to detect patterns
  const processedContent = enhanceMarkdownPatterns(content)
  
  const handleMCPAction = async (url: string) => {
    console.log('[README Renderer] MCP action triggered:', url)
    
    if (onMCPAction) {
      onMCPAction(url)
      return
    }
    
    // Default MCP handling
    try {
      const [protocol, rest] = url.split('://')
      if (protocol === 'mcp' && rest) {
        const [server, ...pathParts] = rest.split('/')
        const action = pathParts.join('/')
        
        // This would need to be implemented based on your MCP architecture
        console.log('[README Renderer] Would execute MCP:', { server, action })
      }
    } catch (error) {
      console.error('[README Renderer] Failed to handle MCP action:', error)
    }
  }
  
  return (
    <div className={`readme-content prose prose-gray dark:prose-invert max-w-none ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Enhanced headers with gradient cards
          h1: ({children}) => (
            <Card className="p-6 mb-6 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-0">
              <h1 className="text-3xl font-bold m-0">{children}</h1>
            </Card>
          ),
          
          h2: ({children}) => (
            <h2 className="text-2xl font-semibold mt-6 mb-4 pb-2 border-b">{children}</h2>
          ),
          
          h3: ({children}) => (
            <h3 className="text-xl font-semibold mt-4 mb-2">{children}</h3>
          ),
          
          // Tables with enhanced styling and hover effects
          table: ({children}) => (
            <div className="overflow-x-auto my-6">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700 border rounded-lg">
                {children}
              </table>
            </div>
          ),
          
          thead: ({children}) => (
            <thead className="bg-gray-50 dark:bg-gray-800">{children}</thead>
          ),
          
          th: ({children}) => (
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              {children}
            </th>
          ),
          
          td: ({children}) => (
            <td className="px-6 py-4 whitespace-nowrap text-sm">
              {children}
            </td>
          ),
          
          tr: ({children}) => (
            <tr className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              {children}
            </tr>
          ),
          
          // Code blocks with syntax highlighting and special handling
          code: ({className, children}: any) => {
            const match = /language-(\w+)/.exec(className || '')
            const language = match ? match[1] : ''
            
            // Check for special chart syntax (future enhancement)
            if (language?.startsWith('chart:')) {
              const chartType = language.replace('chart:', '')
              return (
                <Card className="p-4 my-4 bg-gray-50 dark:bg-gray-900">
                  <div className="text-center text-muted-foreground">
                    <div className="text-sm mb-2">Chart Preview ({chartType})</div>
                    <pre className="text-xs text-left overflow-x-auto">{children}</pre>
                  </div>
                </Card>
              )
            }
            
            const isInline = !className
            return isInline ? (
              <code className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-sm">
                {children}
              </code>
            ) : (
              <div className="my-4">
                <CodeBlock language={language || 'text'} className="text-sm">
                  {String(children).replace(/\n$/, '')}
                </CodeBlock>
              </div>
            )
          },
          
          // Links with MCP action support
          a: ({href, children}) => {
            if (href?.startsWith('mcp://')) {
              return (
                <Button 
                  variant="link" 
                  onClick={() => handleMCPAction(href)}
                  className="px-0 h-auto font-normal text-blue-500 hover:text-blue-600"
                >
                  {children}
                </Button>
              )
            }
            
            if (href?.startsWith('action:')) {
              return (
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => console.log('Action:', href)}
                  className="inline-flex items-center gap-1"
                >
                  {children}
                </Button>
              )
            }
            
            return (
              <a 
                href={href} 
                className="text-blue-500 hover:text-blue-600 hover:underline"
                target="_blank"
                rel="noopener noreferrer"
              >
                {children}
              </a>
            )
          },
          
          // Lists with better spacing and styling
          ul: ({children}) => (
            <ul className="list-disc list-inside space-y-2 my-4 ml-4">{children}</ul>
          ),
          
          ol: ({children}) => (
            <ol className="list-decimal list-inside space-y-2 my-4 ml-4">{children}</ol>
          ),
          
          li: ({children}) => (
            <li className="text-gray-700 dark:text-gray-300">{children}</li>
          ),
          
          // Blockquotes as callout cards
          blockquote: ({children}) => {
            // Try to detect callout type from content
            const content = String(children)
            let icon = <Info className="w-5 h-5" />
            let borderColor = 'border-blue-500'
            let bgColor = 'bg-blue-50 dark:bg-blue-950/50'
            
            if (content.toLowerCase().includes('warning') || content.toLowerCase().includes('⚠')) {
              icon = <AlertCircle className="w-5 h-5" />
              borderColor = 'border-yellow-500'
              bgColor = 'bg-yellow-50 dark:bg-yellow-950/50'
            } else if (content.toLowerCase().includes('error') || content.toLowerCase().includes('❌')) {
              icon = <XCircle className="w-5 h-5" />
              borderColor = 'border-red-500'
              bgColor = 'bg-red-50 dark:bg-red-950/50'
            } else if (content.toLowerCase().includes('success') || content.toLowerCase().includes('✅')) {
              icon = <CheckCircle className="w-5 h-5" />
              borderColor = 'border-green-500'
              bgColor = 'bg-green-50 dark:bg-green-950/50'
            }
            
            return (
              <Card className={`border-l-4 ${borderColor} ${bgColor} p-4 my-4`}>
                <div className="flex gap-3">
                  <div className="flex-shrink-0 text-muted-foreground">{icon}</div>
                  <div className="flex-1">{children}</div>
                </div>
              </Card>
            )
          },
          
          // Horizontal rules as section dividers
          hr: () => (
            <div className="my-8 border-t-2 border-gray-200 dark:border-gray-700" />
          ),
          
          // Paragraphs with proper spacing
          p: ({children}) => {
            const content = String(children)
            
            // Check for metric pattern
            if (content.includes('<metric')) {
              return <div dangerouslySetInnerHTML={{ __html: content }} />
            }
            
            // Check for progress pattern
            if (content.includes('<progress')) {
              return <div dangerouslySetInnerHTML={{ __html: content }} />
            }
            
            return <p className="my-4 text-gray-700 dark:text-gray-300">{children}</p>
          },
          
          // Images with proper sizing
          img: ({src, alt}) => (
            <img 
              src={src} 
              alt={alt} 
              className="rounded-lg shadow-md my-4 max-w-full h-auto"
            />
          ),
          
          // Strong text
          strong: ({children}) => (
            <strong className="font-semibold text-gray-900 dark:text-gray-100">
              {children}
            </strong>
          ),
          
          // Emphasis
          em: ({children}) => (
            <em className="italic text-gray-700 dark:text-gray-300">{children}</em>
          )
        }}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  )
}

/**
 * Enhance markdown with pattern detection
 * This allows standard markdown to be progressively enhanced
 */
function enhanceMarkdownPatterns(content: string): string {
  // Detect metric patterns: "**Revenue:** $45,000 ↑ 12%"
  content = content.replace(
    /\*\*([^:]+):\*\*\s+([^\s]+)\s*(↑|↓|→)?\s*(\d+%)?/g,
    (_, label, value, arrow, percent) => {
      // Return a special marker that we'll handle in the renderer
      return `<metric label="${label}" value="${value}" trend="${arrow || ''}" percent="${percent || ''}"></metric>`
    }
  )
  
  // Detect progress patterns: "Progress: 75/100" or "Progress: 75%"
  content = content.replace(
    /Progress:\s*(\d+)(?:\/(\d+)|%)/gi,
    (_, value, max) => {
      const percentage = max ? (parseInt(value) / parseInt(max) * 100) : parseInt(value)
      return `<progress value="${percentage}" max="100"></progress>`
    }
  )
  
  // Detect badge patterns: "[BADGE: text]" or "[[status]]"
  content = content.replace(
    /\[(?:BADGE:\s*)?([^\]]+)\]/g,
    (match, text) => {
      if (match.startsWith('[[')) return match // Skip if it's a link
      return `<badge>${text}</badge>`
    }
  )
  
  return content
}

// Export the default renderer
export const ReadmeRenderer = renderReadmeContent