# MCP Backend Module

## Purpose
Implements Model Context Protocol (MCP) integration for Open Luigi, providing multi-server support with tool namespacing and seamless LLM integration. Transforms the application from a basic chat interface into a powerful AI workstation platform.

## Architecture Overview

The MCP module follows a sophisticated multi-server architecture that enables each desk to maintain connections to multiple MCP servers simultaneously, with automatic tool namespacing to prevent conflicts and seamless integration with Claude conversations.

## Module Components

### Security Validation (`security.rs`)

**Purpose**: Provides comprehensive security validation for MCP server configurations to prevent command injection and other vulnerabilities.

**Key Features**:
- **NPM Package Validation**: Validates package names against shell metacharacters and injection patterns
- **Environment Variable Filtering**: Blocks dangerous environment variables (LD_PRELOAD, PATH, DYLD_*, etc.)
- **Format Validation**: Ensures NPM packages follow proper naming conventions
- **Command Substitution Prevention**: Blocks `$(command)` and `${variable}` patterns
- **Directory Traversal Protection**: Prevents `../` path traversal attempts

**Security Rules**:
- Blocks 21 dangerous shell characters (`;`, `&`, `|`, `$`, etc.)
- Prevents 13+ dangerous environment variables
- Validates NPM package format (lowercase, valid characters only)
- Maximum package name length of 214 characters (NPM standard)

**Integration Points**:
- Transport layer validates before command execution
- MCP commands validate on save, update, and test connection
- Returns user-friendly error messages for validation failures

### Client Management (`client.rs`)

**Purpose**: Wraps the official rmcp SDK client with desk-specific context and capability management for individual MCP server connections.

**Key Features**:
- MCPClientWrapper for rmcp SDK integration with connection lifecycle management
- Public capability discovery method for refreshing server capabilities
- Full support for both stdio and HTTP-streamable transports
- Async connection management with proper error handling and cleanup
- Tool execution proxy with comprehensive error handling
- Connection health verification with timeout handling
- Production-ready error messages
- HTTP-Streamable authentication with Authorization headers and API key support

**Environment Handling**:
- convert_std_to_tokio_command: Preserves all environment variables during command conversion
- verify_connection: Health check with 5-second timeout using list_tools
- Bundled Node.js execution with automatic path resolution

**HTTP-Streamable Support**:
- **connect_http_streamable**: Dedicated method for HTTP-based MCP server connections
- **StreamableHttpClientTransport**: Uses rmcp SDK's HTTP client transport with SSE support
- **Authentication**: Configurable Authorization headers for bearer tokens and API keys
- **Client Info**: Proper Implementation details with name, title, and version
- **Error Handling**: Enhanced connection diagnostics for auth failures and endpoint issues

**Integration Points**:
- Registry: Managed by registry for multi-server coordination
- Transport: Uses transport layer for connection abstraction
- Commands: Provides client instances for MCP command execution
- Logging: Comprehensive capability discovery and connection lifecycle logging

### Multi-Server Registry (`registry.rs`)

**Purpose**: Central coordination system for managing multiple MCP server connections per desk.

**Key Features**:
- Cloneable registry for cross-thread usage in event-driven architecture
- Desk-to-server-to-client mapping with Arc<RwLock> for thread safety
- Smart reconnection with capability refresh for already-connected servers
- No tool namespacing - relies on upstream servers to handle their own prefixing
- Capability aggregation across all servers per desk with full data in events

**Core Methods**:
- **connect_server**: Smart connection with capability refresh for existing connections
- **disconnect_server**: Safely disconnects with resource cleanup
- **get_namespaced_tools**: Returns all tools without namespacing (tools use their original names)
- **call_namespaced_tool**: Routes tool calls to correct server by checking which server has the tool

**Integration Features**:
- Thread-safe operations for parallel tool execution
- Automatic reconnection support for desk switching
- Comprehensive error isolation per server
- Real-time status tracking with database persistence

### Transport Layer (`transport.rs`)

**Purpose**: Abstraction layer for MCP transport mechanisms supporting both stdio and HTTP-streamable connections with integrated security validation.

