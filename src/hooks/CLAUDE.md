# Custom React Hooks

## Overview
Custom React hooks providing reusable stateful logic and behavior for the Open Luigi application.

## Directory Structure

```
hooks/
├── useAutoScroll.ts           # Smart auto-scrolling with user detection
├── useConversation.ts         # Conversation lifecycle management
├── useGestures.ts             # Gesture detection and handling
├── useKeyboardShortcuts.ts    # DEPRECATED - No longer used
├── useMagicOperation.ts       # Magic Operations hook for AI-powered automation
├── useMCPServers.ts          # MCP server data access and management hooks
├── useMessageStream.ts        # Event-driven message stream management
├── useActiveModel.ts          # Active LLM model state management
├── usePrompts.ts              # Prompt template loading and search
└── CLAUDE.md                  # This documentation
```

## Hook Modules

### useAutoScroll (`useAutoScroll.ts`)

**Purpose**: Smart auto-scrolling hook with user scroll detection for chat interfaces.

**Key Features**:
- **User Scroll Detection**: Detects when user manually scrolls to pause auto-scroll
- **Dual Scroll Methods**: `scrollToEnd()` for bottom, `scrollToLastMessage()` for message visibility
- **Message Targeting**: Uses `[data-message-id]` selectors to find and scroll to messages
- **Configurable Threshold**: Customizable distance from bottom to resume auto-scroll
- **Dependency Tracking**: Re-triggers scroll when specified dependencies change

**Hook Interface**:
Accepts dependency array for scroll triggers and optional configuration for threshold distance.

**Hook Returns**:
- **scrollRef**: RefObject to attach to scrollable container
- **isUserScrolling**: Boolean indicating if user is manually scrolling
- **scrollToEnd**: Function to scroll to absolute bottom of container
- **scrollToLastMessage**: Function to scroll to top of last message with padding

**Integration**: Used by ChatInterface with `scrollToLastMessage()` as primary method for optimal message visibility.

### useGestures (`useGestures.ts`)

**Purpose**: Multi-input gesture detection supporting 2-finger swipes, trackpad gestures, and wheel events with configurable sensitivity and debouncing.

**CRITICAL IMPLEMENTATION DETAILS**:
- **Debouncing is ESSENTIAL**: Without it, one trackpad swipe generates 10-20 wheel events, causing the app to skip through ALL desks
- **The 50ms timer**: Groups wheel events from a single gesture while allowing immediate re-swiping
- **DO NOT SIMPLIFY**: The current implementation may look complex but every part serves a critical purpose
- **Timer tuning**: 50ms is optimal - long enough to catch all events from one swipe, short enough for responsive feel

**How It Works**:
1. User swipes on trackpad → Browser fires MANY wheel events rapidly
2. First event with deltaX > threshold triggers desk switch and sets `isWheelGestureActive = true`
3. All subsequent events are ignored while `isWheelGestureActive` is true
4. After 150ms of no events, timer resets the flag for the next swipe
5. Result: ONE physical swipe = ONE desk switch

**Key Features**:
- **Multi-Input Support**: Touch events (2-finger) and trackpad wheel events
- **Debouncing Logic**: Prevents multiple triggers per gesture (NOT optional!)
- **Threshold Detection**: Minimum 50px horizontal movement to trigger
- **Direction Mapping**: deltaX > 0 → onSwipeRight, deltaX < 0 → onSwipeLeft

**Primary Use Case**: Desk navigation with left/right swipe gestures for workspace switching

**Integration**: Used by DeskContainer component for seamless desk navigation

**WARNING**: The debouncing mechanism is not "overengineering" - it's the core logic that makes gesture detection work properly. Removing it breaks the entire user experience.

### useKeyboardShortcuts (`useKeyboardShortcuts.ts`) - DEPRECATED

**Status**: No longer used - keyboard shortcuts for workspace navigation have been removed

**Previous Purpose**: Was used for global keyboard shortcut management for desk navigation with CMD key combinations

**Note**: File still exists but is unused and can be deleted. Workspace navigation now relies on:
- 2-finger swipe gestures (via useGestures hook)
- Dropdown selector in UI

### useMagicOperation (`useMagicOperation.ts`)

**Purpose**: React hook for executing Magic Operations with loading states, error handling, and success callbacks.

**Key Features**:
- **Loading State Management**: Tracks operation execution with `isLoading` flag
- **Error Handling**: Automatic error capture and user-friendly error messages
- **Success Callbacks**: Optional success/error callbacks for custom handling
- **Type Safety**: Full TypeScript support with `MagicOperationType` enum
- **Desk Context**: Automatic desk ID integration for context-aware operations

