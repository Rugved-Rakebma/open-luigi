# Layout Components

## Purpose
Manages the main application layout including sidebar navigation, user profile, screen-based navigation, and overall app structure.

## Components

### DeskContainer (`DeskContainer.tsx`)

**Purpose**: Top-level container managing tab-based MainLayout instances with gesture navigation support.

**Key Features**:
- **Tab-Based Architecture**: Each desk renders its own MainLayout instance
- **Opacity Transitions**: Smooth desk switching using opacity/pointer-events
- **Gesture Navigation**: 2-finger swipe support via useGestures hook
- **Desk Creation Overlay**: Full-screen overlay for creating new desks
- **Performance Optimization**: Only adds transitions after initial render

**Props Interface**: Accepts onLogout callback for authentication management.

**Implementation Pattern**:
- Maps over all desks creating MainLayout instances
- Uses opacity and pointer-events for tab switching
- Active desk has opacity-100 and z-10
- Inactive desks have opacity-0 and z-0
- Prevents animation flicker on initial load

### DeskSelector (`DeskSelector.tsx`)

**Purpose**: Dropdown-based desk selection component integrated into the sidebar.

**Key Features**:
- **Dropdown Interface**: Click to reveal desk list
- **MCP Stats Display**: Shows connected server count per desk
- **Current Desk Display**: Shows active desk name and category
- **Click-Outside Handling**: Auto-closes dropdown when clicking elsewhere
- **Visual Indicators**: Online status dots for connected servers

**Props Interface**: Accepts currentDesk object and onDeskChange callback (onCreateDesk removed, now handled by NormalNavigation).

**MCP Integration**:
- Uses `useMCPServerStats` for current desk stats
- Pre-computes stats for all desks to avoid hooks in render
- Displays connection status with visual indicators

### MainLayout (`MainLayout.tsx`)

**Purpose**: Isolated per-desk layout container with complete UI state management for proper tabbed interface behavior.

**Key Features**:
- **Per-Desk State Isolation**: Each MainLayout instance maintains its own complete UI state
- **Default Screen Logic**: ChatsScreen for regular desks, ChatInterface for Help Desk
- **Help Desk Detection**: Checks if desk name is "Help Desk" and sets initial screen to 'chat'
- **Help Desk Special Behavior**: Opens directly to chat interface, ready for immediate questions
- **Screen-based Navigation**: 7 distinct screens with state preservation per desk (includes settings)
- **No Auto-Selection**: Users start with clean conversation list (except Help Desk)
- **Proper Tabbed Behavior**: Each desk tab maintains isolated state when switching
- **Handles New Chat Creation**: Creates conversations and switches to chat interface
- **Inline Settings Screen**: Settings can be rendered as a screen within MainLayout
- **Debounced Chat Creation**: Prevents duplicate conversations with `isCreatingRef` guard

**Props Interface**: Accepts deskId for context, optional callbacks for desk changes, settings, desk creation, and logout actions.

**Navigation Screens**: Supports chat, configure, chats, prompts, resources, servers, and settings screens.

**State Management** (Updated):
- `currentConversationId`: Currently active conversation (LOCAL per desk)
- `sidebarCollapsed`: Sidebar visibility state (LOCAL per desk)  
- `currentScreen`: Active navigation screen (LOCAL per desk, defaults to 'chats')
- **State Isolation**: No shared state between desk instances - each is completely independent
- **Authentication Dependency**: Waits for AuthContext.isAuthenticated before initialization
- **Delete Behavior**: When current conversation is deleted, automatically switches to 'chats' screen

**Default Behavior** (New):
- **Default Screen**: 'chats' (ChatsScreen) for regular desks, 'chat' for Help Desk
- **Default Conversation**: null (no conversation pre-selected)
- **User Flow**: Desk switch → ChatsScreen → User selects conversation → ChatInterface
- **Help Desk Flow**: Opens directly to ChatInterface, bypassing conversation list
- **No Auto-Restore**: No automatic conversation selection, users start with clean list

