import React, { useMemo, useState } from 'react'
import { ChevronRight, ChevronDown, Copy, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DataViewerProps {
  content: string
  format: 'json' | 'csv' | 'tsv'
  className?: string
}

export function DataViewer({ content, format, className }: DataViewerProps) {
  const [copied, setCopied] = useState(false)
  
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }
  
  if (format === 'json') {
    return <JSONViewer content={content} className={className} onCopy={handleCopy} copied={copied} />
  }
  
  if (format === 'csv' || format === 'tsv') {
    return <TableViewer content={content} format={format} className={className} onCopy={handleCopy} copied={copied} />
  }
  
  return null
}

// JSON Tree Viewer Component
function JSONViewer({ 
  content, 
  className,
  onCopy,
  copied
}: { 
  content: string
  className?: string
  onCopy: () => void
  copied: boolean
}) {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set(['root']))
  
  const data = useMemo(() => {
    try {
      return JSON.parse(content)
    } catch (e) {
      return null
    }
  }, [content])
  
  const togglePath = (path: string) => {
    setExpandedPaths(prev => {
      const next = new Set(prev)
      if (next.has(path)) {
        next.delete(path)
      } else {
        next.add(path)
      }
      return next
    })
  }
  
  const renderValue = (value: any, path: string = 'root', depth: number = 0): React.ReactNode => {
    if (value === null) return <span className="text-muted-foreground">null</span>
    if (value === undefined) return <span className="text-muted-foreground">undefined</span>
    
    const type = typeof value
    
    if (type === 'boolean') {
      return <span className="text-blue-500">{String(value)}</span>
    }
    
    if (type === 'number') {
      return <span className="text-green-500">{value}</span>
    }
    
    if (type === 'string') {
      return <span className="text-orange-500">"{value}"</span>
    }
    
    if (Array.isArray(value)) {
      const isExpanded = expandedPaths.has(path)
      const isEmpty = value.length === 0
      
      if (isEmpty) {
        return <span className="text-muted-foreground">[]</span>
      }
      
      return (
        <div className="inline-block">
          <button
            onClick={() => togglePath(path)}
            className="inline-flex items-center hover:bg-accent/50 rounded px-1"
          >
            {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span className="text-muted-foreground">Array[{value.length}]</span>
          </button>
          {isExpanded && (
            <div className="ml-4 mt-1">
              {value.map((item, index) => (
                <div key={index} className="flex items-start">
                  <span className="text-muted-foreground mr-2">{index}:</span>
                  {renderValue(item, `${path}.${index}`, depth + 1)}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    }
    
    if (type === 'object') {
      const isExpanded = expandedPaths.has(path)
      const entries = Object.entries(value)
      const isEmpty = entries.length === 0
      
      if (isEmpty) {
        return <span className="text-muted-foreground">{'{}'}</span>
      }
      
      return (
        <div className="inline-block">
          <button
            onClick={() => togglePath(path)}
            className="inline-flex items-center hover:bg-accent/50 rounded px-1"
          >
            {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <span className="text-muted-foreground">Object{entries.length > 0 && `{${entries.length}}`}</span>
          </button>
          {isExpanded && (
            <div className="ml-4 mt-1">
              {entries.map(([key, val]) => (
                <div key={key} className="flex items-start">
                  <span className="text-purple-500 mr-2">"{key}":</span>
                  {renderValue(val, `${path}.${key}`, depth + 1)}
                </div>
              ))}
            </div>
          )}
        </div>
      )
    }
    
    return <span className="text-muted-foreground">{String(value)}</span>
  }
  
  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
        <span className="text-sm text-muted-foreground">JSON</span>
        <button
          onClick={onCopy}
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
      
      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {data ? (
          <div className="font-mono text-sm">
            {renderValue(data)}
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <p>Invalid JSON format</p>
          </div>
        )}
      </div>
    </div>
  )
}

// CSV/TSV Table Viewer Component
function TableViewer({ 
  content, 
  format,
  className,
  onCopy,
  copied
}: { 
  content: string
  format: 'csv' | 'tsv'
  className?: string
  onCopy: () => void
  copied: boolean
}) {
  const { headers, rows } = useMemo(() => {
    const delimiter = format === 'tsv' ? '\t' : ','
    const lines = content.trim().split('\n')
    
    if (lines.length === 0) {
      return { headers: [], rows: [] }
    }
    
    // Simple CSV/TSV parsing (doesn't handle quoted fields with delimiters)
    const headers = lines[0].split(delimiter).map(h => h.trim())
    const rows = lines.slice(1).map(line => 
      line.split(delimiter).map(cell => cell.trim())
    )
    
    return { headers, rows }
  }, [content, format])
  
  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
        <span className="text-sm text-muted-foreground">
          {format.toUpperCase()} • {rows.length} rows × {headers.length} columns
        </span>
        <button
          onClick={onCopy}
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
      
      {/* Table */}
      <div className="flex-1 overflow-auto">
        <table className="w-full">
          <thead className="bg-muted/50 sticky top-0 z-10">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-semibold text-muted-foreground border-b border-r border-border">
                #
              </th>
              {headers.map((header, index) => (
                <th 
                  key={index}
                  className="px-4 py-2 text-left text-xs font-semibold border-b border-r border-border"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} className="hover:bg-muted/20">
                <td className="px-4 py-2 text-xs text-muted-foreground border-b border-r border-border">
                  {rowIndex + 1}
                </td>
                {row.map((cell, cellIndex) => (
                  <td 
                    key={cellIndex}
                    className="px-4 py-2 text-sm border-b border-r border-border"
                  >
                    {cell || <span className="text-muted-foreground">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}