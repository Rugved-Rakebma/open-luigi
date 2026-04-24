# Library Utilities

## Purpose
Core utility functions and API clients that provide shared functionality across the application.

## Modules

### Interaction Types (`interaction-types.ts`)

**Purpose**: TypeScript interfaces matching backend event payloads for the event-driven LLM interaction system.

**Key Features**:
- **Exact Backend Mapping**: All types match Rust event structures in `src-tauri/src/models/interaction-events.rs`
- **CamelCase Consistency**: Uses camelCase for all fields to match backend JSON serialization
- **Type Safety**: Strongly typed event payloads with discriminated unions

**Core Event Types**:
- **LLMContentEvent**: Claude's content responses with thoughts and finality flags (includes conversationId)
- **LLMThoughtsEvent**: Separate thought events for Claude's reasoning (includes conversationId)
- **ToolExecutionStartedEvent**: Tool execution initiation with parameters (includes conversationId)
- **ToolExecutionCompletedEvent**: Tool execution results with timing data (includes conversationId)
- **InteractionCompleteEvent**: Interaction summary with tool execution details (includes conversationId)
- **InteractionErrorEvent**: Structured errors with classification and context (includes conversationId)
- **InteractionCancelledEvent**: User-initiated cancellation event with round and tool counts (includes conversationId)
- **ConversationUpdatedEvent**: Real-time conversation metadata updates (title, message count)

**Event Union Type**:
InteractionEvent is a discriminated union of all LLM interaction event types for type-safe event handling, including cancellation and conversation update events.

**Frontend State Management**:
- **ToolExecutionState**: Unified state interface with compatibility aliases
- **Field Mapping**: Supports both camelCase and snake_case for gradual migration
- **Status Tracking**: Comprehensive execution status states

### Message Stream Manager (`message-stream-manager.ts`)

**Purpose**: Core state management class for the unified message stream architecture handling all stream operations.

**Key Features**:
- **Event-to-Stream Mapping**: Converts backend events to stream items
- **State Synchronization**: Maintains consistent stream state across updates
- **Listener Pattern**: Observable stream updates with subscription management
- **Legacy Compatibility**: Supports gradual migration from old patterns

**Core Responsibilities**:
- **Stream Item Lifecycle**: Creation, updates, and removal of stream items
- **Event Handling**: Maps all backend events to appropriate stream updates
- **State Management**: Maintains consistent stream state across updates
- **Retention Management**: Enforces configurable retention policies

**Event Handler Methods**:
- **handleLLMContentEvent()**: Creates assistant messages (always marked as completed, no streaming state)
- **handleLLMThoughtsEvent()**: Updates assistant thoughts separately
- **handleToolExecutionStartedEvent()**: Creates tool execution items
- **handleToolExecutionCompletedEvent()**: Updates tool results
- **handleInteractionCompleteEvent()**: Finalizes interaction state
- **handleInteractionErrorEvent()**: Creates error stream items

**Stream Operations**:
- **addItem()**: Adds new items with retention enforcement
- **updateItem()**: Updates existing items by ID
- **removeItem()**: Removes items from stream
- **clearStream()**: Resets entire stream state
- **getStream()**: Returns current stream snapshot

### Message Stream Types (`message-stream-types.ts`)

**Purpose**: Unified type system consolidating all message types into a single coherent stream architecture.

**Key Features**:
- **Unified Stream Items**: All messages share common base interface
- **Status Tracking**: Built-in status progression for each item type
- **Type Discrimination**: Clear type field for runtime type checking
- **Timestamp Management**: Consistent timestamp handling across items

**Stream Item Types**:
- **UserStreamItem**: User messages with sending status
- **AssistantStreamItem**: Claude responses with thoughts (always completed, no streaming state)
- **ToolExecutionStreamItem**: Tool executions with results and timing
- **SystemStreamItem**: System messages with severity levels

**Core Interfaces**:
- **BaseStreamItem**: Common fields for all stream items (includes sequence number)
- **StreamItem**: Union type of all specific item types
- **MessageStream**: Container with metadata and loading state
- **StreamItemFactory**: Factory interface for creating stream items

