import { useMemo } from 'react'
import { FileJson, FileSpreadsheet } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DataPreviewProps {
  content: string
  mimeType?: string
  fileName: string
  className?: string
  maxRows?: number
}

export function DataPreview({ 
  content, 
  mimeType, 
  fileName,
  className,
  maxRows = 50 
}: DataPreviewProps) {
  const fileExt = fileName.split('.').pop()?.toLowerCase()
  
  const parsedData = useMemo(() => {
    try {
      // JSON files
      if (mimeType === 'application/json' || fileExt === 'json') {
        const json = JSON.parse(content)
        return { type: 'json', data: json }
      }
      
      // CSV files
      if (mimeType === 'text/csv' || fileExt === 'csv') {
        const lines = content.trim().split('\n')
        if (lines.length === 0) return null
        
        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''))
        const rows = lines.slice(1, maxRows + 1).map(line => {
          const values = []
          let current = ''
          let inQuotes = false
          
          for (let i = 0; i < line.length; i++) {
            const char = line[i]
            if (char === '"' && (i === 0 || line[i-1] !== '\\')) {
              inQuotes = !inQuotes
            } else if (char === ',' && !inQuotes) {
              values.push(current.trim().replace(/^"|"$/g, ''))
              current = ''
            } else {
              current += char
            }
          }
          values.push(current.trim().replace(/^"|"$/g, ''))
          
          return values
        })
        
        return { type: 'csv', headers, rows, totalRows: lines.length - 1 }
      }
      
      // TSV files
      if (mimeType === 'text/tab-separated-values' || fileExt === 'tsv') {
        const lines = content.trim().split('\n')
        if (lines.length === 0) return null
        
        const headers = lines[0].split('\t').map(h => h.trim())
        const rows = lines.slice(1, maxRows + 1).map(line => 
          line.split('\t').map(v => v.trim())
        )
        
        return { type: 'tsv', headers, rows, totalRows: lines.length - 1 }
      }
      
      return null
    } catch (error) {
      console.error('Error parsing data file:', error)
      return null
    }
  }, [content, mimeType, fileExt, maxRows])
  
  if (!parsedData) {
    // Fallback to plain text display
    return (
      <div className={cn("p-4 font-mono text-sm", className)}>
        <pre className="overflow-x-auto">{content}</pre>
      </div>
    )
  }
  
  // JSON display
  if (parsedData.type === 'json') {
    return (
      <div className={cn("p-4", className)}>
        <div className="flex items-center gap-2 mb-3 text-sm text-muted-foreground">
          <FileJson className="w-4 h-4" />
          <span>JSON Data</span>
        </div>
        <div className="bg-muted/30 rounded-lg p-4 overflow-x-auto">
          <pre className="font-mono text-sm">
            {JSON.stringify(parsedData.data, null, 2)}
          </pre>
        </div>
      </div>
    )
  }
  
  // CSV/TSV table display
  if (parsedData.type === 'csv' || parsedData.type === 'tsv') {
    const { headers, rows, totalRows } = parsedData as any
    const showingLimited = totalRows > maxRows
    
    return (
      <div className={cn("p-4", className)}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <FileSpreadsheet className="w-4 h-4" />
            <span>{parsedData.type.toUpperCase()} Data</span>
            <span className="text-xs">({totalRows} rows)</span>
          </div>
          {showingLimited && (
            <span className="text-xs text-muted-foreground">
              Showing first {maxRows} of {totalRows} rows
            </span>
          )}
        </div>
        
        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b">
              <tr>
                {headers.map((header: string, i: number) => (
                  <th key={i} className="px-3 py-2 text-left font-medium">
                    {header || `Column ${i + 1}`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row: string[], rowIndex: number) => (
                <tr key={rowIndex} className="border-b hover:bg-muted/20">
                  {row.map((cell: string, cellIndex: number) => (
                    <td key={cellIndex} className="px-3 py-2">
                      {cell || '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {showingLimited && (
          <div className="mt-2 text-xs text-center text-muted-foreground">
            {totalRows - maxRows} more rows not shown
          </div>
        )}
      </div>
    )
  }
  
  return null
}