# Components Architecture

## Overview
React components organized by feature and responsibility, following a hierarchical structure that promotes reusability and maintainability.

## Directory Structure

```
components/
├── ui/              # Base UI components (see ./ui/CLAUDE.md)
├── chat/            # Event-driven chat interface (see ./chat/CLAUDE.md)
├── common/          # Shared components (CodeBlock for syntax highlighting)
├── desk/            # Desk management system (see ./desk/CLAUDE.md)
├── file-preview/    # File preview components (see ./file-preview/CLAUDE.md)
├── layout/          # App structure (see ./layout/CLAUDE.md)
├── mcp/             # MCP server management (see ./mcp/CLAUDE.md)
├── prompts/         # Prompt management components (see ./prompts/CLAUDE.md)
└── settings/        # Settings management components
```

## Component Hierarchy

### Base Layer (ui/)
Foundation components copied from shadcn/ui:
- **Button**: Primary actions with orange/red accent styling
- **Dialog**: Modal overlays for forms and confirmations
- **Card**: Content containers with consistent borders
- **Input/Label**: Form elements with validation support
- **ScrollArea**: Custom scrollbars matching dark theme
- **Error Components**: ErrorToast, ChatErrorBanner, InlineError for structured error display

### Feature Layer
Domain-specific components implementing business logic:

#### Chat Interface (chat/)
- **ChatInterface**: Main container orchestrating event-driven message streams
- **MessageStream**: Unified stream renderer for all message types
- **StreamChatInput**: User input integrated with event system
- **Stream Item Components**: Specialized renderers for user, assistant, tool, and system messages
- **Event-Driven Architecture**: Real-time updates via Tauri event system

#### Desk Management System (desk/)
- **DeskCard**: Individual desk display components with MCP integration
- **DeskCreation**: Multi-step desk creation workflow with MCP server configuration
- **ServerCard**: Comprehensive MCP server management component
- **Integration Testing**: Complete workflow testing
- **Note**: DeskSwitcher has been removed - functionality moved to DeskContainer and DeskSelector in layout/

#### Layout System (layout/)
- **DeskContainer**: Top-level container managing tab-based MainLayout instances
- **DeskSelector**: Dropdown desk selection component in sidebar
- **MainLayout**: Per-desk layout structure with screen-based navigation
- **Sidebar**: Navigation with desk selector, conversation list and screen switching
- **UserProfile**: Account management with animated hover interactions
- **ChatsScreen**: Conversation management interface with search and filtering
- **PromptsScreen**: Prompt templates (placeholder for future development)
- **ResourcesScreen**: Documentation and tools (placeholder for future development)
- **Settings**: Inline settings screen with API keys and preferences

#### MCP Server Management System (mcp/)
- **MCPServerManager**: Comprehensive modal-based interface for MCP server management
- **MCPStatusIndicator**: Real-time status display components with aggregated statistics
- **MCPServerIndicators**: Compact sidebar status indicators
- **MCPServerCard**: Comprehensive server configuration and management component
- **Context Integration**: Uses MCPServerContext for centralized state management
- **Hook-Based Architecture**: Specialized hooks for data access and actions

#### File Preview System (file-preview/)
- **FilePreviewPanel**: Main container with animated slide-in behavior
- **ImageViewerBase64**: Advanced image viewer with zoom and rotation
- **DataViewer**: Interactive JSON/CSV/TSV viewer
- **MarkdownViewer**: Rich markdown rendering
- **PdfViewer**: PDF document viewer with navigation
- **TextFileViewer**: Syntax-highlighted text viewer

#### Settings System (settings/)
- **ApiKeySettings**: Secure API key configuration with validation

## Design Patterns

### Component Composition
- Parent components coordinate child components through props and callbacks
- Clear separation between layout, business logic, and presentation

### Props Interface Pattern
- All components define explicit TypeScript interfaces
- Required and optional props clearly distinguished
- Consistent naming conventions across components

