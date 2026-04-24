# Tauri Commands

## Purpose
Defines the IPC (Inter-Process Communication) layer between the React frontend and Rust backend, handling authentication, chat functionality, data persistence, and MCP (Model Context Protocol) server management.

## Command Modules

### Authentication Commands (`auth.rs`)

**Purpose**: Local authentication system with auto-login.

**Core Authentication Commands**:
- **login**: Creates local user session
- **logout**: Clears authentication state
- **check_auth**: Returns authentication status
- **get_current_user**: Returns local user profile if authenticated
- **restore_session**: Auto-restores session on app startup

**Utility Commands**:
- **log_desk_switch**: Logs desk switching with comprehensive usage statistics
- **debug_database_contents**: Development command for debugging database state

**Data Structures**:
- **User**: Local user with display_name
- **Desk**: Core workspace entity with:
  - id, name, description, category fields
  - integrations, theme, mcp_server_url for configuration
  - mcp_config: JSON field storing enriched workspace data (workflowStarters array, contextKeys array)
  - system_prompt for AI behavior customization
  - position and created_at for ordering and metadata

### Chat Commands (`chat.rs`)

**Purpose**: Handles conversation and message management with SQLite persistence, including enhanced desk-specific functionality and Help Desk setup.

**Help Desk Setup**:
- **create_help_desk_for_current_user**: Tauri command to create Help Desk for authenticated user
  - Uses AuthState to get current user ID
  - Idempotent operation (safe to call multiple times)
- **create_help_desk_for_user**: Internal helper that creates Help Desk with seed conversations
  - Checks if Help Desk already exists for the user
  - Creates desk if needed with "APP HQ" category
  - Seeds conversations from JSON configuration file
  - Registers help-desk-knowledge.md as resource
- **ensure_help_desk_docs_registered**: Public function for migration support
  - Ensures Help Desk documentation is registered for existing users
  - Called on app startup to handle documentation updates
- **seed_help_desk_conversations**: Loads and creates seed conversations from JSON
  - Reads from help-desk/config/seed-conversations.json
  - Graceful fallback to empty array if file not found
  - Each conversation includes multi-turn message examples
- **read_seed_conversations**: Deserializes seed conversations from JSON file
  - Returns Vec<SeedConversation> with error handling
  - Logs loading success/failure for debugging
- **register_help_desk_docs_as_resources**: Registers help-desk-knowledge.md as resource
  - Single comprehensive knowledge base file
  - Replaces previous multi-file documentation structure

**Data Structures**:
- **SeedConversationsConfig**: JSON root with conversations array
- **SeedConversation**: Individual conversation with title and messages
- **SeedMessage**: Message with role and content fields

**Helper Functions**:
- **get_desk_by_id**: Retrieves a desk by ID from the database

**Commands**:
- **get_desks**: Retrieves all available desks with description, system_prompt, and mcp_config fields
- **create_desk**: Creates new desk with enhanced fields (name, description, category, system_prompt, mcp_config)
  - mcp_config stores enriched workspace data including workflowStarters and contextKeys
- **update_desk**: Updates existing desk configuration (name, category, description, system_prompt)
- **delete_desk**: Removes workspace and associated data
  - Parameters: desk_id, auth_state, app
  - Returns: Result<(), String>
  - Protection: Blocks deletion of Help Desk workspace
  - Database: CASCADE deletion handles conversations, MCP servers, prompts
  - Logging: Logs deleted workspace name and ID
- **get_conversations_for_desk**: Retrieves conversations specific to a desk
- **create_conversation_for_desk**: Creates new conversation associated with specific desk
- **get_conversation**: Retrieves a single conversation by ID with metadata
- **get_help_desk_resource_ids**: Returns array of resource IDs for Help Desk documentation files
- **save_chat_message_item**: Persists individual chat/tool execution items with granular tracking
  - Emits conversation-updated event after saving messages
  - Updates conversation message count automatically
- **load_chat_message_items**: Retrieves conversation items with proper round/sequence ordering
- **update_conversation_title**: Updates conversation title
  - Emits conversation-updated event with new title and current message count
- **delete_conversation**: Removes conversation and associated messages
- **get_desk_tool_calls_count**: Returns count of tool executions for all conversations in a desk
- **get_desk_resources_count**: Returns count of unique resources accessed in last 30 days (global)

