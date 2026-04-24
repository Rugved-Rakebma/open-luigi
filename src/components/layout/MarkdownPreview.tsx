import { useState, useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ChevronDown, ChevronRight, FileText, Hash, List } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CodeBlock } from '../common/CodeBlock'

interface MarkdownPreviewProps {
  content: string
  fileName: string
  className?: string
  collapsible?: boolean
}

interface Section {
  id: string
  title: string
  level: number
  content: string
  startLine: number
  endLine: number
}

export function MarkdownPreview({ 
  content, 
  fileName,
  className,
  collapsible = true
}: MarkdownPreviewProps) {
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set())
  
  // Parse markdown to extract sections
  const sections = useMemo(() => {
    if (!collapsible) return null
    
    const lines = content.split('\n')
    const sectionList: Section[] = []
    let currentSection: Section | null = null
    let currentContent: string[] = []
    
    lines.forEach((line, index) => {
      const headerMatch = line.match(/^(#{1,6})\s+(.+)/)
      
      if (headerMatch) {
        // Save previous section
        if (currentSection) {
          currentSection.content = currentContent.join('\n')
          currentSection.endLine = index - 1
          sectionList.push(currentSection)
        }
        
        // Start new section
        const level = headerMatch[1].length
        const title = headerMatch[2]
        const id = `section-${index}-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
        
        currentSection = {
          id,
          title,
          level,
          content: '',
          startLine: index,
          endLine: index
        }
        currentContent = [line]
      } else if (currentSection) {
        currentContent.push(line)
      }
    })
    
    // Save last section
    if (currentSection) {
      (currentSection as any).content = currentContent.join('\n');
      (currentSection as any).endLine = lines.length - 1
      sectionList.push(currentSection)
    }
    
    return sectionList.length > 0 ? sectionList : null
  }, [content, collapsible])
  
  const toggleSection = (sectionId: string) => {
    setCollapsedSections(prev => {
      const next = new Set(prev)
      if (next.has(sectionId)) {
        next.delete(sectionId)
      } else {
        next.add(sectionId)
      }
      return next
    })
  }
  
  // Table of contents
  const toc = useMemo(() => {
    if (!sections || sections.length <= 3) return null
    
    return sections.filter(s => s.level <= 3).map(section => ({
      id: section.id,
      title: section.title,
      level: section.level
    }))
  }, [sections])
  
  const renderMarkdown = (content: string) => (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        code({className, children, ...props}: any) {
          const match = /language-(\w+)/.exec(className || '')
          const inline = !match
          return !inline && match ? (
            <CodeBlock language={match[1]}>
              {String(children).replace(/\n$/, '')}
            </CodeBlock>
          ) : (
            <code className={cn("bg-muted px-1 py-0.5 rounded", className)} {...props}>
              {children}
            </code>
          )
        },
        // Custom table rendering
        table({children}) {
          return (
            <div className="overflow-x-auto my-4">
              <table className="min-w-full divide-y divide-border">
                {children}
              </table>
            </div>
          )
        },
        // Custom list rendering
        ul({children}) {
          return <ul className="list-disc pl-6 space-y-1">{children}</ul>
        },
        ol({children}) {
          return <ol className="list-decimal pl-6 space-y-1">{children}</ol>
        }
      }}
    >
      {content}
    </ReactMarkdown>
  )
  
  // Non-collapsible view
  if (!collapsible || !sections) {
    return (
      <div className={cn("p-6", className)}>
        <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
          <FileText className="w-4 h-4" />
          <span>{fileName}</span>
        </div>
        {renderMarkdown(content)}
      </div>
    )
  }
  
  // Collapsible sections view
  return (
    <div className={cn("p-6", className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <FileText className="w-4 h-4" />
          <span>{fileName}</span>
        </div>
        <button
          onClick={() => {
            if (collapsedSections.size === sections.length) {
              setCollapsedSections(new Set())
            } else {
              setCollapsedSections(new Set(sections.map(s => s.id)))
            }
          }}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          {collapsedSections.size === sections.length ? 'Expand All' : 'Collapse All'}
        </button>
      </div>
      
      {/* Table of Contents */}
      {toc && (
        <div className="mb-6 p-4 bg-muted/30 rounded-lg">
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <List className="w-4 h-4" />
            Table of Contents
          </h3>
          <nav className="space-y-1">
            {toc.map(item => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={cn(
                  "block text-sm hover:text-primary transition-colors",
                  item.level === 1 && "font-semibold",
                  item.level === 2 && "pl-4",
                  item.level === 3 && "pl-8 text-xs"
                )}
                onClick={(e) => {
                  e.preventDefault()
                  // Ensure section is expanded
                  setCollapsedSections(prev => {
                    const next = new Set(prev)
                    next.delete(item.id)
                    return next
                  })
                  // Scroll to section
                  setTimeout(() => {
                    document.getElementById(item.id)?.scrollIntoView({ behavior: 'smooth' })
                  }, 100)
                }}
              >
                {item.title}
              </a>
            ))}
          </nav>
        </div>
      )}
      
      {/* Sections */}
      <div className="space-y-4">
        {sections.map(section => {
          const isCollapsed = collapsedSections.has(section.id)
          const HeaderTag = `h${Math.min(section.level, 6)}` as keyof JSX.IntrinsicElements
          
          return (
            <div key={section.id} id={section.id} className="scroll-mt-20">
              <button
                onClick={() => toggleSection(section.id)}
                className={cn(
                  "w-full flex items-center gap-2 text-left hover:bg-muted/50 -mx-2 px-2 py-1 rounded transition-colors",
                  section.level === 1 && "text-lg font-bold",
                  section.level === 2 && "text-base font-semibold", 
                  section.level === 3 && "text-sm font-medium",
                  section.level >= 4 && "text-sm"
                )}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 flex-shrink-0" />
                )}
                <Hash className="w-3 h-3 text-muted-foreground" />
                <HeaderTag className="flex-1">{section.title}</HeaderTag>
              </button>
              
              {!isCollapsed && (
                <div className={cn(
                  "mt-2",
                  section.level === 1 && "pl-6",
                  section.level === 2 && "pl-8",
                  section.level >= 3 && "pl-10"
                )}>
                  {renderMarkdown(section.content)}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}