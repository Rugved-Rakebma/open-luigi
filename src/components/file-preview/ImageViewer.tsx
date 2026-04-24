import { useState, useEffect } from 'react'
import { ZoomIn, ZoomOut, RotateCw, Maximize2, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatFileSize } from '@/lib/file-utils'
import { convertFileSrc } from '@tauri-apps/api/core'

interface ImageViewerProps {
  file: {
    path: string
    name: string
    size_bytes?: number
    mime_type?: string
  }
  className?: string
}

export function ImageViewer({ file, className }: ImageViewerProps) {
  const [zoom, setZoom] = useState(100)
  const [rotation, setRotation] = useState(0)
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null)
  const [showInfo, setShowInfo] = useState(false)
  const [imageError, setImageError] = useState(false)
  
  // Convert file path for Tauri - handle both absolute and relative paths
  let imageSrc = file.path
  
  // Only convert local file paths
  if (!file.path.startsWith('http') && !file.path.startsWith('asset:') && !file.path.startsWith('https:')) {
    try {
      imageSrc = convertFileSrc(file.path)
      console.log('[ImageViewer] convertFileSrc result:', imageSrc)
    } catch (err) {
      console.error('[ImageViewer] convertFileSrc error:', err)
      imageSrc = file.path
    }
  }
    
  console.log('[ImageViewer] Original path:', file.path)
  console.log('[ImageViewer] Final image src:', imageSrc)
  
  // Load image dimensions
  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      setImageDimensions({ width: img.width, height: img.height })
      setImageError(false)
    }
    img.onerror = () => {
      setImageError(true)
    }
    img.src = imageSrc
  }, [imageSrc])
  
  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 25, 400))
  }
  
  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 25, 25))
  }
  
  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360)
  }
  
  const handleFitToScreen = () => {
    setZoom(100)
    setRotation(0)
  }
  
  return (
    <div className={cn("h-full flex flex-col", className)}>
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2">
          <button
            onClick={handleZoomOut}
            className="p-2 hover:bg-accent rounded-md transition-colors"
            title="Zoom out"
            disabled={zoom <= 25}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="min-w-[60px] text-center text-sm font-mono">
            {zoom}%
          </span>
          <button
            onClick={handleZoomIn}
            className="p-2 hover:bg-accent rounded-md transition-colors"
            title="Zoom in"
            disabled={zoom >= 400}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <div className="w-px h-6 bg-border mx-1" />
          <button
            onClick={handleRotate}
            className="p-2 hover:bg-accent rounded-md transition-colors"
            title="Rotate 90°"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleFitToScreen}
            className="p-2 hover:bg-accent rounded-md transition-colors"
            title="Fit to screen"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
        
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
      
      {/* Image container */}
      <div className="flex-1 relative overflow-auto bg-checkered">
        <div className="min-h-full flex items-center justify-center p-8">
          {imageError ? (
            <div className="text-center text-muted-foreground">
              <p className="text-lg mb-2">Unable to load image</p>
              <p className="text-sm">{file.path}</p>
            </div>
          ) : (
            <img
              src={imageSrc}
              alt={file.name}
              className="max-w-none shadow-lg"
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                transformOrigin: 'center',
                transition: 'transform 0.2s ease-in-out',
              }}
              onError={() => setImageError(true)}
            />
          )}
        </div>
        
        {/* Info panel */}
        {showInfo && imageDimensions && (
          <div className="absolute top-4 right-4 bg-background/95 backdrop-blur-sm rounded-lg p-4 shadow-lg border border-border min-w-[250px]">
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
              <div>
                <dt className="text-muted-foreground">Pixel count</dt>
                <dd>{((imageDimensions.width * imageDimensions.height) / 1000000).toFixed(1)} MP</dd>
              </div>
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