**Status States**:
- `sending`: User message being sent
- `loading`: Waiting for response
- `completed`: Operation finished successfully
- `error`: Operation failed with error

### Message Stream Utils (`message-stream-utils.ts`)

**Purpose**: Utility functions and helpers for message stream operations.

**Key Features**:
- **ID Generation**: Stable, unique ID generation for stream items
- **Type Guards**: Runtime type checking for stream items
- **Stream Helpers**: Common operations on stream collections
- **Factory Functions**: Convenient stream item creation

**Core Utilities**:
- **idGenerator()**: Creates sequential IDs with configurable prefixes
- **isUserStreamItem()**: Type guard for user messages
- **isAssistantStreamItem()**: Type guard for assistant messages
- **isToolExecutionStreamItem()**: Type guard for tool executions
- **isSystemStreamItem()**: Type guard for system messages

**Stream Operations**:
- **findItemById()**: Efficient item lookup by ID
- **filterByType()**: Filter stream by item type
- **sortByTimestamp()**: Chronological ordering

**Factory Helpers**:
- **createStreamItemFactory()**: Creates configured factory instance
- **mapEventToStreamItem()**: Converts events to stream items
- **mergeStreamUpdates()**: Safely merges stream updates

### Prompt Utilities (`prompt-utils.ts`)

**Purpose**: Template parsing and parameter management for prompt system.

**Key Features**:
- **Parameter Detection**: Finds all `{paramName}` patterns in prompt content
- **Format Conversion**: Transforms double-brace to single-brace syntax for display
- **Default Values**: Extracts default parameter values from prompt variables
- **Position Tracking**: Identifies parameters at specific cursor positions

**Core Functions**:
- **findParameters()**: Locates all parameter patterns with position data
- **getParameterAtPosition()**: Returns parameter at cursor location
- **formatPromptForDisplay()**: Converts stored format to user-friendly display
- **getDefaultParameterValues()**: Builds parameter value map from prompt definition

### Application Constants (`constants.ts`)

**BRANDFETCH_CLIENT_ID**: BrandFetch CDN client ID for company logo API integration

### README Renderer (`readme-renderer.tsx`)

**Purpose**: Transforms standard README markdown into rich interactive UI components.

**Key Features**:
- **Format Detection**: Automatically identifies README markdown content
- **Progressive Enhancement**: Works with standard markdown, no LLM changes required
- **Theme Integration**: Generates theme-aware HTML for light/dark modes
- **Pattern Recognition**: Detects and enhances specific markdown patterns

**Core Functions**:
- **isReadmeFormat()**: Detects if content is README markdown format
- **renderReadmeContent()**: Transforms README markdown to React components
- **generateReadmeHTML()**: Creates complete HTML document from README with theme support

**Component Mapping**:
- Headers → Styled typography with proper hierarchy
- Tables → Interactive data tables
- Code blocks → Syntax-highlighted code
- Metrics patterns → Visual metric cards with trend indicators
- Progress indicators → Progress bars and status badges

### Error Management (`errors.ts`)

**Purpose**: Centralized error handling system with structured error types, classification, and severity management.

**Test Coverage**: ✅ `errors.test.ts` - 26/26 tests passing
- Error classification logic for all error types
- Severity assignment and display location mapping
- Edge cases and error message formatting

**Key Types**:
- **ErrorType**: Enum for error classification (network, auth, validation, api_key, rate_limit, database, unknown)
- **ErrorSeverity**: Enum for error severity levels (low, medium, high, critical)
- **AppError**: Interface for structured error objects with metadata and retry capabilities

**Key Functions**:
- **classifyError**: Automatically classifies unknown errors into typed categories
- **getErrorSeverity**: Determines appropriate severity level based on error type
- **getErrorDisplayLocation**: Returns display location (toast, banner, or inline) based on error type
- **createError**: Factory function for creating structured AppError objects

**Error Message Templates**:
- Pre-defined user-friendly messages for each error type
- Consistent messaging across the application
- Actionable guidance for error resolution