**Hook Interface**:
- Accepts MagicOperationType, deskId, and optional callbacks
- Returns execute function, loading state, error state, and clearError function
- Options include onSuccess and onError callbacks for custom handling

**Supported Operation Types**:
- **WorkspaceEnrich**: Workspace configuration with workflow starters, context keys, and system prompts
- **ConversationTitle**: Automatic conversation title generation
- **ConversationToPrompt**: Extract reusable prompts from conversation history
- **ConversationToComponents**: Extract workflow components from conversations
- **AnalyzeBugReport**: Generate structured bug reports from user feedback
- **PreviewAsDash**: Generate data-focused dashboards from tool execution results
- **DataExport**: Convert structured data to various formats (CSV, JSON, YAML, etc.)

**Common Usage Patterns**:
- Workspace enrichment during desk creation with MCP server capabilities
- Conversation title generation from message history
- Success callbacks update UI state directly
- Error callbacks integrate with global error handling

**Integration Points**:
- **DeskCreationModal**: System prompt generation during desk creation
- **Magic Operations Backend**: Direct integration with `execute_magic_operation` command
- **Error Context**: Automatic error propagation to global error handling
- **Loading States**: UI feedback during AI content generation

**Error Handling**:
- Automatic error classification and user-friendly messaging
- Optional error callbacks for custom error handling
- Error state management with manual clearing capability
- Integration with existing error handling infrastructure

### useMCPServers (`useMCPServers.ts`)

**Purpose**: Collection of specialized hooks providing focused access to MCP server data and actions from MCPServerContext.

**Hook Collection**:

#### `useMCPServers()`
- **Purpose**: Core hook providing direct access to MCPServerContext
- **Returns**: Complete context value including all methods and state
- **Usage**: For components requiring full MCP server management capabilities

#### `useMCPServerData(deskId: string)`
- **Purpose**: Data-focused hook providing server information and statistics for a specific desk
- **Returns**: Server lists, connection statuses, capabilities, and aggregated statistics
- **Usage**: For display components showing MCP server status and information
- **Real-Time Updates**: Automatically re-renders when context data changes

#### `useMCPServerStats(deskId: string)`
- **Purpose**: Statistics-focused hook providing aggregated counts and metrics
- **Returns**: Connected server count, total tool count, resource count, prompt count
- **Usage**: For components displaying summary statistics and overview information
- **Performance**: Optimized for frequent access to aggregated data

#### `useMCPServerActions()`
- **Purpose**: Action-focused hook providing server management operations
- **Returns**: Functions for server CRUD operations, connection management, and data loading
- **Usage**: For components that trigger server operations and state changes
- **Methods**: `loadDeskData`, `addServer`, `updateServer`, `deleteServer`, `connectServer`, `disconnectServer`

**Key Features**:
- **Context Abstraction**: Simplifies component access to MCPServerContext
- **Focused Data Access**: Each hook provides specific data slices for component needs
- **Type Safety**: Full TypeScript support with proper return type definitions
- **Real-Time Updates**: All hooks automatically reflect context state changes
- **Error Handling**: Graceful handling when context is unavailable

**Integration Patterns**:
- Data display components use useMCPServerData for server information
- Statistics components use useMCPServerStats for aggregated counts
- Action components use useMCPServerActions for server operations

**Usage Examples**:
- **MCPServerIndicators**: Uses `useMCPServerData` for real-time status display
- **MCPStatusIndicator**: Uses `useMCPServerStats` for aggregated statistics
- **MCPServerManager**: Uses `useMCPServers` for full context access

**Context Dependency**:
- **MCPServerContext**: All hooks depend on MCPServerContext being available in component tree
- **Error Handling**: Graceful fallback when context is not available
- **Provider Requirement**: Components using these hooks must be wrapped in MCPServerProvider

### useMessageStream (`useMessageStream.ts`)

**Purpose**: Unified hook for event-driven message stream management with real-time backend event integration and cancellation support.

**Key Features**:
- **Event-Driven Architecture**: Listens to backend Tauri events for real-time updates
- **Unified Stream Management**: Consolidates all message types in a single stream
- **Backend Integration**: Initiates LLM interactions via `execute_llm_interaction` command
- **Cancellation Support**: User-initiated cancellation of active interactions
- **Automatic Event Handling**: Maps backend events to stream items transparently
- **State Synchronization**: Maintains consistent UI state with backend events

