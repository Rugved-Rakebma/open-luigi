# Database Module

## Purpose
Manages SQLite database initialization, connection handling, and schema management for persistent data storage including comprehensive MCP (Model Context Protocol) server configuration and capability management.

## Module Structure

### Database Connection (`mod.rs`)

**Key Functions**:

#### `get_db_path`
- **Purpose**: Determines SQLite database file location
- **Location**: `{app_data_dir}/open-luigi.db`
- **Platform**: Uses platform-specific app data directory

#### `init_db`
- **Purpose**: Initialize database with schema on first run
- **Behavior**: Creates directory structure if needed
- **Schema**: Executes `schema.sql` via `include_str!`
- **Schema**: Executes complete schema via `include_str!("schema.sql")`
- **Returns**: Ready-to-use database connection

#### `get_connection`
- **Purpose**: Opens existing database connection
- **Usage**: Called by command handlers for database operations

## Database Schema (`schema.sql`)

### Tables

#### Users Table
Stores user authentication and profile information with unique email addresses, display names, avatar URLs, onboarding status tracking, and timestamps for account creation and last login.

#### Desks Table
Stores workstation configurations with multi-workspace support and AI specialization.
- **id**: Unique string identifier (e.g., 'personal-comms', 'work-leads')
- **name**: Human-readable display name
- **category**: Flexible desk categorization (user-defined values allowed)
- **description**: Optional desk description for user context and AI prompt enhancement
- **system_prompt**: Optional AI system prompt for desk-specific assistant behavior
- **integrations**: JSON array of available MCP server integrations
- **theme**: Optional theme customization (future use)
- **enriched_data**: JSON field for workspace enrichment (workflowStarters, contextKeys)
- **position**: Desk ordering position for drag-and-drop reordering

#### Conversations Table (Enhanced with Desk Support)
Stores conversation metadata with required desk association. Every conversation must be associated with a specific desk, with auto-updating timestamps and message counts maintained automatically. Foreign key constraint includes ON DELETE CASCADE to automatically remove conversations when workspace is deleted.

#### Chat Message Items Table
Stores granular conversation interaction items with support for streaming, tool execution tracking, and complex multi-turn conversations.

**Key Fields**:
- **id**: Text-based unique identifier (UUID or similar)
- **parent_id**: References previous item in conversation flow for threading
- **round_number**: Groups related items in a conversation round (user message + assistant response + tool executions)
- **sequence_in_round**: Orders items within a round
- **item_type**: Distinguishes between user messages, assistant responses, tool executions, and system messages

**Streaming Support**:
- **is_streamed**: Indicates if content was streamed
- **stream_finished_at**: Timestamp when streaming completed

**Tool Execution Tracking**:
- **tool_name**: Name of the executed tool
- **tool_use_id**: Unique identifier for tool invocation
- **execution_id**: Unique identifier for execution instance
- **tool_parameters**: JSON parameters passed to tool
- **tool_result**: JSON result from tool execution
- **execution_time_ms**: Execution duration in milliseconds
- **execution_error**: Error message if tool execution failed
- **log_level**: Logging level for debugging (INFO, ERROR, etc.)

**Migration Note**: This table replaces the previous `messages` table, providing much more granular tracking of conversation interactions including tool usage and streaming support.

#### User Sessions Table
Manages persistent authentication sessions with UUID-based tokens for secure identification, active/inactive state tracking, and automatic timestamp updates for seamless login persistence across app restarts.

#### App Settings Table
Provides flexible key-value storage for application configuration and preferences, pre-populated with API key entries for multiple LLM providers (anthropic_api_key, gemini_api_key) and provider selection settings.

#### Prompts Table
- **Purpose**: Stores desk-specific prompt templates with variable support
- **Key Features**:
  - Templates scoped to individual desks
  - Variable definitions stored as JSON for flexibility
  - Support for parameterized prompts using double-brace syntax
  - Cascade deletion when desk is removed