**Usage Pattern**:
Errors are classified using `classifyError()` and displayed via ErrorContext's `showError()` method. The system automatically determines error type, severity, and display location.

### Authentication (`auth.ts`)

**Purpose**: Handles local authentication state and communication with Tauri backend.

**Key Functions**:
- **login**: Creates local user session
- **logout**: Clears authentication state
- **checkAuth**: Returns current authentication status
- **getCurrentUser**: Retrieves current user profile
- **restoreSession**: Restores session from local storage

**User Interface**:
The User interface includes id, email, name, and optional avatarUrl fields.

**ApiKeyStatus Interface**:
The ApiKeyStatus interface uses camelCase fields: isSet (boolean) and maskedKey (optional string).

**Implementation Notes**:
- All functions use Tauri `invoke()` for IPC communication
- Error handling converts to user-friendly messages
- Auto-login with local user (no credential validation)

### API Client (`api.ts`)

**Purpose**: Frontend API client for desk management and MCP server operations via Tauri backend IPC communication.

**Core Functions**:

**Event-Driven LLM Integration**:
- **start_llm_interaction()**: Initiates event-driven Claude interaction with tool support
- **Backend Event System**: All LLM responses delivered via Tauri events
- **No Direct Messaging**: Legacy send_message commands replaced by event streams
- **Tool Execution**: Automatic MCP tool execution during interactions

**MCP Server Management**:

**Server CRUD Operations**:
- **mcpAddServer()**: Add new MCP server configuration to database
- **mcpListServers()**: Retrieve all configured MCP servers for a desk with full configuration
- **mcpUpdateServer()**: Update existing MCP server configuration with disconnect/reconnect handling
- **mcpDeleteServer()**: Remove MCP server configuration and associated data

**Individual Server Operations**:
- **mcpConnectServer()**: Connect specific server by ID
- **mcpDisconnectServer()**: Disconnect specific server by ID
- **mcpGetAllServerStatuses()**: Get connection states for all servers
- **mcpGetServerCapabilities()**: Get capabilities for specific server
- **mcpGetDeskCapabilities()**: Get namespaced capabilities for entire desk

**Multi-Server Management**:
- **mcpAutoConnectDeskServers()**: Auto-connect all active servers for desk
- **mcpTestConnection()**: Test server configuration before adding
**Desk Management Functions**:
- **getDesks()**: Retrieve all desks from database with full metadata
- **createDesk()**: Create new desk with comprehensive parameter support
  - `name: string` - Desk display name
  - `category: 'PERSONAL' | 'WORK' | 'TEAM' | 'ENTERPRISE'` - Desk categorization
  - `description?: string` - Optional desk description
  - `systemPrompt?: string` - Optional AI system prompt configuration
- **updateDesk()**: Update existing desk configuration
  - Parameters: deskId, name, category, description, systemPrompt
  - Returns: Updated desk object with all fields
- **deleteDesk()**: Delete workspace and all associated data
  - Parameters: deskId (string)
  - Returns: Promise<void>
  - Protection: Prevents deletion of Help Desk workspace
  - Cascade: Automatically deletes conversations, prompts, MCP servers via ON DELETE CASCADE
- **createConversationForDesk()**: Create new conversation associated with specific desk
- **getConversationsForDesk()**: Retrieve all conversations for a specific desk
- **getHelpDeskResourceIds()**: Returns array of resource IDs for Help Desk documentation
  - Returns empty array if Help Desk resources not found
  - Used for auto-including Help Desk docs in chat context

**Prompt Management Functions**:
- **createPrompt()**: Create new prompt template with variables
  - Parameters: deskId, title, content, variables array
  - Returns: Created prompt with ID and timestamps
- **getPromptsForDesk()**: Retrieve all prompts for specific desk
  - Returns: Array of prompts ordered by creation date
- **deletePrompt()**: Remove prompt template by ID
  - Parameters: promptId
  - Returns: Success confirmation
- **updatePrompt()**: Update existing prompt template
  - Parameters: id, title, content, variables array
  - Returns: Updated Prompt entity with all fields

