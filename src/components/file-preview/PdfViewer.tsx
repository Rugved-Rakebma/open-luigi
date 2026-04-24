import { useState, useEffect, useRef } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, ExternalLink, Maximize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { readFile } from '@tauri-apps/plugin-fs'
import { open } from '@tauri-apps/plugin-shell'
import { cn } from '@/lib/utils'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

// Import the worker directly to ensure version match
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

// Configure PDF.js worker to use the imported worker
pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker

interface PdfViewerProps {
  filePath: string
  className?: string
}

export function PdfViewer({ filePath, className }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number>(0)
  const [pageNumber, setPageNumber] = useState(1)
  const [error, setError] = useState<string | null>(null)
  const [pdfData, setPdfData] = useState<ArrayBuffer | null>(null)
  const [loading, setLoading] = useState(true)
  const [containerWidth, setContainerWidth] = useState<number>(0)
  const containerRef = useRef<HTMLDivElement>(null)
  
  const fileName = filePath.split('/').pop() || 'document.pdf'
  
  // Measure container width
  useEffect(() => {
    const measureWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth)
      }
    }
    
    // Initial measurement after a short delay to allow panel animation
    const timeoutId = setTimeout(measureWidth, 300)
    
    // Also measure immediately in case it's already rendered
    measureWidth()
    
    // Re-measure on resize
    window.addEventListener('resize', measureWidth)
    
    return () => {
      clearTimeout(timeoutId)
      window.removeEventListener('resize', measureWidth)
    }
  }, [])
  
  // Load PDF file as binary data
  useEffect(() => {
    const loadPdf = async () => {
      try {
        setLoading(true)
        setError(null)
        console.log('[PdfViewer] Loading PDF from:', filePath)
        
        const data = await readFile(filePath)
        // readFile returns Uint8Array, use it directly or convert to ArrayBuffer
        const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
        setPdfData(buffer)
        console.log('[PdfViewer] PDF data loaded, size:', buffer.byteLength)
      } catch (err) {
        console.error('[PdfViewer] Failed to read PDF file:', err)
        setError('Failed to read PDF file. Please check file permissions.')
      } finally {
        setLoading(false)
      }
    }
    
    loadPdf()
  }, [filePath])
  
  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    console.log('[PdfViewer] PDF loaded successfully with', numPages, 'pages')
    setNumPages(numPages)
    setError(null)
    
    // Re-measure container width when document loads
    if (containerRef.current) {
      setContainerWidth(containerRef.current.clientWidth)
    }
  }
  
  function onDocumentLoadError(err: any) {
    console.error('[PdfViewer] Failed to load PDF document:', err)
    setError('Failed to parse PDF file. The file may be corrupted or unsupported.')
  }
  
  const handleOpenExternal = async () => {
    try {
      await open(`file://${filePath}`)
    } catch (err) {
      console.error('[PdfViewer] Failed to open PDF externally:', err)
    }
  }
  
  const goToPrevPage = () => {
    setPageNumber(prev => Math.max(1, prev - 1))
  }
  
  const goToNextPage = () => {
    setPageNumber(prev => Math.min(numPages, prev + 1))
  }
  
  if (loading) {
    return (
      <div className={cn("flex items-center justify-center h-full", className)}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading PDF...</p>
        </div>
      </div>
    )
  }
  
  if (error) {
    return (
      <div className={cn("flex flex-col items-center justify-center h-full gap-4", className)}>
        <div className="text-center">
          <p className="text-muted-foreground mb-2">{error}</p>
          <p className="text-sm text-muted-foreground mb-4">
            {fileName}
          </p>
          <Button 
            onClick={handleOpenExternal}
            variant="outline"
            className="gap-2"
          >
            <ExternalLink className="w-4 h-4" />
            Open in System PDF Viewer
          </Button>
        </div>
      </div>
    )
  }
  
  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Controls */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={goToPrevPage}
            disabled={pageNumber <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm min-w-[100px] text-center">
            Page {pageNumber} of {numPages || '?'}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={goToNextPage}
            disabled={pageNumber >= numPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="flex items-center gap-2">
          <p className="text-xs text-muted-foreground mr-4">
            Pinch to zoom • Drag to pan
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleOpenExternal}
            title="Open in system viewer"
          >
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {/* PDF Display with Zoom/Pan */}
      <div ref={containerRef} className="flex-1 overflow-hidden bg-muted/30 relative">
        {pdfData && (
          <TransformWrapper
            initialScale={1}
            minScale={0.3}
            maxScale={3}
            centerOnInit={true}
            limitToBounds={false}
            wheel={{
              step: 0.1,
              smoothStep: 0.02,
            }}
            pinch={{
              step: 5,
            }}
            doubleClick={{
              mode: 'toggle',
              step: 0.5,
            }}
            panning={{
              activationKeys: [],  // Allow panning without key
              velocityDisabled: false,
            }}
          >
            {({ zoomIn, zoomOut, resetTransform }) => (
              <>
                {/* Floating Zoom Controls */}
                <div className="absolute top-4 right-4 z-10 flex gap-2 bg-background/90 backdrop-blur-sm rounded-lg p-2 shadow-lg">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => zoomOut()}
                    title="Zoom out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => resetTransform()}
                    title="Reset zoom"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => zoomIn()}
                    title="Zoom in"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </div>
                
                <TransformComponent
                  wrapperClass="w-full h-full"
                  contentClass="flex justify-center pt-4"
                >
                  <Document
                    file={pdfData}
                    onLoadSuccess={onDocumentLoadSuccess}
                    onLoadError={onDocumentLoadError}
                    loading={
                      <div className="text-center py-8">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                        <p className="text-sm text-muted-foreground">Rendering PDF...</p>
                      </div>
                    }
                    error={
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground">Error loading PDF</p>
                      </div>
                    }
                  >
                    <Page 
                      pageNumber={pageNumber}
                      width={containerWidth || undefined}  // Use exact container width
                      renderTextLayer={false}  // Disable text layer to prevent interference with panning
                      renderAnnotationLayer={false}  // Disable annotation layer for better performance
                      className="shadow-lg"
                      loading={
                        <div className="text-center py-4">
                          <p className="text-sm text-muted-foreground">Loading page...</p>
                        </div>
                      }
                    />
                  </Document>
                </TransformComponent>
              </>
            )}
          </TransformWrapper>
        )}
      </div>
    </div>
  )
}