- **Fields**:
  - **id**: Auto-incrementing primary key
  - **desk_id**: Foreign key linking to desks table
  - **title**: User-friendly prompt name
  - **content**: Prompt text with {{variable}} placeholders
  - **variables**: JSON array containing name, description, default_value, required flag
  - **created_at/updated_at**: Automatic timestamps

#### MCP Servers Table
Stores MCP server configurations per desk, supporting both stdio and HTTP-streamable transports with JSON storage for arguments, environment variables, and headers. Each server belongs to a specific desk with cascade deletion on desk removal.

#### MCP Server Capabilities Table
Caches discovered MCP server capabilities (tools, resources, prompts) with automatic namespacing to prevent conflicts between servers with identical names. Stores JSON metadata including schemas and ensures unique capabilities per server through composite keys.

#### MCP Errors Table
Logs MCP-related errors for debugging and monitoring, associating errors with specific desks and servers. Includes stack traces for technical troubleshooting with cascade deletion when desks or servers are removed.


#### Resources Table
Provides global resource pool for file references across the entire application (not desk-specific). Uses SHA256 hash IDs for deduplication, references files without storing content, and includes verification system tracking file existence with access counting for cleanup decisions.

### Indexes
Comprehensive indexing strategy optimizing common query patterns including pagination, foreign key joins, conversation sorting by user and desk, LLM context retrieval, MCP server lookups, authentication token queries, and chronological ordering across all major tables.

### Initial Data
- **Clean Start**: No dummy data inserted - application starts with a clean database
- **Onboarding Experience**: Users create their own desks and conversations from scratch
- **Production Ready**: No test data to clean up before deployment

## Connection Management

### Thread Safety
- SQLite connections are not shared between threads
- Each command gets fresh connection via `get_connection()`
- Connection pooling not implemented (single-user app)

### Error Handling
Database errors are converted to user-friendly strings with graceful handling of connection failures and clear surfacing of file permission issues.

### Database Location
Platform-specific storage:
- **macOS**: `~/Library/Application Support/com.openluigi.app/`
- **Windows**: `%APPDATA%\com.openluigi.app\`
- **Linux**: `~/.local/share/com.openluigi.app/`

## Data Integrity

### Foreign Key Constraints
- User sessions linked to users
- MCP servers linked to desks with cascade deletion
- MCP capabilities linked to servers with cascade deletion
- MCP errors linked to desks and servers with cascade deletion
- **Note**: Conversations and messages use application-level foreign key relationships (not enforced at database level)

### Check Constraints
- Message roles restricted to valid values
- MCP transport types restricted to 'stdio' and 'http-streamable'
- MCP capability types restricted to 'tool', 'resource', and 'prompt'
- Email format enforced at application level

### ACID Properties
- All operations are transactional
- Automatic rollback on errors
- Consistent state maintained

## Query Patterns

### Common Operations
Core database operations include loading user conversations ordered by recency, retrieving conversation items with proper round and sequence ordering for display, pagination support through count queries, LLM context preparation with chronological ordering, tool execution history tracking, and automatic conversation metadata updates on new messages.

### Performance Considerations
- Prepared statements for all queries
- Minimal data loading (no large BLOBs)
- Efficient indexing on foreign keys and sort columns
- Chronological ordering for conversation lists
- Pagination support for large message histories
- Optimized context queries for LLM integration
- Composite indexes for complex query patterns

## Migration Strategy

### Schema Management
- Uses `CREATE TABLE IF NOT EXISTS` for all tables
- **Data Persistence**: Tables are preserved across app restarts
- **Session Persistence**: user_sessions table correctly preserved
- **No Migration System**: Schema is complete and self-contained
- **Future Changes**: Will require careful schema updates

## Dependencies
- `rusqlite`: SQLite database driver
- `chrono`: DateTime handling for timestamps
- `tauri`: AppHandle for path resolution

## Security Considerations
- Database file permissions restricted to user
- Prepared statements prevent SQL injection
- No sensitive data stored (API keys handled separately)
- User isolation through foreign key constraints

## Future Enhancements
- Connection pooling for better performance
- Database encryption for sensitive data
- Backup/restore functionality
- Data export capabilities
- Full-text search on message content