**Hook Returns**:
- stream: Current MessageStream state with all items
- sendMessage: Function to send user messages and initiate LLM interaction
- loadConversation: Function to load historical messages
- clearStream: Function to reset stream state
- retryFailedItem: Function to retry failed messages
- cancelInteraction: Function to cancel active LLM interaction
- error: Current error state
- isLoading: Loading indicator
- getStreamStats: Stream statistics for debugging
- getItemsByType: Filtered stream items by type

**Event Listeners**:
- **llm-content-received**: Updates assistant messages with streaming content
- **llm-thoughts-received**: Updates assistant thoughts separately
- **tool-execution-started**: Creates tool execution items
- **tool-execution-completed**: Updates tool results and timing
- **interaction-complete**: Finalizes interaction state
- **interaction-error**: Handles errors with proper classification
- **interaction-cancelled**: Handles user-initiated cancellation with proper cleanup

**Stream Operations**:
- **sendMessage**: Creates user message and initiates backend interaction (marks message as failed on error)
  - Builds conversation history via `buildConversationHistory()` which only includes user/assistant messages, not tool executions
- **loadConversation**: Loads historical messages into stream including tool executions
- **clearStream**: Resets stream state for new conversations
- **cancelInteraction**: Cancels active interaction and updates stream state

**Cancellation Behavior**:
- **Graceful Shutdown**: Marks streaming assistant messages as completed
- **System Message**: Adds "User cancelled interaction" system message
- **State Cleanup**: Sets loading state to false and updates UI
- **Error Handling**: Ignores cancellation errors (interaction may have already completed)

**Integration Points**:
- **MessageStreamManager**: Core state management instance
- **Backend Events**: Tauri event system for real-time updates
- **ChatInterface**: Primary consumer for chat UI with stop button integration
- **Database**: Loads historical messages and saves new ones
- **Cancellation**: Integrates with backend InteractionState for cancellation

**Migration from Legacy**:
- Complete replacement for previous message handling approaches
- No more synchronous message handling
- All LLM interactions are event-driven
- Tool executions handled automatically
- User-initiated cancellation supported

### useConversation (`useConversation.ts`)

**Purpose**: Conversation lifecycle management with CRUD operations, desk-aware creation, and enhanced error handling.

**Key Features**:
- **Conversation CRUD Operations**: Create, read, update conversation metadata
- **Desk-Aware Creation**: Conversations automatically associated with specific desks
- **Title Management**: Dynamic conversation title updates with optimistic UI updates
- **Loading State Management**: Separate loading states for different operations
- **Enhanced Error Handling**: Structured error classification and propagation
- **Real-Time Data Updates**: Local state synchronization with backend changes

**Conversation Properties**:
- id: Unique conversation identifier
- title: Conversation display title
- deskId: Associated desk identifier
- createdAt: Creation timestamp
- messageCount: Number of messages in conversation

**Hook Returns**:
- conversation: Current conversation object or null
- createConversation: Creates new conversation for specified desk
- loadConversation: Loads conversation metadata by ID
- updateTitle: Updates conversation title with optimistic updates
- isCreating: Loading state for creation operations
- isLoading: Loading state for data fetching

**Key Operations**:
- **createConversation**: Creates new conversation for specific desk and returns ID for immediate use
- **loadConversation**: Loads conversation metadata by ID with error handling
- **updateTitle**: Updates conversation title with optimistic local state updates

**State Management Features**:
- **Dual Loading States**: Separate `isCreating` and `isLoading` flags for different operations
- **Local State Sync**: Automatic local state updates after successful operations
- **Error Classification**: Uses `classifyError` for consistent error handling patterns
- **Optimistic Updates**: Title updates applied locally before backend confirmation

**Integration Points**:
- **ChatInterface**: Primary consumer for conversation creation and management
- **ConversationList**: Uses conversation data for display and navigation
- **API Layer**: Integrates with `createConversationForDesk` and Tauri commands
- **Error System**: Seamless integration with global error handling patterns

**Error Handling Strategy**:
- Enhanced error objects with `type` classification
- User-friendly error messages for different failure scenarios
- Graceful state cleanup on operation failures
- Consistent error propagation to parent components

### useActiveModel (`useActiveModel.ts`)

**Purpose**: Manages active LLM model state with provider-aware model availability, API key validation, and model metadata.

**Key Features**:
- **Active Model State**: Tracks currently selected LLM model with persistence
- **Available Models**: Computes models with configured API keys only
- **Model Metadata**: Provides ModelInfo map with capabilities and tier information
- **Provider Switching**: Supports seamless switching between providers
- **Settings Integration**: Synchronizes with backend settings for model persistence