### State Management Strategy
- **Local State**: Component-specific UI state (loading, form data)
- **Lifted State**: Shared state managed by parent components
- **Backend State**: Persistent data via Tauri commands

### Error Handling
- Consistent error handling patterns across all components
- User-friendly error messages with proper error boundaries

## Styling Approach

### Theme System Integration
- **Dynamic Theming**: Components adapt to light, dark, and system themes
- **Semantic Colors**: Consistent usage of warning, info, success, and error colors
- **Desk-Specific Colors**: Background colors change based on active desk and theme
- Orange/red accent color for primary actions
- Consistent spacing and typography scale
- Responsive design patterns

### Class Management
- Utility-first approach with Tailwind CSS
- Conditional class merging with cn() utility
- Theme-aware CSS custom properties
- Consistent variant patterns across components

### Theme Consistency
- CSS custom properties for dynamic color management
- Shared component variants across themes
- Consistent hover and focus states
- Automatic theme detection and application

## Data Flow Patterns

### Parent-to-Child Communication
- Configuration passed via props
- Event handlers for user interactions
- Data flow down the component tree

### Child-to-Parent Communication
- Callback functions for state updates
- Event bubbling for user actions
- State lifting for shared data

### Backend Integration
- Tauri commands for data persistence
- MCP server operations via context and hooks
- Async data loading with proper error handling
- Optimistic updates with rollback support
- Real-time MCP server status synchronization

## Accessibility Standards

### Keyboard Navigation
- Tab order respects visual hierarchy
- Enter/Space for button activation
- Escape for modal dismissal

### Screen Reader Support
- Semantic HTML elements
- ARIA labels where needed
- Proper heading hierarchy

### Focus Management
- Visible focus indicators
- Focus trapping in modals
- Focus restoration after navigation

## Performance Considerations

### Rendering Optimization
- React.memo for expensive components
- Proper dependency arrays in hooks
- Efficient re-rendering patterns

### Memory Management
- Cleanup of event listeners
- Cancellation of pending requests
- Proper cleanup in useEffect

## Testing Strategy

### Component Testing Philosophy
Components are tested with React Testing Library focusing on user behavior:
- **User Interactions**: Click, keyboard input, form submission, gesture navigation
- **Accessibility**: Screen reader compatibility and keyboard navigation
- **Error States**: Error boundaries and validation feedback
- **Loading States**: Disabled inputs and loading indicators
- **Integration Workflows**: Complete user journeys across desk system

### Test Coverage Areas
- **UI Components**: Base components with comprehensive variant and interaction testing
- **Feature Components**: Domain-specific components with workflow testing
- **Desk Components**: Complete desk management system testing
- **MCP Components**: MCP server management and status display testing
- **Context Integration**: Cross-component state management validation
- **Hook Integration**: MCP hooks and context integration testing
- **Accessibility**: Keyboard navigation and screen reader compatibility

### Testing Integration
- **Custom Render Function**: Automatic provider wrapping for consistent test environment
- **Mock Integration**: Seamless Tauri command mocking for isolated testing
- **Accessibility Testing**: Comprehensive keyboard navigation and screen reader testing
- **E2E Integration**: Complete user workflow validation via Playwright

## Future Enhancements

### Component Library
- Storybook for component documentation
- Design system tokens
- Component playground

### Advanced Features
- Drag and drop interfaces
- Advanced form components
- Real-time collaboration features

## Dependencies

### Core Dependencies
- `react`: ^18.3.1
- `react-dom`: ^18.3.1
- `typescript`: ~5.6.2

### UI Libraries
- `@radix-ui/*`: Accessible primitive components
- `lucide-react`: Icon library
- `framer-motion`: Animation library
- `shiki`: Syntax highlighting (replaced react-syntax-highlighter)

### Form Handling
- `react-hook-form`: Form state management
- `@hookform/resolvers`: Validation integration
- `zod`: Schema validation

### Styling
- `tailwindcss`: Utility-first CSS
- `class-variance-authority`: Component variants
- `clsx`: Conditional className handling