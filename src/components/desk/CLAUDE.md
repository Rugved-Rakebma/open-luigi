# Desk Components (Workspace in User-Facing Text)

## Terminology Note
**Important**: While all code uses "desk" (DeskContext, DeskCreation, etc.), all user-facing text should use "workspace". This folder contains components for workspace management, but maintains "desk" naming in code for consistency.

## Overview
Components for workspace management and creation workflows. The main workspace switching interface has been refactored into DeskContainer and DeskSelector components (see src/components/layout/CLAUDE.md).

## Components

### DeskSwitcher (REMOVED)

**Status**: Component removed in recent refactoring

**Migration Notes**:
- Functionality has been split between multiple components:
  - **DeskContainer** (src/components/layout/DeskContainer.tsx): Manages tab-based MainLayout instances
  - **DeskSelector** (src/components/layout/DeskSelector.tsx): Dropdown desk selection in sidebar
  - **Gesture Navigation**: 2-finger swipe support in DeskContainer
  - **Desk Creation**: Still uses DeskCreation component via DeskContainer

**Previous Purpose**: Managed the expandable/collapsible desk selection interface

**Replacement Architecture**:
- Instead of a full-screen overlay, desk selection is now integrated into the sidebar
- Tab-based switching provides smoother UX without overlay interruption
- Gesture navigation features preserved in new architecture

### DeskCard (`DeskCard.tsx`)

**Purpose**: Individual desk display component with MCP server integration status and real-time data.

**Key Features**:
- **Center Focus**: Larger size (320x192px) with full MCP server details
- **Adjacent Context**: Smaller size (256x160px) with summary information
- **MCP Integration**: Real-time server status and tool count display
- **Dynamic Server Lists**: Shows connected server names with checkmarks
- **MCPStatusBadge Integration**: Status indicator for MCP servers

**Props**:
- desk: Desk data object
- isActive: Whether this desk is currently selected
- isCenter: Whether this card is in center position
- onClick: Selection callback
- className: Additional styling

**MCP Integration**:
- **useMCPServerData**: Real-time server data via hook
- **useMCPServerStats**: Aggregated tool counts and connection statistics
- **MCPStatusBadge**: Compact status display for center cards
- **Dynamic Content**: Server names and tool counts update automatically

**Visual Hierarchy**:
- Category badge (uppercase desk type)
- Prominent desk title
- Connected server list with checkmarks (center cards only)
- Total tool count across servers
- MCPStatusBadge for server overview


### DeskCreation (`DeskCreation.tsx`)

Full-screen multi-step workflow for creating new workstation desks with MCP server configuration.

**3-Step Workflow**:
1. **Desk Info**: Name, category, and description configuration using DeskConfigForm
2. **MCP Servers**: Configure servers with supported templates or custom options
3. **System Prompt**: Optional AI system prompt configuration

**Key Features**:
- **Flexible Categories**: User-defined desk categories (no longer restricted)
- **Onboarding Support**: Special mode for first desk creation
- **MCPServerBrowser Integration**: Streamlined server selection and configuration
- **Dual Button Interface**: "Browse Supported Servers" and "Add Custom Server"
- **HTTP-Streamable Support**: Handles both NPM package and HTTP-streamable server types
- **AI-Powered Generation**: Uses `useMagicOperation` for content suggestions
- **Error Resilience**: Promise.allSettled for graceful server failures
- **Form Extraction**: Uses DeskConfigForm component for desk configuration

**Props**:
- onClose: Close callback (optional for onboarding)
- isOnboarding: Whether in onboarding mode
- onComplete: Completion callback (for onboarding)

**Server Management Flow**:
1. User enters MCPServerBrowser for server selection
2. Browse and search available servers or add custom
3. Configure server with MCPServerConfig (NPM package or HTTP-streamable URL with authentication)
4. Test server connection and discover capabilities
5. Server configuration passed back to DeskCreation with transport type
6. Proceed to desk configuration with verified server

**Integration**:
- DeskConfigForm for desk configuration UI
- MCPServerBrowser for server selection
- MCPServerConfig for server configuration
- DeskContext for desk management
- Error handling via ErrorContext

### DeskConfigForm (`DeskConfigForm.tsx`)

Reusable form component for desk configuration, extracted from DeskCreation for modularity.

**Purpose**: Provides a consistent interface for desk name, category, and description configuration.

**Key Features**:
- **Grid Layout**: Name and category fields displayed in same row for compact design
- **Name Validation**: Ensures unique desk names
- **Description Field**: Optional desk description
- **Responsive Layout**: Adapts to container width
- **Controlled Component**: Form state managed by parent
- **Enhanced Labels**: Uses Label component with "field" variant for consistent form styling

**Props Interface**:
- **formData**: Current form state (name, category, description)
- **onChange**: Callback for form updates
- **errors**: Validation error messages
- **disabled**: Disable form during operations