**Utility Functions**:
- **logDeskSwitch()**: Log desk switching events for analytics

**Configuration**:
- **Backend Integration**: All operations via Tauri IPC commands
- **MCP Integration**: Full tool namespace support with conflict resolution
- **Data Flow**: Frontend-to-backend communication only, no direct Claude API access
- **Security**: All API operations handled securely by Rust backend

**Vault API Functions**:

**Credential Storage**:
- **searchVaultByProvider()**: Search vault for credentials by provider name
  - Parameters: provider (string)
  - Returns: Array of VaultCredentialInfo matching the provider
  - Used for discovering existing credentials during MCP configuration
- **getVaultCredentialMetadata()**: Retrieve metadata for specific credential
  - Parameters: vaultId (string)
  - Returns: VaultCredentialInfo with all metadata except value
- **getVaultCredential()**: Retrieve and decrypt actual credential value
  - Parameters: vaultId (string)
  - Returns: Decrypted credential string
  - Updates usage statistics automatically

**Key Types**:
- **VaultCredentialInfo**: Credential metadata interface
  - id: Unique vault identifier
  - provider: Service provider name
  - displayName: User-friendly credential name
  - metadata: Optional JSON metadata
  - createdAt: Creation timestamp
  - lastUsed: Optional last access time
  - useCount: Number of times accessed
  - usedInDesks: Optional array of desk IDs

**Integration Features**:
- Automatic vault discovery in MCP server configuration
- Usage tracking for audit purposes
- Provider-based credential grouping
- Secure value retrieval only when needed

**Key Types**:
- **MCPServer**: Enhanced server configuration with command, args, env, working directory, and headers
- **ServerConnectionState**: Server connection status with capabilities and error information
- **NamespacedCapabilities**: Aggregated tools, resources, and prompts with namespace prefixes

**Error Handling**:
- Comprehensive error classification for all operation types
- MCP-specific error handling and logging
- User-friendly error messages with recovery guidance
- Backend error propagation with frontend error context integration

### Magic Operations (`magic-operations.ts`)

**Purpose**: Frontend API client for Magic Operations system providing TypeScript integration with Tauri IPC commands.

**Key Features**:
- **Type Safety**: Full TypeScript support with `MagicOperationType` enum
- **Error Handling**: Automatic error classification and user-friendly messaging  
- **Tauri Integration**: Direct IPC communication with backend Magic Operations
- **Operation Types**: Support for all Magic Operation types including DataExport

**Type Definitions**:
- **MAGIC_OPERATIONS**: Constant object defining all magic operation types
- **MagicOperationType**: Type union of all available magic operations
- **DataExportFormat**: Union type for export formats (json, csv, yaml, table, xml)

**Core Functions**:
- **executeMagicOperation**: Executes a magic operation with given context and returns AI-generated content
- **executeMagicOperationAdvanced**: Enhanced execution with model, temperature, and token overrides
- **exportDataWithFormat**: Specialized function for data export operations

**Error Integration**:
- Uses existing `classifyError` function for consistent error handling
- Enhances errors with type information for better error context
- Integrates with global error handling infrastructure

**Key Operations**:
- **WorkspaceEnrich**: Generates comprehensive workspace configuration with workflow starters and context keys
  - Uses `generateWorkspaceEnrichment()` function
  - Returns structured data including workflowStarters array and contextKeys
  - Includes system prompt generation with MCP server configuration
- Conversation title generation uses message history and length constraints
- Conversation to prompt extraction retrieves full conversation history from database
- Data export transforms structured data to various formats with precision

**Advanced Configuration**:
- Model override support for optimal quality per operation
- Temperature control for output consistency
- Token limit configuration for large data exports

### Desk Types (`desk-types.ts`)

**Purpose**: TypeScript interfaces and types for the desk management system with enhanced state management.