**Message Item Architecture**:
- Items stored with type (user, assistant, tool_execution, system)
- Round numbers and sequences for proper ordering
- Tool execution metadata including parameters, results, timing
- Streaming support with is_streamed flag

### Prompt Library Commands (`chat.rs`)

**Purpose**: Manages desk-specific prompt templates with variable support for reusable conversation starters.

**Commands**:
- **create_prompt**: Creates new prompt template with variable definitions
  - Parameters: desk_id, title, content, variables array
  - Returns: Created prompt with generated ID and timestamps
  - Validates authentication and serializes variables to JSON
- **get_prompts_for_desk**: Retrieves all prompts for specific desk
  - Parameters: desk_id
  - Returns: Array of prompts ordered by creation date
  - Deserializes JSON variables for each prompt
- **delete_prompt**: Removes prompt template by ID
  - Parameters: prompt_id
  - Returns: Success/error status
  - Includes title logging for audit trail
- **update_prompt**: Updates existing prompt template with new content and variables
  - Parameters: UpdatePromptRequest with id, title, content, variables array
  - Returns: Updated Prompt entity with all fields
  - Validates authentication and serializes variables to JSON
  - Updates the updated_at timestamp automatically

**Data Structures**:
- **Prompt**: Complete prompt entity with id, desk_id, title, content, variables, timestamps
- **PromptVariable**: Variable definition with name, description, default_value, required flag
- **CreatePromptRequest**: Request payload for prompt creation with desk association
- **UpdatePromptRequest**: Request payload for prompt updates with id, title, content, variables

**Features**:
- Variable extraction from single-brace syntax
- JSON serialization for flexible variable storage
- Desk-scoped prompt isolation
- Chronological ordering support

### LLM Interaction Commands (`llm_interaction.rs`)

**Purpose**: New event-driven orchestration layer for LLM interactions with real-time streaming, parallel tool execution, and cancellation support.

**Primary Commands**:
- **execute_llm_interaction**: Main entry point for event-driven LLM interactions
  - **Parameters**: content (user message), conversation_history, desk_id, conversation_id
  - **Returns**: InteractionCompleteEvent with execution summary
  - **Events Emitted**: llm-content-received, llm-thoughts-received, tool-execution-started, tool-execution-completed, interaction-complete, interaction-error, interaction-cancelled, conversation-updated
  - **Persistence**: Automatically saves all interaction steps to chat_message_items table
  - **Provider Support**: Dynamically selects LLM provider based on active model configuration
  - **Cancellation**: Supports user-initiated cancellation via watch channels

- **cancel_llm_interaction**: Cancels an active LLM interaction
  - **Parameters**: conversation_id
  - **Returns**: Result indicating cancellation success
  - **Effect**: Signals all active operations to gracefully shutdown

**Core Components**:
- **InteractionState**: Global state managing active interactions and their cancellation channels
- **InteractionOrchestrator**: Manages interaction chains with round tracking, provider abstraction, and cancellation support
- **InteractionRound**: Individual round state within an interaction
- **Event-Driven Flow**: Real-time streaming of content, thoughts, and tool execution
- **Provider Integration**: Uses LLMProvider trait for multi-provider support with cancellation

**Key Features**:
- Multi-round conversation support (up to 15 rounds to prevent infinite loops)
- Parallel tool execution with independent completion
- User-initiated cancellation at any point during interaction
- Graceful shutdown of running operations
- Separation of content and thoughts events
- Comprehensive error categorization
- Real-time progress tracking

**Context Management**:
- `conversation_history` parameter contains only user/assistant messages from frontend
- Tool execution results added to working context during interaction rounds
- Working context lost between interactions (not persisted in conversation_history)
- See `docs/ux-chat-interaction-context.md` for detailed context flow

**Helper Functions**:
- **validate_interaction_params**: Input validation
- **categorize_error**: Error type classification for frontend handling

### Tool Execution Commands (`tool_execution.rs`)

**Purpose**: Manages parallel tool execution with real-time status reporting, event emission, and cancellation support.

