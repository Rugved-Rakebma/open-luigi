# MCP UI Components

## Purpose
User interface system for Model Context Protocol (MCP) server management within Open Luigi, enabling configuration and management of multiple MCP servers per desk.

## Component Organization

### Main Components
Core MCP components providing the primary user interface for server management.

### Config Subdirectory (`config/`)
Specialized configuration components for different server types:
- **MCPServerConfig.tsx**: Server configuration orchestrator (moved from parent directory)
- **MCPServerConfigBase.tsx**: Shared UI elements (name, type, environment variables)
- **MCPServerConfigNPM.tsx**: NPM package-specific configuration
- **MCPServerConfigHTTP.tsx**: HTTP-streamable server configuration

### Utils Subdirectory (`utils/`)
Shared utilities and type definitions:
- **MCPTypes.ts**: Discriminated unions for NPM vs HTTP server types
- **transformServerConfig.ts**: Server configuration transformation logic
- **useServerConfig.ts**: Custom hook for server configuration state management

## Component Structure

### Server Browser (`MCPServerBrowser.tsx`)

Server discovery and selection interface.

**Key Features**:
- Tabbed navigation (myservers, community, official, static)
- Real-time search functionality across all tabs
- Server template cards with metadata
- Custom server option
- Auto-focus on search field
- Backend integration for Community Servers tab via fetchGlobalServers() API
- Server name formatting utility for display (removes prefixes/suffixes, capitalizes)
- External link integration for custom server creation via get_web_app_url

**Props Interface**:
- onSelectTemplate: Callback for template selection
- onSelectCustom: Callback for custom server option
- onBack: Optional back navigation callback
- className: Additional styling

**ServerTemplate Interface**:
- Supports both NPM (stdio) and HTTP transport methods
- Logo display: brandFetch (domain for BrandFetch CDN) with initials fallback
- Credential documentation: metadata.credentialDocs maps credential keys to documentation URLs
- HTTP server support: config can include both url (with template variables) and headers (with template variables)
- Template variables: Use {VARIABLE_NAME} syntax in URLs and headers, extracted automatically by frontend
- NPM servers: env vars defined in config.*.env for stdio transport only
- Optional fields: npmPackage, stability, supportLevel, transportMethod, httpsUrl, provider, useCases, tags, notes
- Tool info includes optional tool list array

**Integration**:
- **My Servers Tab**: Empty state with external link to build custom servers
- **Community Servers Tab**: Fetches community servers from backend API with authentication
- **Official Tab**: Reads from data/servers_official.json
- **Static Tab**: Reads from data/servers_community.json
- Used by DeskConfigureScreen and DeskCreation
- Returns selected template for configuration
- Displays back navigation when onBack prop provided
- Authentication error handling with automatic logout on token expiry

### Supported Server Configuration (`SupportedServerConfig.tsx`)

Template-based server configuration with credential management and enhanced discovery system.

**Key Features**:
- Pre-filled configuration from server templates (NPM and HTTP transport)
- URL template variable extraction for HTTP servers (e.g., {FIRECRAWL_API_KEY})
- Dummy-first discovery pattern with manual rediscovery option
- Vault integration: automatic credential search and one-click import
- Automatic system prompt generation based on discovered capabilities

**Props Interface**:
- template: ServerTemplate for pre-configuration
- initialCredentials: Pre-populated credential values
- onCredentialsChange: Callback for credential updates
- onSave: Save callback with config, capabilities, and workspace enrichment data

**Integration**:
- Used in DeskCreation and DeskConfigureScreen for template-based server setup
- Handles both stdio (NPM) and HTTP-streamable server types
- Extracts credentials from env vars, headers, or URL templates

### Server Configuration (`config/MCPServerConfig.tsx`)

Orchestrator component for complete server lifecycle management.

**Key Features**:
- Unified interface for NPM and HTTP-streamable servers
- Template support with field locking
- Connection testing with capability discovery
- Environment variable and header management
- Delete functionality for existing servers
- Clean component composition using sub-components

**Props Interface**:
- template: Optional server template
- editServer: Existing server for editing
- onSave: Save callback with config and test result
- onCancel: Optional cancellation callback
- onBack: Optional back navigation callback
- backLabel: Optional label for back button
- onDelete: Delete callback for edit mode

**Architecture**:
- Delegates to MCPServerConfigBase for shared UI
- Uses MCPServerConfigNPM for package configuration
- Uses MCPServerConfigHTTP for HTTP configuration
- Integrates useServerConfig hook for state management


### Server Status Indicators (`MCPServerIndicators.tsx`)

Compact sidebar indicators showing individual server connection status.

**Features**:
- Color-coded status dots (green/yellow/red)
- Tooltip with server details
- Real-time updates via `useMCPServerData` hook
- Loading state animations

### Module Exports (`index.ts`)

**Exports**:
- MCPServerBrowser - Server discovery and selection
- MCPServerConfig - Server configuration orchestrator
- SupportedServerConfig - Template-based configuration with credentials
- MCPServerIndicators - Sidebar status indicators
- Type exports: ServerTemplate, ServerConfig, ConnectionTestResult

## Integration Architecture

### State Management
- **MCPServerContext**: Centralized state management with per-desk isolation
- **Hook Layer**: `useMCPServerData`, `useMCPServerActions`, `useMCPServers`
- **Real-time Updates**: Tauri event listeners managed by context
- **Error Handling**: Integrated with ErrorContext

### Component Relationships
- DeskConfigureScreen orchestrates MCP server management inline (replacing MCPServerManager)
- MCPServerBrowser handles server discovery and selection
- MCPServerConfig manages complete server lifecycle (create, edit, delete)
- SupportedServerConfig streamlines template-based server setup with credentials
- Chat interface displays MCP tool execution results
- Desk cards show aggregated MCP status via MCPStatusBadge

### Architectural Simplification
The MCP component architecture has been significantly simplified:
- **Removed Components**: MCPServerManager, MCPServerList, MCPServerRouter, MCPServerDisplay
- **Consolidated Management**: All server management now happens inline within DeskConfigureScreen
- **Direct Integration**: MCPServerConfig now handles edit/delete operations directly
- **Streamlined Flow**: Simpler component hierarchy with fewer intermediary layers

### Dependencies
- React hooks for state management
- Tauri API for backend operations
- UI components from `src/components/ui/`
- Context providers from `src/contexts/`