**Key Types**:
- **Desk**: Core desk entity with category, description, system_prompt, and metadata
- **DeskState**: New interface for global desk UI state management
- **ConversationWithDesk**: Enhanced conversation type with desk association
- **Category Types**: PERSONAL, WORK, TEAM, ENTERPRISE workspace categories
- **Prompt**: Prompt template entity with id, deskId, title, content, variables, timestamps
- **PromptVariable**: Variable definition with name, description, defaultValue, required flag

**DeskState Interface**:
Manages global desk UI state including active desk selection, header expansion state, and available desks array.

**Enhanced Desk Interface**:
- **description**: Optional desk description for user context
- **system_prompt**: Optional AI system prompt for desk-specific behavior
- **Database-Driven**: All desk data sourced from database rather than static definitions

**Database Integration**:
- Enhanced desk schema with new description and system_prompt fields
- Conversation-desk relationships maintained via foreign keys
- Real-time data synchronization with frontend state

**Generated Prompt Types**:
- **GeneratedPrompt**: Interface for AI-generated prompts from conversations
  - title: Prompt name generated by AI
  - content: Prompt text with {variable} placeholders
  - variables: Array of PromptVariable definitions
  - workflow: Optional WorkflowMetadata with summary and stages
  - resources: Optional array of GeneratedResource items
- **WorkflowMetadata**: Structured metadata for workflow analysis
  - summary: One-sentence workflow explanation
  - stages: Array of discrete workflow steps
- **GeneratedResource**: Resource extracted from workflow
  - name: Resource identifier
  - type: Resource type (tool_params, query, config, etc.)
  - source: Tool or system that generated resource
  - contentTemplate: Resource content or template



### README Renderer (`readme-renderer.tsx`)

**Purpose**: Transforms standard README markdown into rich interactive UI components with progressive enhancement.

**Key Features**:
- **Format Detection**: Automatically identifies README markdown content
- **Progressive Enhancement**: Works with standard markdown, no LLM changes required
- **React Component Generation**: Converts markdown elements to rich UI components
- **Theme Integration**: Generates theme-aware HTML for light/dark modes
- **Pattern Recognition**: Detects and enhances specific markdown patterns (metrics, tables, charts)

**Core Functions**:
- **isReadmeFormat()**: Detects if content is README markdown format
- **renderReadmeContent()**: Transforms README markdown to React components
- **generateReadmeHTML()**: Creates complete HTML document from README with theme support

**Component Mapping**:
- Headers → Styled typography with proper hierarchy
- Tables → Interactive data tables with sorting capabilities
- Code blocks → Syntax-highlighted code with language detection
- Metrics patterns → Visual metric cards with trend indicators
- Progress indicators → Progress bars and status badges

**Integration**:
- Used for enhanced markdown rendering
- Supports README markdown configurations
- Seamless fallback to standard HTML for unsupported patterns

### Utilities (`utils.ts`)

**Purpose**: Shared utility functions for className management and common operations.

**Test Coverage**: Complete testing of className merging, conflict resolution, and edge cases

**Key Functions**:
- **cn()**: Tailwind className merging with conflict resolution using clsx and tailwind-merge

**Dependencies**:
- `clsx`: Conditional className handling
- `tailwind-merge`: Resolves Tailwind class conflicts

**Usage Pattern**:
The `cn()` function merges base classes with conditional and custom classes, resolving Tailwind conflicts automatically.

## Integration Patterns

### Tauri IPC Communication
All backend communication uses consistent error handling patterns:
- Try-catch blocks wrap all invoke calls
- Errors are transformed to user-friendly messages
- Type-safe return values using generics

### API Error Handling
Standardized error handling across all API calls:
- Response status validation
- Descriptive error messages
- Proper error propagation

### Type Safety
All functions include proper TypeScript interfaces:
- Input parameter validation
- Return type specifications
- Error type handling

## Environment Configuration

### Development vs Production
- **API Keys**: Hardcoded for demo, should use env vars in production
- **Error Logging**: Console logging in development
- **Timeout Values**: Aggressive timeouts for development testing

### Future Enhancements
- Environment variable configuration
- Retry logic for API calls
- Caching layer for API responses
- Request/response interceptors
- Better error classification