**Core Components**:
- **ToolExecutionManager**: Orchestrates parallel tool execution with cancellation
- **execute_tools_parallel**: Runs multiple tools concurrently with cancellation support
  - **Cancellation**: Monitors cancel_receiver for user-initiated cancellation
  - **Graceful Shutdown**: Aborts remaining tasks and marks incomplete tools as cancelled
  - **Event Emission**: Sends cancellation events for interrupted tools
- **Real-time Events**: Tool start/complete/cancelled notifications
- **Error Handling**: Structured error information per tool
- **Performance Tracking**: Execution time metrics
- **Timeout Protection**: 30-second timeout for individual tool execution via call_tool_with_timeout

### Cancellation Architecture

**Purpose**: Provides graceful cancellation of long-running LLM interactions and tool executions.

**Key Components**:
- **InteractionState**: Global registry of active interactions with their cancellation channels
- **Watch Channels**: Tokio watch channels for broadcasting cancellation signals
- **Graceful Shutdown**: All components monitor cancellation signals and clean up properly

**Cancellation Flow**:
1. User initiates cancellation via frontend (Stop button)
2. Frontend calls `cancel_llm_interaction` command
3. Backend broadcasts cancellation signal via watch channel
4. Active operations detect signal and abort gracefully:
   - LLM API calls return with cancellation error
   - Running tools are aborted with proper cleanup
   - Incomplete tools marked as cancelled in stream
5. `interaction-cancelled` event emitted to frontend
6. Interaction removed from global registry

**Design Principles**:
- Non-blocking cancellation signals
- Graceful resource cleanup
- Proper event emission for UI updates
- Thread-safe interaction tracking

### Settings Commands (`settings.rs`)

**Purpose**: Manages user configuration including multi-provider API key storage and model selection.

**Commands**:
- **set_llm_api_key**: Stores API key for specified provider (Anthropic/Gemini/OpenAI) in secure store
- **get_llm_api_key_status**: Returns masked view of API key status for specified provider
- **clear_llm_api_key**: Removes API key for specified provider
- **validate_llm_api_key**: Tests API key against provider's API
- **get_api_key_for_provider**: Internal key retrieval for LLM calls by provider
- **get_active_model**: Returns currently selected LLM model with smart fallback
  - Validates stored model's provider has configured API key
  - Falls back to first available provider with API key if stored model invalid
  - Default models: Anthropic (Claude Sonnet 3.7), Gemini (2.5-pro), OpenAI (gpt-4o)
- **set_active_model**: Updates active LLM model selection
- **clear_mcp_oauth_tokens**: Clears ~/.mcp OAuth tokens and reconnects all MCP servers across all desks
- **get_web_app_url**: Returns environment-specific web application URL from AppConfig

**Data Structures**:
- **ApiKeyStatus**: Enhanced with camelCase serialization for frontend compatibility

**Key Features**:
- Secure store usage instead of database encryption
- Provider-specific API key validation
- Model selection persistence
- Support for multiple LLM providers

### Vault Commands (`vault.rs`)

**Purpose**: Manages secure credential storage using AES-256-GCM encryption for API keys and sensitive data.

**Storage Commands**:
- **vault_store_credential**: Encrypts and stores credential with metadata
  - Parameters: value, provider, display_name, optional metadata
  - Returns: Unique vault ID for the stored credential
  - Single atomic operation storing both encrypted value and metadata
- **vault_get_credential**: Retrieves and decrypts credential by ID
  - Parameters: vault_id
  - Returns: Decrypted credential value
  - Updates usage statistics (last_used, use_count)
- **vault_update_credential**: Updates existing encrypted credential
  - Parameters: vault_id, new value
  - Re-encrypts with new value, updates timestamp
- **vault_delete_credential**: Removes credential from vault and database
  - Parameters: vault_id
  - Deletes both encrypted file and database metadata

**Query Commands**:
- **vault_list_credentials**: Lists all stored credentials without decrypting values
  - Returns: Array of CredentialInfo with metadata
  - Excludes actual credential values for security
- **vault_search_by_provider**: Finds credentials by provider name
  - Parameters: provider string
  - Returns: Filtered list of matching credentials
- **vault_get_credential_metadata**: Retrieves metadata for specific credential
  - Parameters: vault_id
  - Returns: CredentialInfo without decrypted value