**Screen Rendering Pattern**:
- Uses `renderMainContent()` method with switch statement
- Each screen receives appropriate props (e.g., deskId)
- Smooth transitions between screens
- State preservation when switching screens per desk
- Help Desk redirects to chats if Configure screen is accessed

**Layout Structure**: Two-column layout with 280px sidebar containing logo, desk selector, navigation, chat list, and user profile. Main content area dynamically displays selected screen (chat interface, chats manager, prompts, resources, MCP servers, or settings).

**Main Content Styling**:
- Background: `bg-muted/10` for subtle contrast
- No longer uses border styling

### Sidebar (`Sidebar.tsx`)

**Purpose**: Simplified navigation container that delegates to specialized navigation components based on current screen.

**Key Features**:
- Collapsible design (280px ↔ 64px)
- App logo in header with toggle button
- Clean component delegation pattern
- Context-aware navigation switching
- Simplified architecture with extracted components

**Architecture Pattern**:
- **Delegation Model**: Sidebar acts as a container, delegating navigation logic to specialized components
- **Normal Mode**: Uses NormalNavigation component for standard screens
- **Settings Mode**: Uses SettingsNavigation component when on settings screen
- **User Section**: Uses UserMenu component for account actions

**Props Interface**: Accepts deskId, isHelpDesk flag, collapsed state, toggle handlers, conversation management callbacks, screen navigation, current state indicators, and optional action handlers for desk operations and authentication.

**Component Delegation**:
- Switches between NormalNavigation and SettingsNavigation based on currentScreen
- Maintains conversation state and deletion dialog
- Handles conversation loading and event listeners

### NormalNavigation (`NormalNavigation.tsx`)

**Purpose**: Standard navigation component containing desk selector, screen navigation, and conversation list.

**Key Features**:
- **Desk Management**: Integrated DeskSelector with "Add Workspace" button
- **Screen Navigation**: Chats, Prompts, Resources sections
- **Recent Chats**: Scrollable conversation list with hover actions and smart date formatting
- **Server Status Line**: MCP server connection display at bottom
- **New Chat Button**: Primary color button with Plus icon in rounded container
- **Smart Date Formatting**: Shows relative times ("Just now", "2 hours ago", "Yesterday") for recent conversations

**Props Interface**:
- Accepts deskId, isHelpDesk flag, collapsed state, current screen, conversation data
- Navigation callbacks for screens, conversations, and desk operations
- Hover state management for conversation actions
- Configure button hidden when isHelpDesk is true

**Layout Structure**:
- **Top Section**: Desk selector and Add Desk button (expanded only)
- **Navigation Sections**: Main screen navigation buttons
- **Middle Section**: Recent chats list (expanded only)
- **Bottom Section**: Server connection status

**Server Status Line Integration**:
- Shows connected MCP servers with status pills
- Displays tool count for connected servers
- "Add Connections" CTA when no servers configured

### SettingsNavigation (`SettingsNavigation.tsx`)

**Purpose**: Settings-specific navigation component with section links and contact information.

**Key Features**:
- **Section Navigation**: Quick links to settings sections
- **Smooth Scrolling**: Navigate to specific settings sections
- **Contact Section**: Support email with copy functionality
- **Collapsed Behavior**: Completely hidden when sidebar is collapsed

**Sections**:
- Application Updates
- Appearance settings
- API Keys configuration
- Credentials Vault
- OAuth Settings
- Contact Us with support email

### UserMenu (`UserMenu.tsx`)

**Purpose**: Extensible user menu component replacing UserProfile with enhanced interaction model.

**Key Features**:
- **Extensible Architecture**: UserMenuItem interface for easy menu expansion
- **Animated Interactions**: Hover reveals additional menu options
- **Context-Aware Display**: Shows active item based on current screen
- **Responsive Design**: Different layouts for collapsed/expanded states

**UserMenuItem Interface**:
- id: Unique identifier
- icon: React node for visual representation
- label: Display text
- subtext: Optional secondary text
- action: Optional callback for actions like logout
- screen: Optional navigation target
- showInCollapsed: Visibility in collapsed state

**Display Behavior**:
- **Default**: Shows user account info
- **Settings Active**: Shows settings icon when on settings screen
- **Hover Expanded**: Reveals other menu items horizontally
- **Hover Collapsed**: Shows menu items vertically above