### LLM Types (`llm-types.ts`)

**Purpose**: TypeScript type definitions for multi-provider LLM support with model configuration and metadata.

**Key Types**:
- **LLMProvider**: Union type of supported providers ('anthropic' | 'gemini' | 'openai')
- **AnthropicModel**: Claude model variants including opus-4, sonnet-4, and 3.7 versions
- **GeminiModel**: Google model variants including 2.5-pro and 2.5-flash
- **OpenAIModel**: OpenAI model variants (gpt-4o, gpt-4o-mini, gpt-4-turbo, o1)
- **LLMModel**: Discriminated union combining provider and model information
- **ModelTier**: Classification system ('fast' | 'balanced' | 'premium') for model capabilities

**Model Metadata**:
- **ModelInfo**: Comprehensive model information interface including:
  - Display name and model ID
  - Context window and max output tokens
  - Tool and vision support capabilities
  - Performance tier classification

**Helper Functions**:
- **getProviderDisplayName**: Returns human-readable provider name
- **getDefaultModel**: Returns default model for each provider

**Configuration Types**:
- **LLMConfiguration**: Active provider/model configuration with API key status
- **ApiKeyStatus**: Interface with camelCase fields (isSet, maskedKey)

### Semantic Colors (`semantic-colors.ts`)

**Purpose**: Theme-aware semantic color system providing consistent color management across light and dark themes.

**Key Features**:
- **Semantic Color Types**: Warning, info, success, and error color variants
- **Theme Integration**: Automatic light/dark theme color adaptation
- **CSS Variable Integration**: Uses CSS custom properties for dynamic theming
- **Hover State Generation**: Automatic hover color calculation

**Core Functions**:
- **getSemanticColor()**: Get theme-appropriate color for semantic type
- **getSemanticStyles()**: Generate CSS-in-JS styles for semantic colors
- **getSemanticHoverStyles()**: Generate hover state styles with automatic color mixing

**Semantic Types**:
Supports four semantic color types: warning, info, success, and error.

**Theme Support**:
- **Light Theme**: Professional, accessible colors for light backgrounds
- **Dark Theme**: High-contrast colors optimized for dark backgrounds
- **CSS Variables**: Integrates with CSS custom property system

**Usage Pattern**:
Use `getSemanticColor()` for individual colors or `getSemanticStyles()` for complete CSS-in-JS style objects.


### File Utilities (`file-utils.ts`)

**Purpose**: Comprehensive file handling utilities for file management features.

**Key Functions**:
- **formatFileSize**: Human-readable file size formatting (bytes to KB/MB/GB)
- **formatFileDate**: Consistent date formatting for file timestamps
- **getFileExtension**: Extract file extension from path or name
- **getFileTypeFromExtension**: Determine file category (image, document, data, etc.)
- **isImageFile**: Check if file is a supported image format
- **isTextFile**: Check if file can be displayed as text
- **getMimeType**: Determine MIME type from file extension
- **sanitizeFilePath**: Clean and validate file paths

**File Type Detection**:
- **Images**: PNG, JPG, JPEG, GIF, WebP, SVG, BMP, ICO
- **Documents**: PDF, MD, TXT, DOC, DOCX
- **Data**: JSON, CSV, TSV, XML, YAML
- **Code**: JS, TS, PY, RS, GO, JAVA, etc.

**Integration Points**:
- **File Preview**: Determines which viewer component to use
- **Resource Management**: File metadata extraction and display
- **File Attachments**: Validation and type detection
- **Google Drive Import**: File type mapping for exports

## Dependencies
- `@tauri-apps/api/core`: Tauri IPC communication
- `clsx`: Conditional className utility
- `tailwind-merge`: Tailwind class conflict resolution

## Integration Patterns
- **Authentication**: Login flow and status checking for route protection
- **Desk Management**: Load desks, manage desk-specific conversations
- **Message Handling**: Event-driven streaming architecture with real-time updates
- **Error Handling**: Comprehensive error classification and recovery
- **Utility Usage**: Conditional className merging with Tailwind conflict resolution