**Key Features**:
- Factory pattern for creating stdio and HTTP-streamable transports
- **Security validation** for NPM packages and environment variables before execution
- Transport configuration validation ensuring required fields
- Error handling for transport creation failures
- Bundled Node.js detection and execution
- Isolated npm environment configuration
- Automatic npm directory initialization
- Implements both stdio and HTTP-streamable transports
- **Blocks non-Node.js commands** for security (only npx/npm/node allowed)

**Current State**:
- Stdio transport fully functional with bundled Node.js
- HTTP-streamable transport fully implemented with URL and authentication support
- No Docker isolation implemented for stdio processes

**Bundled Node.js Features**:
- get_bundled_node_path: Detects bundled Node.js in both dev and production builds
- initialize_npm_directories: Creates required npm directories on startup
- Isolated npm cache and prefix in `~/Library/Application Support/Open Luigi/`
- Direct execution of node/npm/npx from bundled distribution

### Type Definitions (`types.rs`)

**Purpose**: Comprehensive type definitions providing TypeScript-compatible interfaces for MCP operations and frontend integration.

**Key Types**:
- MCPServerConfig: Server configuration supporting both transport types
- TransportType: Enum for stdio and HTTP-streamable options
- Connection types: MCPTool, MCPResource, MCPPrompt for capability management
- IPC types: ConnectionInfo, ServerConnectionState for frontend communication
- NamespacedTool: Tool representation with namespace prefixes
- MCPStatusEvent: Enhanced event with full capability arrays (tools, resources, prompts)

**Integration Features**:
- Serde serialization for Tauri IPC compatibility
- rmcp SDK type conversion utilities
- Frontend-friendly error types and status representations

## Key Design Patterns

### Multi-Server Management
- Desk-scoped server isolation ensuring each desk has independent MCP configurations
- Per-server connection state tracking with individual error handling
- Aggregate operations providing desk-wide capability views

### Tool Management
- No automatic namespacing - tools use their original names
- Relies on upstream servers to handle their own prefixing for third-party integrations
- Tool routing by checking which server provides each tool

### Async Architecture
- Full async/await support throughout the module
- Proper resource cleanup on disconnection
- Thread-safe operations using Arc<RwLock> for concurrent access

## Integration Points

### Command Layer
- MCP commands in `src-tauri/src/commands/mcp.rs` use registry for all operations
- 20+ Tauri commands for server management, connection control, and tool execution
- Enhanced LLM command with automatic MCP tool integration and execution logging

### Database Layer
- MCP tables for server configuration persistence
- Capability caching with namespaced tool storage
- Error logging and debugging information

### Logging Layer
- Comprehensive structured logging throughout all MCP operations
- Icon-based visual logging for connections, tools, capabilities, and errors
- Professional one-line log format replacing verbose console output
- Integration with env_logger for configurable log levels

### Frontend Integration
- TypeScript-compatible type definitions for seamless frontend integration
- API surface designed for React component consumption
- Real-time status updates and error handling

## Dependencies

### Core Dependencies
- **rmcp v0.2.1**: Official MCP SDK with child-process transport features
- **tokio**: Async runtime for concurrent server management
- **serde/serde_json**: Serialization for configuration and IPC
- **anyhow**: Comprehensive error handling throughout module

### Integration Dependencies
- **tauri**: Desktop framework integration
- **rusqlite**: Database persistence for server configurations
- **Commands module**: MCP command implementations
- **Logging module**: Structured logging infrastructure

## Current Implementation Status

The module is fully implemented with multi-server support, tool namespacing, comprehensive error handling, and structured logging infrastructure. All core functionality is working including server management, tool execution, LLM integration, and professional logging throughout all operations.

## Usage Patterns

### Server Connection Flow
1. Server configuration stored in database via commands
2. Registry creates client connections with specified transport
3. Client connects to server and discovers capabilities
4. Tools are namespaced and cached for desk-wide access
5. Connection state tracked for real-time status updates

### Tool Execution Flow
1. Frontend requests tool execution via namespaced name
2. Registry routes requests to appropriate server
3. Tool call executed on target server
4. Results returned with server attribution
5. Error handling maintains server isolation

This module represents the core of Open Luigi's transformation into a sophisticated AI workstation platform, enabling seamless integration with multiple MCP servers while maintaining security, performance, and user experience standards.