**Hook Returns**:
- activeModel: Currently selected LLM model or null
- setActiveModel: Function to change active model with backend persistence
- availableModels: Array of models with configured API keys
- modelInfo: Map of model metadata including capabilities and tiers
- isLoading: Loading state for async operations
- error: Error state with user-friendly messages

**Model Availability Logic**:
- Fetches API key status for all providers
- Filters models to show only those with configured keys
- Updates automatically when API keys are added/removed
- Provides empty state when no models available

**Model Metadata**:
- Display names for UI presentation
- Context window sizes for user information
- Tool and vision support indicators
- Performance tier badges (fast/balanced/premium)

**Integration Points**:
- **ChatInterface**: Uses activeModel for LLM interactions
- **ModelDropdown**: Displays available models with metadata
- **Settings Commands**: get_active_model, set_active_model
- **API Key Status**: Validates model availability

**State Management**:
- Local state for immediate UI updates
- Backend persistence via settings
- Optimistic updates with error rollback
- Loading states during async operations

**Primary Usage**:
- ChatInterface uses activeModel for LLM provider selection
- ModelDropdown consumes all hook values for UI display
- Settings synchronization happens automatically on model changes

### usePrompts (`usePrompts.ts`)

**Purpose**: Manages prompt template loading and search functionality for desk-specific prompts.

**Key Features**:
- **Automatic Loading**: Fetches prompts on mount and desk change
- **Search Functionality**: Real-time filtering by title or content
- **Error Integration**: Uses ErrorContext for consistent error handling
- **Refresh Capability**: Manual refresh function for data updates
- **Loading States**: Tracks loading status for UI feedback

**Hook Returns**:
- prompts: Array of prompt templates for current desk
- isLoading: Loading state indicator
- error: Error message if loading fails
- searchPrompts: Function to filter prompts by query
- refreshPrompts: Function to reload prompt data

**Search Logic**:
- Case-insensitive search across title and content
- Returns full list when query is empty
- Filters in-memory for instant results

**Integration Points**:
- **StreamChatInput**: Uses for slash command prompt selection
- **PromptsScreen**: Uses for prompt management interface
- **API Layer**: Calls getPromptsForDesk for data fetching
- **ErrorContext**: Propagates errors to global handler

**Primary Usage**:
- StreamChatInput uses prompts and searchPrompts for slash commands
- PromptsScreen uses all values for CRUD interface
- Auto-refreshes when desk changes

## Hook Development Guidelines

### Performance Best Practices
- Use useMemo and useCallback for expensive operations
- Implement proper cleanup in useEffect return functions
- Avoid creating objects/functions in render cycles

### API Design Principles
- Simple, intuitive interfaces
- Sensible defaults with override options
- Consistent naming conventions
- Comprehensive TypeScript types

### useFileDrop (`useFileDrop.ts`)

**Purpose**: Global file drag-and-drop handling with multi-component support.

**Key Features**:
- **System-Wide Drop Detection**: Captures file drops anywhere in the application
- **Multi-Handler Support**: Multiple components can subscribe to drop events
- **Visual Feedback**: Global drag state for UI feedback
- **Tauri Integration**: Uses Tauri's webview drag-drop events
- **File Filtering**: Optional file type filtering per handler

**Hook Interface**:
Accepts onDrop callback for file handling and optional configuration for enabled state and accepted file types.

**Hook Returns**:
- **isDragging**: Boolean indicating if files are being dragged over window
- **dragCounter**: Number of active drag operations

**Technical Implementation**:
- **Global Event Listener**: Single window-level listener for all drag events
- **Subscriber Pattern**: Components register/unregister handlers dynamically
- **Event Multiplexing**: Distributes drop events to all registered handlers
- **State Synchronization**: Shared drag state across all subscribers

**Integration Points**:
- **StreamChatInput**: Accepts file drops for attachments
- **FilePreviewPanel**: Opens preview when files are dropped
- **MainLayout**: Shows drop zone overlay when dragging

**Performance Considerations**:
- Single global listener reduces event handler overhead
- Automatic cleanup on component unmount
- Debounced drag state updates

## Dependencies

### Core Dependencies
- `react`: ^18.3.1 - React hooks API
- `typescript`: ~5.6.2 - Type safety

### Development Dependencies
- `@testing-library/react-hooks`: Hook testing utilities
- `vitest`: Test runner and mocking
- `@types/react`: TypeScript definitions

### Browser APIs Used
- **Touch Events**: TouchEvent, Touch interface
- **Wheel Events**: WheelEvent for trackpad detection
- **Timers**: setTimeout, clearTimeout for debouncing
- **Event Listeners**: addEventListener, removeEventListener