# Chat Components

## Overview
Event-driven chat components implementing a unified message stream architecture for real-time LLM interactions with tool execution support.

## Component Architecture

### Core Components

#### ChatInterface (`ChatInterface.tsx`)

**Purpose**: Main chat container orchestrating message streams, user input, and conversation management.

**Key Features**:
- **Event-Driven Messaging**: Uses `useMessageStream` hook for unified stream management
- **Conversation Lifecycle**: Creates and manages conversations with desk association
- **Smart Auto-Scrolling**: Uses `useAutoScroll` hook with user scroll detection
- **Title Management**: Auto-generates conversation titles from first message
- **Error Handling**: Comprehensive error display with recovery guidance
- **Real-Time Updates**: Listens to conversation-updated events for metadata synchronization
- **Enhanced Header**: Displays conversation metadata including creation date and message count
- **Component Generation**: ComponentGen button for UI component extraction
- **Help Desk Resources**: Auto-includes Help Desk documentation as full resource objects with deduplication via useMemo
- **Centered Content Layout**: Uses max-w-5xl mx-auto for consistent content width across all screens

**Integration Points**:
- **MessageStream**: Displays the unified message stream
- **StreamChatInput**: Handles user message input
- **useMessageStream**: Core hook for event-driven messaging
- **useConversation**: Manages conversation metadata
- **useAutoScroll**: Smart scrolling with user interaction detection
**Layout Structure**:
- **Header**: Border-bottom with max-w-5xl mx-auto px-8 py-4 content area
- **Messages Area**: Scrollable flex-1 with max-w-5xl mx-auto px-8 py-4 container
- **Input Area**: Border-top with max-w-5xl mx-auto px-8 py-4 for consistent alignment

#### MessageStream (`MessageStream.tsx`)

**Purpose**: Renders the unified message stream with support for all item types.

**Key Features**:
- **Dynamic Item Rendering**: Maps stream items to appropriate components using StreamItem wrapper
- **Message Filtering**: Hides empty assistant messages that only contain tool calls
- **Real-Time Updates**: Reacts to stream changes from backend events
- **Type-Safe Rendering**: Uses discriminated unions for item type safety
- **Performance Monitoring**: Includes MessageStreamStats component for debugging
- **Empty/Loading States**: Proper handling of empty streams and loading states
- **Configurable Behavior**: Supports auto-scroll and retry callbacks

**Stream Item Mapping**:
- `user` → `UserStreamItem`
- `assistant` → `AssistantStreamItem`
- `tool_execution` → `ToolExecutionStreamItem`
- `system` → `SystemStreamItem`

**Specialized Variants**:
- **UserMessageStream**: Filtered view showing only user messages
- **ToolExecutionStream**: Filtered view showing only tool executions

#### StreamChatInput (`StreamChatInput.tsx`)

**Purpose**: Primary user input component for sending messages in the event-driven architecture.

**Key Features**:
- **Stream-Aware Input**: Integrates with message stream state
- **Loading State Management**: Disables during message sending
- **Keyboard Handling**: Enter to send, Shift+Enter for newlines
- **Auto-Focus**: Maintains focus for seamless typing
- **Model Integration**: Receives activeModel prop for context-aware messaging
- **Sole Input Component**: Replaces previous MessageInput component
- **Slash Commands**: Type `/` to trigger prompt selection interface
- **Prompt Integration**: Active prompt tracking with parameter substitution
- **Contextual Hints**: Dynamic hints guide users through prompt workflows
- **Workflow Extraction**: Convert conversations to reusable prompts via MagicButton integration
- **PromptEditorModal Integration**: Save extracted workflows as desk prompts
- **File Attachment**: Native file picker via Tauri dialog
- **ResourceChipContainer**: Display attached files as compact chips above input

**Props Interface**:
- **stream**: Message stream state from useMessageStream hook
- **onSendMessage**: Callback for sending user messages with optional resource context
- **onCancelInteraction**: Optional callback for cancelling active interactions
- **deskId**: Current desk identifier
- **conversationId**: Optional conversation ID for workflow extraction context
- **disabled**: Disable input during operations
- **placeholder**: Custom placeholder text
- **contextFiles**: Array of attached files and resources
- **helpDeskResourceIds**: Array of auto-included Help Desk documentation resource IDs

**Integration Points**:
- **MagicButton**: Triggers ConversationToPrompt magic operation
- **PromptEditorModal**: Displays and saves generated workflow prompts with structured metadata
- **useMagicOperation**: Hook for executing workflow extraction with GeneratedPrompt type
- **usePrompts**: Hook for prompt template management
- **GoogleDriveImport**: Modal for importing files from Google Drive

### Google Drive Integration (`GoogleDriveImport.tsx`)

**Purpose**: MCP-powered Google Drive file import with search and browse capabilities.