**Visual Design**:
- Grid layout with 2 columns for name and category
- Label component with "field" variant for uppercase, tracked styling
- Muted foreground color with proper opacity (80%)
- Consistent spacing between form sections

**Categories**:
- Personal, Work, Research, Creative, Learning
- Visual badges with consistent styling
- Expandable for custom categories

**Integration**:
- Used by DeskCreation component
- Used by DeskConfigureScreen for inline editing
- Consistent validation patterns

### ConfirmDeskDeletionDialog (`ConfirmDeskDeletionDialog.tsx`)

**Purpose**: Confirmation dialog for workspace deletion with comprehensive data preview.

**Key Features**:
- **Typed Confirmation**: User must type "DELETE" to confirm deletion
- **Data Preview**: Shows conversation count, MCP servers, and prompts to be deleted
- **Loading States**: Displays data loading and deletion progress indicators
- **Help Desk Protection**: Prevents deletion of Help Desk workspace
- **Statistics Display**: Real-time counts of data that will be permanently removed

**Props Interface**:
- open: Dialog visibility state
- onOpenChange: Callback for dialog state changes
- deskId: Workspace identifier to delete
- deskName: Display name shown in confirmation
- onConfirm: Async callback for deletion operation

**Integration**:
- Used by DeskConfigureScreen in Danger Zone section
- Fetches conversations and MCP servers on dialog open
- Visual warning indicators with red accent colors

## State Architecture

### DeskContext Integration
Uses useDesk hook for state management and navigation

### Gesture Handling
- Uses `useGestures` hook for trackpad/touch navigation
- Swipe left → next desk, swipe right → previous desk  
- See `src/hooks/CLAUDE.md` for implementation details


## Visual Design

### Layout Structure
- Expanded State: 50% height with desk card carousel
- Collapsed State: 64px header with active desk info
- Workspace Area: Remaining height for MainLayout

### Color Scheme
- **Primary Accent**: Orange/red for active states and buttons
- **Card Background**: Dark card background with subtle borders
- **Active Indication**: Ring border with primary color
- **Category Badges**: Muted foreground with uppercase styling

### Responsive Behavior
- **Card Sizing**: Center cards (320px) vs adjacent cards (256px)
- **Smooth Transitions**: 300ms duration with ease-out timing
- **Scroll Behavior**: Horizontal scrolling with snap-to-center
- **Gesture Sensitivity**: 50px threshold for swipe detection

## Integration Points

### App Architecture
DeskContainer now manages multiple MainLayout instances in a tab-based architecture within DeskProvider context

### Existing Functionality Preservation
- **Authentication**: Login flow remains unchanged
- **Chat Interface**: Full chat functionality preserved with desk-aware conversation creation
- **Settings**: API key management and preferences intact
- **Error Handling**: Existing error context integration
- **Backend Integration**: Real-time database operations via Tauri commands

### State Persistence
- **Database Storage**: Desk data and conversations persisted in SQLite database
- **Local Storage**: UI state (desk selection, expanded state) persisted across sessions
- **Session Recovery**: Complete state restoration on app restart
- **Context Integration**: Seamless integration with ErrorContext and authentication

## Database Integration

### Desk Interface
- id: Unique string identifier
- name: Display name
- category: Flexible category (user-defined values allowed)
- description: Optional description
- system_prompt: Optional AI system prompt
- integrations: Array of integration names
- theme: Optional theme
- mcpServerUrl: Optional MCP server URL
- createdAt: Timestamp

### Key Operations
- `get_desks()` - Fetch all desks
- `create_desk()` - Create new desk with name, description, category, system_prompt
- `updateDeskPositions()` - Update desk ordering positions after drag-and-drop
- `get_conversations_for_desk()` - Get desk-specific conversations
- `create_conversation_for_desk()` - Create new conversation


## Performance Considerations

### Smooth Animations
- **CSS Transitions**: Hardware-accelerated transitions
- **Transform Optimizations**: Using transform for smooth animations
- **Scroll Performance**: Efficient scroll-to-center calculations

### Memory Management
- **Context Efficiency**: Minimal re-renders with proper dependency arrays
- **Gesture Cleanup**: Proper event listener cleanup
- **State Persistence**: Efficient localStorage usage



## Dependencies
- `@/contexts/DeskContext`: State management and persistence
- `@/hooks/useGestures`: Gesture handling for navigation
- `@/hooks/useMCPServers`: MCP server data and statistics
- `@/hooks/useMagicOperation`: AI-powered content generation
- `@/components/ui/card`: Base card component
- `@/lib/utils`: Utility functions and class management
- `@/lib/api`: Database API functions for desk operations
- `@/lib/desk-colors`: Theme-aware color management
- `framer-motion`: Reorder components for drag-and-drop
- `lucide-react`: Icons for UI elements