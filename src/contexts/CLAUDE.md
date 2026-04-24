# React Contexts

## Purpose
Global state management using React Context API for application-wide concerns.

## Context Modules

### ThemeContext (`ThemeContext.tsx`)

**Purpose**: Global theme management with dynamic color system and desk-specific color coordination.

**Test Coverage**: Complete testing of theme switching, desk color integration, and performance optimizations

**Architecture**:
- Provider manages light, dark, and system theme preferences
- Integration with CSS custom properties for dynamic theming
- Performance-optimized with memoized callbacks and context values

**Key Features**:
- **Multi-Theme Support**: Light, dark, and system preference detection
- **System Integration**: Automatic detection and response to OS theme changes
- **Performance**: Memoized context values for efficient re-renders
- **Persistence**: localStorage integration for theme preference storage

### DeskContext (`DeskContext.tsx`)

**Purpose**: Global desk selection and navigation state for proper tabbed interface behavior.

**Test Coverage**: Complete testing of desk state management, navigation, persistence, and theme integration

**Architecture**:
- Provider wraps DeskSwitcher with render prop pattern
- Global state ONLY for desk selection, expansion state, and available desks
- Navigation methods for desk switching and UI state management
- Integration with ThemeContext for desk-specific colors
- **No Conversation State**: Conversation management is local to each MainLayout instance

**Key Features**:
- **Multi-Workstation Management**: Desk loading, tracking, navigation with wrap-around support
- **Persistent State**: localStorage integration with session recovery and fallback handling
- **Gesture Integration**: Seamless integration with useGestures hook for navigation
- **Database Integration**: Automatic desk loading with error handling
- **Performance**: Memoized callbacks, efficient updates, selective persistence
- **MCP Auto-Connection**: Automatically connects MCP servers when switching desks
- **Workspace Deletion**: Safe deletion with Help Desk protection and automatic navigation to remaining workspace
- **State Isolation**: Each desk maintains its own UI state through separate MainLayout instances
**State Management**:
- activeDesk: Currently selected desk
- isExpanded: Header expansion state
- desks: Available desks list

**Context Methods**:
- `selectDesk(desk)`: Switch active desk/tab
- `toggleExpanded()`: Toggle desk header expansion
- `nextDesk()`, `previousDesk()`: Navigate between desks
- `refreshDesks()`: Reload desks from database
- `deleteDesk(deskId)`: Delete workspace and all associated data with automatic navigation

**MCP Integration**:
- **Auto-Connection Feature**: When active desk changes, automatically connects all active MCP servers via `autoConnectDeskServers`
- **Context Coordination**: Uses `useMCPServerContext` to load desk-specific server data
- **Event-Driven Updates**: Triggers `loadDeskData()` and `autoConnectDeskServers()` when switching desks
- **Non-Blocking Operation**: Server connections happen in background without interrupting desk switching
- **Logging Integration**: Logs desk switches with `logDeskSwitch` API

### AuthContext (`AuthContext.tsx`)

**Purpose**: Simple local authentication state management with auto-login.

**Architecture**:
- Provider manages local authentication state
- Auto-login with a local user on startup (no external auth required)
- No OAuth, JWT, or GraphQL integration

**Key Features**:
- **Auto-Login**: Automatic local user creation and login on app startup
- **Loading States**: Prevents race conditions during authentication initialization
- **Comprehensive Logging**: Timestamped state changes with operation tracking

**State Management**:
- User object (id, email, display_name)
- Boolean flags: isAuthenticated, isLoading, isInitialized

**Methods**:
- `login()`: Local session creation
- `logout()`: Clear local session
- `restoreSession()`: Restore session from local storage

**Integration**: Works with MainLayout to prevent initialization before authentication is confirmed

### MCPServerContext (`MCPServerContext.tsx`)

**Purpose**: Centralized state management for MCP (Model Context Protocol) servers with per-desk isolation and real-time status updates.

**Architecture**:
- Provider manages MCP server configurations and connections across all desks
- Per-desk data isolation using desk-based state structure
- Global event listener system for real-time status updates via Tauri events
- Integration with DeskContext for automatic desk-specific server loading

**Key Features**:
- **Multi-Desk Server Management**: Isolated server configurations per desk with independent connection states
- **Real-Time Status Updates**: Event-driven status synchronization via Tauri event listeners with full capability data
- **CRUD Operations**: Complete server lifecycle management (create, read, update, delete)
- **Connection Management**: Individual server connect/disconnect with auto-connect capabilities
- **Aggregated Statistics**: Real-time calculation of tools, resources, and prompts counts across servers
- **Event-Driven Architecture**: Status events include complete capability arrays, not just counts