**Animation Details**:
- Framer Motion for smooth transitions
- Staggered animation for menu items
- Different animation patterns for collapsed/expanded states

### UserProfile (`UserProfile.tsx`) - DEPRECATED

**Status**: Replaced by UserMenu component
**Migration**: All functionality moved to UserMenu with enhanced extensibility

### Settings (`Settings.tsx`)

**Purpose**: Inline settings screen for application configuration.

**Key Features**:
- Rendered as a screen within MainLayout using ScreenHeader component
- Compact inline design with dotted separators and right-aligned action buttons
- Visual API key status indicators (green/red dots)
- Dialog-based editing for API keys with status synchronization
- OAuth token clearing with automatic server reconnection
- Expandable security notice for tool safety information
- Theme toggle as inline button group

**Props Interface**: Accepts onClose callback to return to previous screen.

**Security Notice**:
- Expandable warning section about tool execution
- Provides guidance on safe tool usage
- Lists key security considerations
- Uses AlertTriangle icon with warning colors

**Layout Structure**:
- ScreenHeader + overflow-auto container with max-w-4xl centered content
- Settings organized with inline action pattern (label → dotted line → status → button)
- Compact spacing (space-y-3) for efficient presentation
- Security notice at bottom with expandable details

## Responsive Behavior

### Sidebar States
- **Expanded**: 280px width, full labels and content
- **Collapsed**: 64px width, icons only with tooltips
- **Transition**: Smooth animation between states

### Breakpoint Considerations
- Maintains functionality on smaller screens
- Sidebar can be hidden completely on mobile (future)
- Content area adapts to available space

## Screen Components

### ChatsScreen (`ChatsScreen.tsx`)

**Purpose**: Dedicated conversation management interface with search and organization features.

**Key Features**:
- Search functionality for finding conversations
- Conversation list with metadata (title, date, message count)
- Interactive selection to open conversations
- Responsive layout with proper scrolling
- Header action button for creating new chats
- Consistent centered content layout (max-w-5xl mx-auto)

**Props Interface**: Accepts deskId for context, onSelectConversation callback, currentConversationId for state tracking, and optional onNewChat callback for header action button.

**Layout Pattern**: Uses max-width 5xl container with auto margins for consistent content centering across all screens.

### PromptsScreen (`PromptsScreen.tsx`)

**Purpose**: Comprehensive prompt template management interface for creating reusable conversation starters.

**Key Features**:
- Search functionality for finding prompt templates
- Create, edit, and delete prompt templates
- Variable management with {variableName} syntax
- Real-time variable extraction and configuration
- Metadata display (creation date, variable count)
- Consistent centered content layout (max-w-5xl mx-auto)

**Props Interface**: Accepts deskId for desk-scoped prompt management.

**Layout Pattern**: Uses max-width 5xl container with auto margins for consistent content centering.

**Functionality**:
- Templates scoped to current desk
- Support for variable descriptions and default values
- Required/optional variable configuration
- Inline variable editing and renaming

### DeskConfigureScreen (`DeskConfigureScreen.tsx`)

**Purpose**: Comprehensive desk configuration interface with inline MCP server management.

**Key Features**:
- Inline desk configuration using DeskConfigForm component
- Integrated MCP server management (add, edit, delete, connect)
- Real-time server status display with connection indicators
- Form state tracking with change detection
- Save and generate functionality with loading states
- AI-powered desk configuration generation via MagicButton
- Consistent centered content layout (max-w-5xl mx-auto)

**Props Interface**:
- deskId: Current desk identifier
- onNavigateToServers: Optional callback to navigate to servers screen

**Integration**:
- Uses DeskConfigForm for consistent configuration UI
- Integrates with useMCPServerData for server status
- Uses generateDeskConfiguration for AI-powered suggestions
- Updates desk via updateDesk API call
- Error handling via ErrorContext

**Danger Zone Section**:
- Workspace deletion interface with ConfirmDeskDeletionDialog
- Completely hidden for Help Desk workspace
- Visual warning styling with red accent colors
- Complete cascade deletion of conversations, prompts, and MCP servers