**Key Features**:
- **MCP Server Integration**: Uses desk-specific MCP servers for Drive access
- **File Search**: Search Drive files by name with real-time results
- **Recent Files**: Browse recently modified files
- **Smart Export**: Automatic format selection for Google Workspace files
  - Google Docs → DOCX/PDF
  - Google Sheets → XLSX/CSV  
  - Google Slides → PPTX/PDF
- **File Metadata**: Shows file type, size, modified date, owner
- **Import Workflow**: Complete flow from selection to resource creation

**Technical Implementation**:
- **MCP Tool Calls**: Uses gdrive_search and gdrive_export tools
- **Resource Creation**: Converts imported files to chat resources
- **Error Handling**: Comprehensive error states for network/permission issues
- **Loading States**: Skeleton loaders during search and import

**Props Interface**:
- **isOpen**: Modal visibility state
- **onClose**: Callback for closing modal
- **onImport**: Callback with imported file resource
- **deskId**: Current desk for MCP server selection

**Integration Flow**:
1. User opens import modal from StreamChatInput
2. Modal checks for available Google Drive MCP server
3. User searches or browses Drive files
4. Selection triggers export with appropriate format
5. File downloaded and converted to resource
6. Resource attached to chat input

### Model Selection Components

#### ModelDropdown (`ModelDropdown.tsx`)

**Purpose**: Provider-aware model selection dropdown with tier badges and availability indicators.

**Key Features**:
- **Provider Grouping**: Models organized by provider (Anthropic, Gemini)
- **Tier Badges**: Visual indicators for model performance tiers (Fast, Balanced, Premium)
- **Real-time Switching**: Immediate model changes during conversations
- **Availability Checking**: Shows only models with configured API keys
- **Compact Design**: Minimal UI footprint in chat interface

**Props Interface**:
- **activeModel**: Currently selected LLM model
- **availableModels**: List of models with configured API keys
- **modelInfo**: Map of model metadata including capabilities
- **onModelChange**: Callback for model selection changes
- **disabled**: Disable during active operations

**Visual Features**:
- Provider sections with clear separation
- Hover states for better interactivity
- Tier-based color coding (green=fast, blue=balanced, purple=premium)
- Keyboard navigation support

#### PromptSelector (`PromptSelector.tsx`)

**Purpose**: Slash command interface for selecting prompt templates during chat input.

**Key Features**:
- **Keyboard Navigation**: Arrow keys navigate, Tab/Enter selects prompts
- **Search Filtering**: Real-time filtering as user types after slash
- **Visual Feedback**: Highlighted selection with smooth scrolling
- **Auto-Dismiss**: Closes on selection or Escape key
- **Position Awareness**: Ensures selected item is visible in viewport

**Integration**:
- Triggered by typing `/` in StreamChatInput
- Receives filtered prompts from usePrompts hook
- Returns selected prompt for parameter substitution

#### PromptSuggestions (`PromptSuggestions.tsx`)

**Purpose**: Displays contextual prompt suggestions for new conversations with workspace-specific workflow starters.

**Key Features**:
- **Dual-Section Display**: Two distinct sections for different suggestion types:
  - **Workflow Starters**: Workspace-specific actionable prompts from mcp_config
  - **Conversation Starters**: Generic discovery prompts
- **Workspace Integration**: Retrieves workflowStarters from desk's mcp_config field
- **Staggered Animation**: Sequential fade-in with configurable delays:
  - Conversation starters appear first (0-600ms delays)
  - Workflow starters appear second (1200-2100ms delays)
- **Quick Actions**: One-click prompt selection to start conversations
- **Auto-Hide**: Disappears once conversation has messages

**Props Interface**:
- **onSelectPrompt**: Callback for prompt selection
- **isVisible**: Controls visibility based on conversation state
- **workflowStarters**: Optional array of workspace-specific prompts from mcp_config
- **conversationStarters**: Optional array of discovery prompts from mcp_config

**Display Sections**:
- **Workflow Starters**: 5 workspace-specific actionable prompts
- **Conversation Starters**: 3 generic prompts for tool discovery

**Animation Details**:
- Smooth opacity and translateY transitions
- Conversation starters: 300ms base + 150ms per item delay
- Workflow starters: 1500ms base + 150ms per item delay
- Duration: 1000ms ease-out for all animations

**Integration**:
- Displayed in ChatInterface above the input area
- Retrieves workflowStarters from desk mcp_config via useMemo
- Works with StreamChatInput for prompt execution
- Triggers onSelectPrompt callback when clicked

#### ChatHints (`ChatHints.tsx`)

**Purpose**: Contextual guidance system for chat input interactions with cycling animations.

