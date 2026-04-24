# Backend Architecture

## Overview
Rust-based backend using Tauri 2 framework, providing native desktop capabilities, secure IPC communication, SQLite data persistence, and comprehensive Model Context Protocol (MCP) integration for multi-server AI workstation functionality.

## Directory Structure

```
src-tauri/
├── src/
│   ├── commands/        # Tauri IPC commands (see ./src/commands/CLAUDE.md)
│   ├── db/             # Database module (see ./src/db/CLAUDE.md)
│   ├── llm/            # LLM API client module (see ./src/llm/CLAUDE.md)
│   ├── mcp/            # MCP integration module (see ./src/mcp/CLAUDE.md)
│   ├── magic/          # Magic Operations system (see ./src/magic/CLAUDE.md)
│   ├── logging/        # Structured logging infrastructure (see ./src/logging/CLAUDE.md)
│   ├── models/         # Data model definitions (see ./src/models/CLAUDE.md)
│   ├── main.rs         # Application entry point
│   └── lib.rs          # Library exports
├── help-desk/          # Help Desk workspace documentation (see ./help-desk/CLAUDE.md)
├── Cargo.toml          # Rust dependencies and configuration
├── tauri.conf.json     # Tauri application configuration
├── build.rs            # Build script
├── capabilities/       # Security capability definitions
└── icons/              # Application icons for all platforms
```

## Application Entry Point (`main.rs`)

**Purpose**: Initializes Tauri application with commands, state, and plugins.

**Key Responsibilities**:
- Database initialization on startup
- Application state management
- Command handler registration
- Plugin configuration
- MCP registry initialization
- Logging infrastructure setup
- NPM directories initialization for bundled Node.js

## Configuration (`tauri.conf.json`)

**Application Metadata**:
- **Name**: "Open Luigi"
- **Identifier**: "com.openluigi.app"
- **Version**: "0.6.0"

**Window Configuration**:
- **Main Window**: 1200x800px, resizable, initially hidden
- **Splash Screen**: 1200x800px, non-resizable, centered
- **Minimum Size**: 800x600px (main window)
- **Native Decorations**: Platform default
- **Startup Flow**: Splash screen shown first, main window revealed after initialization

**Security Configuration**:
- **CSP**: Disabled for development

**Build Configuration**:
- **Before Dev Command**: `npm run dev` (uses system npm for frontend build only)
- **Before Build Command**: `npm run build` (uses system npm for frontend build only)
- **Dev URL**: `http://localhost:1420`
- **Frontend Dist**: `../dist`
- **Bundled Resources**: Node.js v20.18.1 included in `resources/nodejs/`

## Dependency Management (`Cargo.toml`)

### Core Dependencies
- **tauri**: v2 - Desktop application framework
- **tauri-plugin-shell**: v2 - Shell command execution
- **tauri-plugin-deep-link**: v2 - Deep link protocol handler
- **tauri-plugin-single-instance**: v2 - Single app instance with focus management
- **serde**: v1 - Serialization with derive feature
- **tokio**: v1 - Async runtime with full features
- **rusqlite**: v0.32 - SQLite with bundled library
- **chrono**: v0.4 - DateTime handling with serde support
- **reqwest**: v0.12 - HTTP client with JSON support
- **rmcp**: v0.6.4 - MCP client with child process and HTTP streamable transport
- **uuid**: v1.0 - UUID generation v4
- **log/env_logger**: Structured logging infrastructure

### Feature Configuration
- **custom-protocol**: Enables Tauri custom protocol for production builds

**Library Configuration**:
- **Crate Type**: `["lib", "cdylib", "staticlib"]`
- **Name**: `open_luigi_lib`

## Core System Modules

See `./src/CLAUDE.md` for detailed module documentation. Key modules include:

- **Commands**: Tauri IPC command implementations including resource management
- **Database**: SQLite persistence layer
- **LLM**: Multi-provider LLM integration with Claude and Gemini support
- **MCP**: Model Context Protocol server management and tool execution
- **Magic**: AI-powered automation for desk management tasks
- **Logging**: Structured logging infrastructure

## Security Model

### Capability System
Tauri 2 uses a capability-based security model with permissions for:
- Core app, event, window, and webview functionality
- Shell command execution for opening external URLs
- Secure IPC communication between frontend and backend