### ResourcesScreen (`ResourcesScreen.tsx`)

**Purpose**: Resource management interface displaying the global file reference pool.

**Key Features**:
- Display recently accessed resources
- Filter by type or popularity
- Verify resource availability
- Simple list view with file metadata
- Consistent centered content layout (max-w-5xl mx-auto)

**Layout Pattern**: Uses max-width 5xl container with auto margins for consistent content centering.

### ScreenHeader (`ScreenHeader.tsx`)

**Purpose**: Consistent header component for all screen layouts.

**Key Features**:
- Unified header styling across screens
- Optional action button support
- Responsive design with proper spacing

## Navigation Patterns

### Screen Navigation (Updated)
1. **Desk Selection** → ChatsScreen with conversation list (default)
2. **Screen Navigation** → User clicks navigation item in sidebar → Switches active screen per desk
3. **Screen State** → Preserved when switching between screens within same desk
4. **Conversation Selection** → Selecting conversation from ChatsScreen → Switches to ChatInterface

### Chat Flow (Updated)
1. **New Chat** → Creates conversation (with debouncing) + switches to ChatInterface + switches currentScreen to 'chat'
   - **Debouncing**: Uses `isCreatingRef` to prevent multiple rapid clicks from creating duplicate conversations
   - **Placeholder State**: Shows "Creating new conversation..." during the creation process
2. **Select Conversation** → Loads conversation history + switches to ChatInterface + switches currentScreen to 'chat'
3. **Active Chat** → Highlighted in sidebar only when on 'chat' screen
4. **Delete Current Conversation** → Clears currentConversationId + automatically returns to ChatsScreen
5. **Desk Switch** → New desk shows its own ChatsScreen (isolated state)
6. **Return to Desk** → See exactly where you left off (proper tab behavior)

### Settings Features
- **API Key Management**: Configure provider API keys
- **Theme Selection**: Light/dark/system theme options
- **OAuth Management**: Clear stored OAuth tokens
- **Contact Support**: Email with one-click copy functionality

## Styling & Theming

### Layout Patterns
- **Consistent Content Width**: All screens use max-w-5xl mx-auto for centered content
- **Unified Spacing**: Standard padding (px-8 py-4) across screen components
- **Visual Consistency**: Ensures content alignment across different screen types

### Color Scheme
- **New Chat Button**: Primary orange/red accent
- **Active Chat**: Secondary background highlight
- **Disabled Sections**: Reduced opacity (50%)
- **Borders**: Subtle separators between sections

### Icons
- `MessageSquarePlus`: New chat action
- `MessageSquare`: Individual conversations
- `Server`: Server management (disabled)
- `Settings`: Application settings (disabled)
- `ChevronLeft/Right`: Sidebar toggle

## State Persistence (Updated)
- **Per-Desk State**: Each MainLayout instance maintains its own complete UI state
- **Sidebar Collapse**: Local to each desk (independent per MainLayout)
- **Conversation Selection**: Local to each desk (no global shared state)
- **Screen Selection**: Local to each desk (defaults to 'chats')
- **Tabbed Behavior**: Desk switching preserves individual desk state
- **User Authentication**: Global authentication state shared across all desks
- **Data Loading**: Each screen component loads its own data independently

## Integration Points

### Backend Commands
- `get_conversations`: Loads conversation list
- `get_current_user`: User profile data
- `logout`: Clears authentication state

### Parent Communication
- Reports conversation selection to MainLayout
- Triggers new conversation creation
- Handles logout flow

## Dependencies
- `@/components/ui/*`: Button, ScrollArea, DropdownMenu, ConfirmationDialog
- `lucide-react`: All icons
- `date-fns`: Date formatting for conversation metadata
- `@tauri-apps/api`: Backend communication
- `framer-motion`: Animation library for UserMenu transitions
- `@/contexts/AuthContext`: Authentication state management
- `@/hooks/useMCPServers`: MCP server data hooks

## Accessibility
- Proper heading hierarchy
- Keyboard navigation support
- Screen reader friendly labels
- Focus management during collapse/expand