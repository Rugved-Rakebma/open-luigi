# Logging Infrastructure

## Purpose
Provides structured logging infrastructure for Open Luigi operations and debugging with comprehensive icon-based formatting for professional output.

## Architecture Overview

The logging module implements a centralized logging system with structured, icon-based formatting that replaces verbose console output with clean, one-line logs for all application operations.

## Module Structure

### Core Logging Functions (`logging.rs`)

**Authentication Logging**:
- **log_login_attempt**: Login attempts with email
- **log_login_success**: Successful authentication
- **log_login_failure**: Failed login with error details
- **log_logout**: User logout events
- **log_session_restored**: Session restoration from database
- **log_session_restore_failure**: Failed session restoration
- **log_auth_check**: Authentication status checks

**Database Logging**:
- **log_database_init**: Database initialization
- **log_database_error**: Database operation errors
- **log_database_operation**: Generic database operations
- **log_schema_setup**: Schema creation and updates

**Chat Logging**:
- **log_conversation_created**: New conversation creation
- **log_conversation_deleted**: Conversation deletion
- **log_message_saved**: Message persistence
- **log_conversation_loaded**: Conversation retrieval
- **log_desk_created**: New desk creation
- **log_desk_loaded**: Desk loading operations

**MCP Server Logging**:
- **log_mcp_server_added**: Server configuration added
- **log_mcp_server_deleted**: Server removal
- **log_mcp_connection_attempt**: Connection attempts
- **log_mcp_connection_success**: Successful connections with capabilities
- **log_mcp_connection_failure**: Connection failures
- **log_mcp_disconnection**: Server disconnection
- **log_mcp_tool_execution**: Tool execution with timing
- **log_mcp_tool_result**: Tool execution results
- **log_mcp_capability_discovery**: Capability enumeration
- **log_mcp_server_output**: Raw server output (debug level)

**Desk Management Logging**:
- **log_desk_switch**: Desk switching with statistics
- **log_desk_auto_connection**: Auto-connection during switching
- **log_desk_summary**: Aggregated desk capabilities

**API and LLM Logging**:
- **log_api_key_operation**: API key management
- **log_llm_request**: LLM API requests
- **log_llm_response**: LLM API responses
- **log_tool_call_validation**: Tool call validation
- **log_conversation_context**: Context building
- **log_llm_round**: Multi-round interactions
- **log_llm_completion**: Interaction completion
- **log_interaction_complete**: Interaction summary with rounds, tools executed, and success/error counts

**Enhanced API Request Logging**:
- **log_api_request_package**: Detailed API request with tools and history
- **log_api_request_summary**: Condensed request summary

### Logging Patterns

**Icon System**:
- 🔐 Authentication operations
- 💾 Database operations
- 💬 Chat/conversation operations
- 🏢 Desk management
- 🔌 MCP server operations
- 🔧 Tool execution
- 🔑 API key management
- 🤖 LLM operations
- ✅ Success states
- ❌ Error states
- ⚡ Performance metrics
- 📊 Summaries and aggregations

**Structured Format**:
- One-line log entries for clarity
- Consistent icon prefixes
- Contextual information in brackets
- Performance metrics where relevant
- Error details without stack traces

## Integration Points

The logging module integrates with:
- MCP operations and server management
- Tool execution with parallel tracking
- LLM interaction orchestration
- Authentication flow tracking
- Database operations
- API request/response cycles
- Error handling throughout the application

## Technical Implementation

### Dependencies
- Standard Rust `log` crate
- `env_logger` for configuration
- Configurable log levels (INFO default)

### Configuration
- Environment variable: RUST_LOG
- Default level: INFO
- Debug level includes MCP server output
- Production-ready formatting

### Performance Considerations
- Minimal overhead with lazy evaluation
- No blocking I/O in log calls
- Efficient string formatting
- Thread-safe operation

## Usage Examples

**Standard Operation Logging**:
log_mcp_connection_success logs successful connections with capability counts.
Output format: 🔌 [MCP] Connected to [server] ([tools] tools, [resources] resources, [prompts] prompts)

**Error Logging**:
log_mcp_connection_failure logs connection failures with error messages.
Output format: ❌ [MCP] Failed to connect to [server]: [error]

**Performance Logging**:
log_mcp_tool_execution logs tool execution with timing information.
Output format: ⚡ [MCP] Executing tool [tool_name] with input: [params] ([time]ms)

This logging infrastructure provides comprehensive operational visibility while maintaining clean, professional output suitable for both development and production environments.