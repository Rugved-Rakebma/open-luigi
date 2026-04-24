import { useEffect, useState } from 'react';
import { codeToHtml } from 'shiki';
import { cn } from '@/lib/utils';

interface CodeBlockProps {
  children: string;
  language?: string;
  className?: string;
  showLineNumbers?: boolean;
}

export function CodeBlock({
  children,
  language = 'plaintext',
  className,
  showLineNumbers = false
}: CodeBlockProps) {
  const [html, setHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function highlight() {
      try {
        const result = await codeToHtml(children, {
          lang: language,
          theme: 'github-dark',
          transformers: showLineNumbers ? [{
            line(node, line) {
              node.properties['data-line'] = line;
              return node;
            }
          }] : []
        });

        if (mounted) {
          setHtml(result);
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Failed to highlight code:', error);
        if (mounted) {
          // Fallback to plain text
          setHtml(`<pre><code>${children}</code></pre>`);
          setIsLoading(false);
        }
      }
    }

    highlight();

    return () => {
      mounted = false;
    };
  }, [children, language, showLineNumbers]);

  if (isLoading) {
    return (
      <pre className={cn("p-4 rounded-lg bg-muted/50", className)}>
        <code>{children}</code>
      </pre>
    );
  }

  return (
    <div
      className={cn("shiki-code-block overflow-x-auto", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}