- **vault_cleanup_orphaned**: Removes database entries without corresponding vault files
  - Returns: Count of cleaned up entries
  - Maintenance operation for data consistency

**Data Structures**:
- **CredentialInfo**: Metadata for stored credentials
  - id: Unique vault identifier
  - provider: Service provider name
  - displayName: User-friendly name
  - metadata: Optional JSON metadata
  - createdAt: Creation timestamp
  - lastUsed: Last access time
  - useCount: Usage counter
  - usedInDesks: Associated desk IDs

**Security Features**:
- AES-256-GCM encryption with PBKDF2 key derivation
- Encrypted values never exposed in metadata queries
- Usage tracking for audit purposes
- Automatic orphan cleanup for consistency

### Health Commands (`health.rs`)

**Purpose**: System requirements validation (legacy - always returns success with bundled Node.js).

**Commands**:
- **check_prerequisites**: Always returns success with bundled Node.js
  - Returns HealthStatus with node_installed: true and version "v20.18.1 (bundled)"
  - No external dependencies required
  - Maintained for backward compatibility

### Splash Screen Commands (`splash.rs`)

**Purpose**: Manages application splash screen during startup.

**Commands**:
- **close_splashscreen**: Closes splash screen window and shows main window
  - Closes "splashscreen" window if exists
  - Shows and focuses "main" window
  - Called after authentication initialization

### MCP Commands (`mcp.rs`)

**Purpose**: Manages Model Context Protocol (MCP) server connections, tool execution, and capability management for multi-server AI workstation functionality with comprehensive structured logging and security validation throughout all operations.

**Server Management Commands**:
- **mcp_add_server**: Adds new MCP server configuration to database with security validation
  - Validates NPM package names against shell injection
  - Blocks dangerous environment variables
- **mcp_list_servers**: Retrieves all configured MCP servers for a desk with full configuration
- **mcp_update_server**: Updates existing MCP server configuration with security validation and disconnect/reconnect handling
  - Re-validates package names and environment variables
- **mcp_delete_server**: Removes MCP server configuration and associated data

**Connection Management Commands**:
- **mcp_connect_server**: Establishes connection to specific MCP server with capability discovery
- **mcp_disconnect_server**: Safely disconnects from MCP server with resource cleanup
- **mcp_test_connection**: Tests server configuration with security validation before saving to database
  - Validates configuration before attempting connection
- **mcp_get_all_server_statuses**: Returns connection status for all servers in a desk

**Tool Execution Commands**:
- **mcp_list_tools**: Lists available tools from connected MCP servers
- **mcp_call_tool**: Executes tool call with namespacing support for conflict resolution
- **mcp_call_server_tool**: Routes tool calls to specific server
- **execute_mcp_tool**: Execute single tool directly for tool execution functionality

**Capability Management Commands**:
- **mcp_get_server_capabilities**: Returns tools, resources, and prompts for specific server
- **mcp_get_desk_capabilities**: Returns aggregated capabilities across all servers for a desk
- **mcp_list_resources**: Lists available resources from connected servers
- **mcp_list_prompts**: Lists available prompts from connected servers

**Resource and Prompt Commands**:
- **mcp_get_resource**: Retrieves resource content from specific server
- **mcp_get_prompt**: Retrieves prompt definition from server

**Multi-Server Features**:
- **Tool Namespacing**: Automatic prefixing prevents conflicts between servers
- **Per-Server Management**: Individual connection control and error isolation
- **Server Updates**: Configuration updates with automatic disconnect/reconnect
- **Desk-Scoped Operations**: All MCP operations scoped to specific desks
- **Real-time Status**: Connection state tracking with database persistence and event emission
- **Error Handling**: Comprehensive error management with server-specific context
- **Structured Logging**: Icon-based logging for connections, tool execution, capability discovery, and summary reporting

- **mcp_auto_connect_desk_servers**: Automatically connects all active MCP servers when switching desks

### Output Styles Commands (`output_styles.rs`)

**Purpose**: Manages output style definitions for LLM generation guidance.

**Commands**:
- **load_output_styles**: Loads all output styles from output-styles directory on startup
- **get_output_style**: Retrieves specific output style by filename