### IPC Security
- Commands explicitly registered and typed
- No direct file system access from frontend
- Database operations controlled by backend
- State management isolated in Rust

### Data Security
- SQLite database with platform-appropriate permissions
- No sensitive data exposed to frontend
- Authentication state managed server-side
- API keys handled securely (backend only)

## State Management

### Authentication State
- **AuthState**: Thread-safe user ID storage with Mutex
- Managed by Tauri state system
- Accessible to all commands
- Not persistent across app restarts

### Database State
- Connection per operation (no pooling)
- SQLite handles concurrency internally
- ACID transactions for data consistency

## Error Handling Strategy

### Command Error Pattern
- Consistent Result<T, String> return type for all commands
- User-friendly error messages
- Internal errors logged but not exposed
- Database errors converted to strings

### Error Conversion
- SQLite errors converted to string descriptions
- IO errors mapped to user-friendly messages
- Authentication errors provide clear feedback

## Performance Characteristics

### Database Performance
- Prepared statements for all queries
- Efficient indexing on foreign keys
- Minimal data transfer (no large BLOBs)
- Fast local SQLite operations

### Memory Usage
- Lightweight Rust runtime
- No connection pooling overhead
- Efficient string handling
- Minimal heap allocations

### Startup Time
- Database initialization on first run
- Schema creation cached after first setup
- Fast application launch (<3 seconds target)

## Bundled Node.js Architecture

### Self-Contained Application
- **Zero Prerequisites**: No external Node.js installation required
- **Bundled Version**: Node.js v20.18.1 included in application bundle
- **Isolated Environment**: Custom npm cache and global directories in `~/Library/Application Support/Open Luigi/`
- **Automatic Setup**: NPM directories created on first launch

### Resource Management
- **Production**: Node.js binaries in `.app/Contents/Resources/resources/nodejs/`
- **Development**: Node.js binaries in `src-tauri/resources/nodejs/`
- **Path Detection**: Automatic detection for both dev and production builds
- **No Fallback**: Application requires bundled Node.js (no system Node.js fallback)

## Platform Integration

### Native Features
- Platform-specific window decorations
- System tray integration (future)
- Native file dialogs
- Platform-appropriate data directories

### Cross-Platform Support
- **macOS**: `.dmg` installer with bundled Node.js v20.18.1, universal binary (Intel + Apple Silicon)
- **Windows**: NSIS `.exe` installer (recommended) and `.msi` packages with full configuration
- **Linux**: `.deb` and `.AppImage` packages (coming soon)

## Build System

### Development Build
- Command: `npm run tauri dev`
- Hot reloading frontend
- Debug symbols included
- Faster compilation
- Console logging enabled

### Production Build
- Command: `npm run tauri build`
- Optimized binary
- Stripped debug symbols
- Platform-specific installers
- Code signing integration

### Build Script (`build.rs`)
- Generates Tauri context
- Compiles frontend assets
- Creates platform bundles

## Testing Strategy

### Unit Testing
- Test modules with #[cfg(test)] attribute
- Command functionality testing
- State management verification

### Integration Testing
- Database operations
- Command handler testing
- Cross-module functionality

## Future Enhancements

### Advanced Features
- Background task processing
- System notifications
- File system watching
- Process management

### Performance Optimizations
- Connection pooling for database
- Async command handlers
- Background data synchronization
- Memory usage optimization

### Security Enhancements
- Database encryption
- Secure credential storage
- Certificate pinning
- Advanced capability restrictions

## Monitoring and Debugging

### Logging
- Structured logging with log crate (info, warn, error levels)
- Icon-based logging patterns for visual clarity
- Contextual information in all log messages

### Debug Configuration
- Console output in development
- File logging in production
- Error reporting integration
- Performance metrics collection

## Dependencies Overview

### Core Framework
- **tauri**: Desktop application framework
- **tokio**: Async runtime (full features)
- **serde**: Serialization framework

### Database
- **rusqlite**: SQLite bindings with bundled library
- **chrono**: DateTime handling with serde support

### Utilities
- **anyhow**: Error handling
- **serde_json**: JSON serialization

### Platform Plugins
- **tauri-plugin-shell**: Shell command execution
- Future: file system, notifications, system tray