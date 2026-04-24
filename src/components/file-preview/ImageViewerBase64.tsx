import { useState, useEffect } from 'react'
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch'
import { ZoomIn, ZoomOut, RotateCw, Maximize2, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatFileSize } from '@/lib/file-utils'
import { readFile } from '@tauri-apps/plugin-fs'
import { Button } from '@/components/ui/button'

interface ImageViewerProps {
  file: {
    path: string
    name: string
    size_bytes?: number
    mime_type?: string
  }
  className?: string
}

export function ImageViewerBase64({ file, className }: ImageViewerProps) {
  const [rotation, setRotation] = useState(0)
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null)
  const [showInfo, setShowInfo] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [imageData, setImageData] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  
  // Load image as base64
  useEffect(() => {
    const loadImage = async () => {
      try {
        setLoading(true)
        console.log('[ImageViewerBase64] Loading image from:', file.path)
        
        // Read the file as binary
        const data = await readFile(file.path)
        
        // Convert to base64
        const base64 = btoa(String.fromCharCode(...data))
        
        // Determine MIME type
        const ext = file.path.split('.').pop()?.toLowerCase()
        let mimeType = file.mime_type || 'image/jpeg'
        if (!file.mime_type) {
          switch (ext) {
            case 'png': mimeType = 'image/png'; break
            case 'jpg':
            case 'jpeg': mimeType = 'image/jpeg'; break
            case 'gif': mimeType = 'image/gif'; break
            case 'webp': mimeType = 'image/webp'; break
            case 'svg': mimeType = 'image/svg+xml'; break
            default: mimeType = 'image/jpeg'
          }
        }
        
        // Create data URL
        const dataUrl = `data:${mimeType};base64,${base64}`
        setImageData(dataUrl)
        
        // Load dimensions
        const img = new Image()
        img.onload = () => {
          setImageDimensions({ width: img.width, height: img.height })
          setImageError(false)
        }
        img.onerror = () => {
          setImageError(true)
        }
        img.src = dataUrl
        
        console.log('[ImageViewerBase64] Image loaded successfully')
      } catch (err) {
        console.error('[ImageViewerBase64] Failed to load image:', err)
        setImageError(true)
      } finally {
        setLoading(false)
      }
    }
    
    loadImage()
  }, [file.path, file.mime_type])
  
  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360)
  }
  
  if (loading) {
    return (
      <div className={cn("flex items-center justify-center h-full", className)}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading image...</p>
        </div>
      </div>
    )
  }
  
  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2">
          <p className="text-xs text-muted-foreground">
            Pinch to zoom • Drag to pan • Double-click to reset
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleRotate}
            className="p-2 hover:bg-accent rounded-md transition-colors"
            title="Rotate"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setShowInfo(!showInfo)}
            className={cn(
              "p-2 hover:bg-accent rounded-md transition-colors",
              showInfo && "bg-accent"
            )}
            title="Image information"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {/* Image container with zoom/pan */}
      <div className="flex-1 relative overflow-hidden bg-checkered">
        {imageError || !imageData ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center text-muted-foreground">
              <p className="text-lg mb-2">Unable to load image</p>
              <p className="text-sm">{file.path}</p>
            </div>
          </div>
        ) : (
          <TransformWrapper
            initialScale={1}
            minScale={0.1}
            maxScale={8}
            centerOnInit={true}
            limitToBounds={false}
            wheel={{
              step: 0.05,
              smoothStep: 0.02,
            }}
            pinch={{
              step: 5,
            }}
            doubleClick={{
              mode: 'reset',  // Double-click resets to initial state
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
                    title="Zoom out (Ctrl/Cmd + Scroll)"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => resetTransform()}
                    title="Reset zoom (Double-click)"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => zoomIn()}
                    title="Zoom in (Ctrl/Cmd + Scroll)"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </div>
                
                <TransformComponent
                  wrapperClass="w-full h-full"
                  contentClass="flex items-center justify-center min-h-full"
                >
                  <img
                    src={imageData}
                    alt={file.name}
                    className="max-w-none shadow-lg"
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      transition: 'transform 0.2s ease-in-out',
                    }}
                    onError={() => setImageError(true)}
                    draggable={false}
                  />
                </TransformComponent>
              </>
            )}
          </TransformWrapper>
        )}
        
        {/* Info panel */}
        {showInfo && imageDimensions && !imageError && (
          <div className="absolute top-4 left-4 bg-background/95 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-border min-w-[250px] z-10">
            <h3 className="font-semibold mb-3">Image Information</h3>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-muted-foreground">Filename</dt>
                <dd className="font-mono truncate" title={file.name}>{file.name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Dimensions</dt>
                <dd>{imageDimensions.width} × {imageDimensions.height} px</dd>
              </div>
              {file.size_bytes && (
                <div>
                  <dt className="text-muted-foreground">File size</dt>
                  <dd>{formatFileSize(file.size_bytes)}</dd>
                </div>
              )}
              {file.mime_type && (
                <div>
                  <dt className="text-muted-foreground">Type</dt>
                  <dd>{file.mime_type}</dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>
      
      <style>{`
        .bg-checkered {
          background-image: 
            linear-gradient(45deg, oklch(0.15 0.01 240) 25%, transparent 25%),
            linear-gradient(-45deg, oklch(0.15 0.01 240) 25%, transparent 25%),
            linear-gradient(45deg, transparent 75%, oklch(0.15 0.01 240) 75%),
            linear-gradient(-45deg, transparent 75%, oklch(0.15 0.01 240) 75%);
          background-size: 20px 20px;
          background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
        }
      `}</style>
    </div>
  )
}