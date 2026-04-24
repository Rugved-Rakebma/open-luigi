# File Preview Components

## Overview
Comprehensive file preview system providing optimized viewing experiences for multiple file formats with interactive features and secure file access through Tauri's filesystem API.

## Component Architecture

### FilePreviewPanel (`FilePreviewPanel.tsx`)

**Purpose**: Main container component managing the file preview panel with animated slide-in behavior.

**Key Features**:
- **Animated Panel**: Framer Motion-based slide-in from right with backdrop
- **Format Detection**: Automatic file type detection and component routing
- **Context Integration**: Uses FilePreviewContext for state management
- **Responsive Layout**: Full-height panel with proper z-indexing

**Component Routing**:
- Images (png, jpg, jpeg, gif, webp, svg) → ImageViewerBase64
- Markdown files → MarkdownViewer
- JSON files → DataViewer (JSON mode)
- CSV/TSV files → DataViewer (table mode)
- PDF files → PdfViewer
- Text files → TextFileViewer
- Unsupported → Error message with file type info

### ImageViewerBase64 (`ImageViewerBase64.tsx`)

**Purpose**: Advanced image viewer with gesture-based navigation and metadata display using base64 loading.

**Key Features**:
- **Secure Loading**: Base64 image loading through Tauri filesystem API
- **Gesture Controls**: Pinch-to-zoom, drag-to-pan, double-click to reset
- **Rotation Support**: 90° increment rotation control
- **Transparency Support**: Checkered background pattern for transparent images
- **Image Information**: Dimensions, file size, format display
- **Performance**: Optimized rendering with transform-based operations

**Technical Implementation**:
- Uses react-zoom-pan-pinch library with TransformWrapper/TransformComponent
- Uses read_file_as_base64 Tauri command for secure file access
- Smooth gesture interactions with hardware acceleration

### DataViewer (`DataViewer.tsx`)

**Purpose**: Interactive viewer for structured data formats (JSON, CSV, TSV).

**Modes**:
- **JSON Mode**: Tree view with expand/collapse functionality
- **Table Mode**: Spreadsheet-like view for CSV/TSV data

**JSON Features**:
- **Hierarchical Display**: Nested object/array visualization
- **Syntax Highlighting**: Color-coded keys, values, and data types
- **Interactive Navigation**: Expand/collapse nodes with chevron icons
- **Copy Support**: Copy individual values or entire objects
- **Large Data Handling**: Virtualized rendering for performance

**CSV/TSV Features**:
- **Table Rendering**: Clean grid layout with headers
- **Column Statistics**: Data type detection and basic statistics
- **Sorting**: Click headers to sort columns
- **Search/Filter**: Find values within the dataset
- **Export Options**: Copy formatted data to clipboard

### MarkdownViewer (`MarkdownViewer.tsx`)

**Purpose**: Rich markdown rendering with GitHub Flavored Markdown support.

**Key Features**:
- **GFM Support**: Tables, task lists, strikethrough, autolinks
- **Syntax Highlighting**: Code blocks with language detection
- **Safe Rendering**: XSS protection with sanitized HTML
- **Theme Integration**: Adapts to light/dark theme settings
- **Interactive Elements**: Clickable links, collapsible sections

**Technical Details**:
- ReactMarkdown with remark-gfm plugin
- Prism.js for syntax highlighting
- Custom CSS for theme-aware styling

### PdfViewer (`PdfViewer.tsx`)

**Purpose**: PDF document viewer with gesture-based navigation.

**Key Features**:
- **Page Navigation**: Previous/next buttons with page counter
- **Gesture Controls**: Pinch-to-zoom, drag-to-pan via react-zoom-pan-pinch
- **Responsive Rendering**: Container width measurement for adaptive display
- **Text Selection**: Selectable text in PDFs
- **Loading States**: Progressive loading with placeholders

**Implementation**:
- react-pdf library for rendering
- react-zoom-pan-pinch for gesture interactions
- Canvas-based rendering with TransformWrapper integration
- Lazy loading for large documents

### TextFileViewer (`TextFileViewer.tsx`)

**Purpose**: Simple text file viewer with syntax detection.

**Key Features**:
- **Syntax Detection**: Automatic language detection from file extension
- **Line Numbers**: Optional line number display
- **Word Wrap**: Toggle between wrapped and unwrapped text
- **Search**: Find text within the file
- **Encoding Support**: UTF-8, ASCII, and common encodings

**Performance**:
- Virtual scrolling for large files
- Incremental rendering for better responsiveness

## Integration Points

### FilePreviewContext
All components integrate with FilePreviewContext for:
- Opening/closing preview panel
- Managing current file state
- Loading states and error handling
- File metadata access

### Tauri Commands
- **read_file_as_base64**: Secure file reading for images and binary files
- **read_text_file**: Text file reading with encoding detection
- **get_file_metadata**: File size, modified date, MIME type

### Theme System
All components respect the application theme:
- Dynamic color schemes for light/dark modes
- Consistent styling with main application
- Accessible contrast ratios

## File Type Support

### Supported Formats
- **Images**: PNG, JPG, JPEG, GIF, WebP, SVG, BMP, ICO
- **Documents**: Markdown, PDF, plain text
- **Data**: JSON, CSV, TSV
- **Code**: JavaScript, TypeScript, Python, Rust, etc.

### Format Detection
- Extension-based detection with MIME type fallback
- Content sniffing for ambiguous extensions
- User override options for misdetected types

## Performance Considerations

### Optimization Strategies
- **Lazy Loading**: Components load only when needed
- **Virtual Scrolling**: Large file handling without memory issues
- **Image Optimization**: Responsive loading based on viewport
- **Caching**: Recently viewed files cached in memory

### Memory Management
- File content released when panel closes
- Large file streaming for progressive loading
- Garbage collection hints for image data

## Security Considerations

### File Access
- All file access through Tauri's secure filesystem API
- No direct filesystem access from frontend
- Path validation and sanitization
- Permission checks before file operations

### Content Security
- XSS protection in markdown rendering
- Safe HTML sanitization
- No execution of embedded scripts
- Isolated rendering contexts