**Key Features**:
- **Dynamic Messaging**: Context-aware hints based on input state
- **Cycling Hints**: Multiple hints rotate every 3 seconds for empty input state
- **Prompt Guidance**: Instructions for slash commands and navigation
- **Resource Hint**: New hint for browsing resources with `:` command
- **Parameter Hints**: Tab navigation guidance for prompt parameters
- **Smooth Animations**: Slide transitions between cycling hints
- **Special Character Emphasis**: Bold formatting for `/` and `:` characters
- **Auto-Hide**: Disappears during loading or regular typing
- **Fixed Height Container**: Prevents layout jumping with consistent height reservation

**Hint Types**:
- Empty input (cycling): 
  - "Type / to use a prompt to initiate a workflow"
  - "Type : to browse and attach resources"
- Prompt selector active: "Use arrow keys or type to find the prompt. Hit Tab to select it."
- Active prompt: "Use Tab to jump to the next parameter."

**Animation System**:
- 3-second interval for hint cycling
- Slide-down animation for incoming hints
- Slide-out-down animation for outgoing hints
- Smooth 300ms transitions between hints

### Visual Design System

**Purpose**: Minimal, clean design emphasizing content readability and visual hierarchy.

**Key Principles**:
- **No Background Colors**: Clean, minimal interface without colored backgrounds
- **Compact Spacing**: Reduced vertical spacing (mb-3 instead of mb-4) for denser information display
- **Typography Scale**: Default text-sm size with proportionally smaller headings
- **Minimal Chrome**: Status indicators hidden for completed messages, reduced visual noise
- **Content Focus**: Emphasis on message content over decorations
- **Hover Interactions**: Copy button appears on hover with smooth transitions

**Spacing System**:
- **Headings**: Smaller margins (mb-3 for h1, mb-2 for h2/h3)
- **Paragraphs**: Consistent mb-3 spacing with last:mb-0
- **Lists**: Compact spacing with space-y-1 between items
- **Components**: Minimal padding with focus on content density

### Stream Item Components

#### UserStreamItem (`UserStreamItem.tsx`)

**Purpose**: Renders user messages in the stream with status indicators.

**Key Features**:
- **Status Display**: Shows sending/completed/error states with visual indicators
- **User Attribution**: Clear visual distinction for user messages
- **Error Handling**: Displays send failures with retry options
- **Markdown Support**: Renders formatted user content
- **Minimal Chrome**: Clean design with reduced visual elements

#### AssistantStreamItem (`AssistantStreamItem.tsx`)

**Purpose**: Renders Claude's responses with streaming support and thoughts display.

**Key Features**:
- **Streaming Content**: Real-time content updates during generation
- **Thoughts Display**: Expandable thoughts section for Claude's reasoning
- **Copy Button**: Absolutely positioned with hover visibility and state reset
- **Code Highlighting**: Syntax highlighting via Shiki-based CodeBlock component
- **Markdown Rendering**: Full GFM support with refined typography (font-semibold for h1/h2, font-medium for h3)
- **Minimal Chrome**: No status indicators for completed messages, clean design

#### ToolExecutionStreamItem (`ToolExecutionStreamItem.tsx`)

**Purpose**: Renders tool execution events with parameters and results.