**Data Structures**:
- **OutputStyle**: Core style entity with name, content, category, last_modified
- **LoadedOutputStyle**: Enhanced style with file path and system time

### File Preview Commands (`file_preview.rs`)

**Purpose**: Secure file reading and preview support for multiple file formats.

**Commands**:
- **read_file_as_base64**: Reads file content and returns as base64 string
  - Parameters: file_path (absolute path)
  - Returns: Base64-encoded file content for secure frontend display
  - Supports images, PDFs, and binary files
  - Used by file preview components for secure file access

### Resource Commands (`resources.rs`)

**Purpose**: Enhanced file reference management with file attachment support.

**Commands**:
- **add_or_get_resource**: Adds file to resource pool with enhanced metadata
  - Parameters: file_path (absolute path)
  - Returns: Resource with SHA256 ID, file metadata, MIME type detection
  - Supports file attachments in chat messages
  - Deduplicates by file path to prevent duplicates
- **get_recent_resources**: Retrieves recently accessed resources with filtering
  - Parameters: filter (Recent, Popular, or Type-based), limit
  - Returns: Array of resources ordered by access time or popularity
- **get_resource_details**: Gets full details for specific resource
  - Parameters: resource_id
  - Returns: Resource with updated availability status
- **get_conversation_resources**: Retrieves all resources used in conversation
  - Parameters: conversation_id
  - Returns: Array of resources from chat_message_items
- **remove_resource**: Removes resource from global pool
  - Parameters: resource_id
  - Returns: Success status
- **verify_resources**: Batch verification of recent resources (performance optimized)
  - Returns: Count of verified resources
  - Only checks last 7 days to avoid performance issues

**Data Structure**:
- **Resource**: File reference with path, SHA256 ID, metadata, and verification tracking
  - No content storage - references files directly
  - Tracks access count and last verification time

## Error Handling Patterns

### Standard Error Format
All commands return `Result<T, String>` where the error string is user-friendly.

### Authentication Checks
Chat commands verify authentication state before execution.

### Database Error Handling
SQLite errors are converted to user-friendly strings.

## Security Considerations

### Authentication State
- Session persistence via database with UUID tokens
- Thread-safe with Mutex protection
- Automatic session restoration on app startup

### Database Access
- All operations require valid AppHandle
- Prepared statements prevent SQL injection
- User isolation through foreign key constraints

### Input Validation
- Parameters validated at Rust type level
- String content sanitized by SQLite
- Role field constrained by CHECK constraint

## Integration with Frontend

Commands are called from frontend using Tauri's invoke() function. Frontend manages UI state while backend handles persistence and authentication.

## Module Structure

All commands are organized in modules that handle different aspects of the application:
- `auth` - Authentication module
- `chat` - Conversation and desk management
- `resources` - Resource management for tool results and files
- `output_styles` - Output style management for LLM generation
- `llm_interaction` - Event-driven LLM orchestration
- `tool_execution` - Parallel tool execution management
- `mcp` - MCP server management
- `settings` - Configuration management
- `vault` - Secure credential storage with encryption
- `health` - System requirements validation
- `splash` - Splash screen management
- `file_preview` - Secure file reading and preview

## Event-Driven Architecture

### Event Flow
1. Frontend sends `execute_llm_interaction` command
2. Backend orchestrates interaction rounds:
   - Emits `llm-content-received` for streaming content
   - Emits `llm-thoughts-received` for internal reasoning
   - Emits `tool-execution-started` when tools begin
   - Emits `tool-execution-completed` as tools finish
3. Multiple rounds execute until no more tools needed
4. Final `interaction-complete` event summarizes execution
5. Any errors emit `interaction-error` with categorization

### Event Types
- **LLMContentEvent**: Streaming assistant responses with conversation ID
- **LLMThoughtsEvent**: Claude's internal reasoning with conversation ID
- **ToolExecutionStartedEvent**: Tool execution begins with conversation ID
- **ToolExecutionCompletedEvent**: Tool execution results with conversation ID
- **InteractionCompleteEvent**: Final execution summary with conversation ID
- **InteractionErrorEvent**: Categorized error information with conversation ID
- **InteractionCancelledEvent**: User-initiated cancellation with conversation ID
- **ConversationUpdatedEvent**: Conversation metadata updates (title, message count)