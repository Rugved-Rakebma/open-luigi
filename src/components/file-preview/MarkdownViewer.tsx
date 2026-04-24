// import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'

interface MarkdownViewerProps {
  content: string
  className?: string
}

export function MarkdownViewer({ content, className }: MarkdownViewerProps) {
  return (
    <div className={cn("h-full overflow-auto", className)}>
      <div className="px-8 py-6 max-w-4xl mx-auto prose prose-sm dark:prose-invert max-w-none">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            // Custom heading styles
            h1: ({ children, ...props }) => (
              <h1 className="text-3xl font-bold mb-4 mt-6 first:mt-0" {...props}>
                {children}
              </h1>
            ),
            h2: ({ children, ...props }) => (
              <h2 className="text-2xl font-semibold mb-3 mt-5" {...props}>
                {children}
              </h2>
            ),
            h3: ({ children, ...props }) => (
              <h3 className="text-xl font-semibold mb-2 mt-4" {...props}>
                {children}
              </h3>
            ),
            h4: ({ children, ...props }) => (
              <h4 className="text-lg font-medium mb-2 mt-3" {...props}>
                {children}
              </h4>
            ),
            // Paragraph spacing
            p: ({ children, ...props }) => (
              <p className="mb-4 leading-relaxed" {...props}>
                {children}
              </p>
            ),
            // Lists
            ul: ({ children, ...props }) => (
              <ul className="list-disc pl-6 mb-4 space-y-1" {...props}>
                {children}
              </ul>
            ),
            ol: ({ children, ...props }) => (
              <ol className="list-decimal pl-6 mb-4 space-y-1" {...props}>
                {children}
              </ol>
            ),
            li: ({ children, ...props }) => (
              <li className="leading-relaxed" {...props}>
                {children}
              </li>
            ),
            // Code blocks
            pre: ({ children, ...props }) => (
              <pre className="bg-muted/50 rounded-lg p-4 overflow-x-auto mb-4" {...props}>
                {children}
              </pre>
            ),
            code: ({ inline, children, ...props }: any) => {
              return inline ? (
                <code 
                  className="bg-muted px-1.5 py-0.5 rounded text-sm font-mono" 
                  {...props}
                >
                  {children}
                </code>
              ) : (
                <code className="text-sm font-mono" {...props}>
                  {children}
                </code>
              )
            },
            // Blockquotes
            blockquote: ({ children, ...props }) => (
              <blockquote 
                className="border-l-4 border-primary/30 pl-4 py-1 my-4 italic text-muted-foreground"
                {...props}
              >
                {children}
              </blockquote>
            ),
            // Tables
            table: ({ children, ...props }) => (
              <div className="overflow-x-auto mb-4">
                <table className="min-w-full border border-border" {...props}>
                  {children}
                </table>
              </div>
            ),
            thead: ({ children, ...props }) => (
              <thead className="bg-muted/30" {...props}>
                {children}
              </thead>
            ),
            th: ({ children, ...props }) => (
              <th className="border border-border px-4 py-2 text-left font-semibold" {...props}>
                {children}
              </th>
            ),
            td: ({ children, ...props }) => (
              <td className="border border-border px-4 py-2" {...props}>
                {children}
              </td>
            ),
            // Links
            a: ({ children, href, ...props }) => (
              <a 
                href={href}
                className="text-primary hover:underline"
                target="_blank"
                rel="noopener noreferrer"
                {...props}
              >
                {children}
              </a>
            ),
            // Horizontal rule
            hr: ({ ...props }) => (
              <hr className="my-8 border-border" {...props} />
            ),
            // Images
            img: ({ src, alt, ...props }) => (
              <img
                src={src}
                alt={alt}
                className="max-w-full h-auto rounded-lg my-4"
                loading="lazy"
                {...props}
              />
            ),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  )
}