**Key Features**:
- **Execution Display**: Shows tool name with icon and parameters in compact text-xs size
- **Result Rendering**: Expandable JSON view with ultra-compact text-[10px] and break-all wrapping
- **Minimal Borders**: Uses subtle border-muted/* classes instead of colored borders
- **Error Handling**: Shows tool failures with detailed error messages
- **Timing Information**: Displays execution duration in milliseconds
- **Status Animation**: Loading spinner during execution
- **Collapsible Details**: Click to expand/collapse parameter and result views

#### SystemStreamItem (`SystemStreamItem.tsx`)

**Purpose**: Renders system messages and interaction metadata.

**Key Features**:
- **Aligned Layout**: Uses spacers to align with message layout instead of centered design
- **Header Format**: Shows "System Message" label with level badge
- **Severity Levels**: Info, warning, error message types with color coding
- **Icon Display**: Appropriate icons for each severity level
- **Visual Distinction**: Border-left styling with level-specific colors
- **Contextual Information**: Provides interaction context and metadata


#### StreamItem (`StreamItem.tsx`)

**Purpose**: Unified stream item renderer that delegates to specialized components based on item type.

**Key Features**:
- **Type-Based Delegation**: Uses type guards to render appropriate component
- **Consistent Wrapper**: Provides unified error boundaries and layout
- **Fallback Handling**: Graceful handling of unknown item types
- **Performance**: Memoized to prevent unnecessary re-renders

### Resource Management Components

#### ResourceChip (`ResourceChip.tsx`)

**Purpose**: Compact file reference display with intelligent type detection and truncation.

**Key Features**:
- **Smart File Icons**: Type-specific icons based on file extension (image, code, JSON, archive, audio, etc.)
- **Intelligent Truncation**: Preserves file extension while truncating basename
- **Include/Exclude Toggle**: Eye/EyeOff icons for context inclusion control
- **Minimal Design**: Transparent background with subtle borders
- **Hover States**: Visual feedback on interaction

**Props Interface**:
- `file: ContextFile` - File reference with metadata
- `onRemove: (fileId: string) => void` - Remove handler
- `onToggle?: (fileId: string) => void` - Include/exclude toggle
- `className?: string` - Additional styling

#### ResourceChipContainer (`ResourceChipContainer.tsx`)

**Purpose**: Container for multiple resource chips with adaptive display modes.

**Key Features**:
- **Compact View**: Shows "X files attached (Y included)" for 3+ files with tooltip listing all files
- **Individual Chips**: Displays separate chips for fewer than 3 files
- **Tooltip Actions**: Include/exclude toggle and remove buttons within tooltip
- **Max Height**: Configurable container height (default 120px)
- **Threshold**: Configurable file count threshold for compact display (default 3)

#### ResourceSelector (`ResourceSelector.tsx`)

**Purpose**: Modal for browsing and adding files from the global resource pool.

**Key Features**:
- **File Picker Integration**: Uses Tauri dialog for native file selection
- **Deduplication**: SHA256 path hashing prevents duplicates
- **Recent Resources**: Shows recently used files
- **Type Filtering**: Filter by file type

### Utility Components

#### StreamItemStatusIndicator (`Included in stream item components`)

**Purpose**: Visual status indicator for all stream items.

**Key Features**:
- **Status Icons**: Different icons for sending, loading, streaming, completed, error
- **Color Coding**: Status-appropriate colors (green for completed, red for error)
- **Animation**: Pulsing animation for loading/streaming states
- **Accessibility**: Proper ARIA labels for status

#### StreamItemTimestamp (`Included in stream item components`)

**Purpose**: Consistent timestamp display across all stream items.

**Key Features**:
- **Relative Time**: Shows "just now", "2 minutes ago", etc.
- **Hover Detail**: Full timestamp on hover
- **Consistent Formatting**: Unified time display format
- **Muted Styling**: Non-intrusive timestamp display

#### MessageStreamStats (`Part of MessageStream.tsx`)

**Purpose**: Performance monitoring component for debugging.

**Key Features**:
- **Item Counts**: Shows count by type (user, assistant, tool, system)
- **Stream Metadata**: Displays conversation ID and desk ID
- **Loading State**: Shows current loading status
- **Development Only**: Only renders in development mode

## Event Flow

1. **User Input**: StreamChatInput captures user message
2. **Stream Update**: User message added to stream with "sending" status
3. **Backend Call**: `execute_llm_interaction` initiates event-driven flow with conversation history (user/assistant messages only, no tool context)
4. **Event Reception**: Backend emits events via Tauri event system
5. **Stream Updates**: MessageStreamManager maps events to stream items
6. **UI Rendering**: MessageStream renders updated items in real-time

**Note**: Tool execution context exists only within active interactions. Between interactions, only synthesized assistant responses are preserved.

## Backend Events

The chat components respond to these backend events:

- **llm-content-received**: Updates assistant message content
- **llm-thoughts-received**: Updates assistant reasoning
- **tool-execution-started**: Creates tool execution items
- **tool-execution-completed**: Updates tool results
- **interaction-complete**: Finalizes interaction state
- **interaction-error**: Handles and displays errors

## Architecture Highlights

### Event-Driven Design
- **Real-time Updates**: All UI changes driven by backend events
- **No Polling**: Direct event listeners for immediate updates
- **Status Tracking**: Every stream item has built-in status with visual indicators
- **Tool Integration**: Automatic tool execution display with results

### Unified Stream Architecture
- **Single Stream**: All message types in one coherent flow
- **Type Safety**: Discriminated unions for stream items with type guards
- **Progressive Enhancement**: Items update as events arrive
- **Memory Efficient**: Optimized for large conversations
- **Component Delegation**: StreamItem delegates to specialized renderers

### Visual Status System
- **Status States**: sending, loading, streaming, completed, error
- **Visual Feedback**: Icons, colors, and animations for each state
- **Consistent Display**: StreamItemStatusIndicator used across all items
- **User Feedback**: Clear indication of system state at all times

## Testing Strategy

### Component Testing
- Mock `useMessageStream` for isolated testing
- Test all stream item types and states
- Verify event handling and updates
- Test error scenarios and recovery

### Integration Testing
- Test complete message flow
- Verify backend event handling
- Test tool execution display
- Validate error propagation

## Performance Considerations

- **Virtual Scrolling**: Future optimization for long conversations
- **Memoization**: Stream items memoized to prevent re-renders
- **Event Debouncing**: Managed by MessageStreamManager
- **Lazy Loading**: Historical messages loaded on demand