**State Structure**:
- Per-desk server data mapping (deskServers)
- Global loading and error states
- Each desk tracks: servers, statuses, capabilities, stats

**Context Methods**:
- `loadDeskData(deskId)`: Load server data for specific desk
- `addServer(deskId, config)`: Add new server to desk
- `updateServer(serverId, config)`: Update existing server configuration
- `deleteServer(deskId, serverId)`: Remove server from desk
- `connectServer(deskId, serverId)`: Connect individual server
- `disconnectServer(deskId, serverId)`: Disconnect individual server
- `autoConnectDeskServers(deskId)`: Auto-connect all active servers (events handle status updates)

**Integration Points**:
- **DeskContext Integration**: Automatic loading when `activeDesk` changes
- **Component Integration**: Used by MCP components via `useMCPServers` hooks
- **API Layer**: Direct integration with `src/lib/api.ts` MCP functions
- **Event System**: Tauri event listeners for real-time status synchronization

### ErrorContext (`ErrorContext.tsx`)

**Purpose**: Centralized error state management with structured error handling and display coordination.

**Test Coverage**: Complete testing of error state management, duplicate prevention, and retry mechanisms

**Architecture**:
- Provider wraps entire application for global error handling
- Centralized error storage with duplicate prevention and limiting
- Structured error types with automatic classification and routing

**Key Features**:
- **Error Management**: Centralized storage, duplicate prevention, error limiting
- **Display Coordination**: Multi-tier display (toast, banner, inline) with automatic routing
- **Error Recovery**: Retry mechanisms, dismissal, and type-based clearing

**Integration**: Cross-context communication for error display and proper provider composition

### FilePreviewContext (`FilePreviewContext.tsx`)

**Purpose**: Global state management for file preview panel and file operations.

**Architecture**:
- Provider manages file preview panel visibility and current file state
- Integrates with Tauri filesystem API for secure file access
- Coordinates between file selection and preview components

**Key Features**:
- **Panel Management**: Open/close preview panel with animation states
- **File State**: Track current file being previewed with metadata
- **Format Detection**: Automatic file type detection for routing
- **Loading States**: Handle async file loading with progress
- **Error Handling**: Graceful handling of unsupported formats
- **Memory Management**: Clear file data when panel closes

**State Management**:
- Panel visibility state (isOpen)
- Current file metadata (path, name, size, type)
- File content (base64 for images, text for documents)
- Loading and error states

**Context Methods**:
- `openPreview(file)`: Open panel with specified file
- `closePreview()`: Close panel and clear file data
- `loadFileContent(path)`: Load file content via Tauri
- `detectFileType(path)`: Determine file format for routing

**Integration Points**:
- **File Drop**: Opens preview when files are dropped
- **Resource Chips**: Click to preview attached files
- **File Browser**: Select files to preview
- **Chat Attachments**: Preview files before sending

## Context Architecture

### Design Principles
- **Separation of Concerns**: Each context has focused responsibility  
- **Reusability**: Contexts can be used independently
- **Testability**: Isolated testing with proper mocking
- **Performance**: Optimized re-rendering through context splitting

### Provider Composition
- **ThemeProvider**: Outermost for global theming
- **ErrorProvider**: Error handling for all contexts
- **AuthProvider**: Authentication state for all authenticated features
- **DeskProvider**: Desk management depends on authentication
- **MCPServerProvider**: MCP server management depends on desk context

### Cross-Context Integration

**DeskContext ↔ MCPServerContext**:
- DeskContext triggers `loadDeskData()` when switching desks
- MCPServerContext provides desk-specific server data and statistics
- Automatic server loading when `activeDesk` changes
- Coordinated error handling for server connection failures

**Component Integration Pattern**:
- Components use specialized hooks (`useMCPServerData`, `useMCPServerActions`) 
- Hooks abstract context complexity and provide focused data access
- Real-time updates propagate from context through hooks to components
- State isolation ensures desk switching preserves individual server states

### Testing Strategy
- **Unit Tests**: Each context tested in isolation
- **Integration Tests**: Cross-context communication validated
- **Provider Tests**: Proper context composition verified
- **Error Scenarios**: Context error handling thoroughly tested