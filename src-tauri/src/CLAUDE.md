# Backend Source Modules

## Overview
Core Rust source modules providing the backend functionality for Open Luigi, organized by feature area and responsibility.

## Directory Structure

```
src/
├── commands/        # Tauri IPC commands (see ./commands/CLAUDE.md)
├── db/             # Database module (see ./db/CLAUDE.md)
├── mcp/            # MCP integration module (see ./mcp/CLAUDE.md)
├── magic/          # Magic Operations system (see ./magic/CLAUDE.md)
├── logging/        # Structured logging infrastructure (see ./logging/CLAUDE.md)
├── config.rs       # Environment configuration
├── main.rs         # Application entry point
└── lib.rs          # Library exports
```

## Module Integration Patterns

### Cross-Module Communication

**Database Integration**:
- All modules use shared database connection patterns
- Consistent error handling across modules
- Prepared statement patterns for security

**State Management**:
- Authentication state shared across command modules
- MCP registry state for multi-server management
- Consistent state access patterns

**Error Handling**:
- Shared error conversion patterns
- Consistent Result<T, String> return types
- User-friendly error message patterns

### Command Layer Integration

**Module Coordination**:
- Commands module orchestrates functionality from other modules
- Database operations coordinated through db module
- MCP operations coordinated through mcp module
- Magic operations coordinated through magic module

**Logging Integration**:
- All modules use structured logging from logging module
- Consistent log formatting and levels
- Icon-based logging patterns

## Security Architecture

### Module Isolation

**Principle**: Each module has focused responsibility and limited access to other module internals.

**Authentication Module**:
- Manages authentication state independently
- Provides state access through controlled interfaces
- No direct database access from other modules without proper authentication

**Database Module**:
- Centralized data access patterns
- Prepared statements for SQL injection prevention
- Connection management isolation

**MCP Module**:
- Isolated server connection management
- Error handling prevents system-wide failures
- Secure command execution

### IPC Security

**Command Validation**:
- Type-safe parameter validation
- No dynamic command registration

**State Access Control**:
- Managed state access through Tauri state system
- Thread-safe access patterns
- No direct state manipulation from frontend

## Performance Considerations

### Module Efficiency

**Database Operations**:
- Connection per operation pattern
- Optimized query patterns
- Minimal data transfer

**MCP Operations**:
- Efficient server connection pooling
- Async operation handling
- Background capability discovery

**Memory Management**:
- Lightweight module initialization
- Efficient string handling
- Minimal heap allocations

### Startup Performance

**Initialization Order**:
1. Logging system setup
2. Database initialization
3. Authentication state creation
4. MCP registry initialization

**Fast Startup**:
- Lazy initialization where possible
- Efficient schema creation
- Quick application launch

## Development Patterns

### Module Guidelines

**Consistency**:
- Consistent error handling patterns
- Shared naming conventions
- Common code organization

**Testing**:
- Unit tests for each module
- Integration tests for cross-module functionality
- Mock patterns for external dependencies

**Documentation**:
- Each module maintains its own CLAUDE.md
- Clear module boundaries and responsibilities
- Integration pattern documentation

### Code Organization

**File Structure**:
- `mod.rs` for module organization
- Feature-specific files within modules
- Clear separation of concerns

**Dependencies**:
- Minimal cross-module dependencies
- Well-defined interfaces

### Configuration Module (`config.rs`)

**Purpose**: Environment-based configuration management.

**Key Features**:
- **Build-time Configuration**: Development vs production settings
- **Runtime Detection**: Automatic environment detection
- **Secure Defaults**: Production-ready default configurations

## Future Enhancements

### Module Expansion

**Additional Modules**:
- File system operations module
- Network operations module
- Notification system module
- Background task management module

**Enhanced Integration**:
- Event-driven module communication
- Async module coordination
- Enhanced state management

### Performance Optimization

**Module Optimization**:
- Connection pooling for database
- Async command handlers
- Background processing capabilities
- Memory usage optimization

## Dependencies

### Shared Dependencies
- `tauri`: Framework integration
- `serde`: Serialization across modules
- `tokio`: Async runtime for all modules
- `log`: Logging infrastructure

### Module-Specific Dependencies
- See individual module CLAUDE.md files for specific dependencies
- Database: rusqlite, chrono
- MCP: rmcp SDK, uuid
- Magic: reqwest for API calls
- Logging: env_logger

## Integration Points

### Frontend Communication
- All frontend communication flows through commands module
- Consistent IPC patterns across all functionality
- Type-safe command interfaces

### Backend Coordination
- Modules coordinate through well-defined interfaces
- Shared patterns for common operations
- Consistent error propagation

This source module organization provides a clean, maintainable, and scalable architecture for the Open Luigi backend functionality.