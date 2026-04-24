# Frontend Architecture

## Overview
React 18 frontend built with TypeScript and Vite, providing a modern desktop chat interface with enterprise-grade functionality.

## Directory Structure

```
src/
├── components/          # UI components (see ./components/CLAUDE.md)
├── contexts/           # React contexts (see ./contexts/CLAUDE.md)
├── hooks/              # Custom React hooks (see ./hooks/CLAUDE.md)
├── lib/                # Utilities and API clients (see ./lib/CLAUDE.md)
├── test/               # Testing infrastructure (see ./test/CLAUDE.md)
├── App.tsx             # Main application component
├── main.tsx            # React entry point
├── styles.css          # Global styles and theme
└── vite-env.d.ts       # TypeScript environment definitions
```

## Terminology Note
**Important**: Throughout the codebase, "desk" is used in code but "workspace" is used in all user-facing text. When modifying components:
- **Variable/Function Names**: Keep using "desk" (e.g., DeskContext, createDesk)
- **UI Text**: Always use "workspace" (labels, messages, tooltips)

## Application Architecture

### Main Application Flow (`App.tsx`)

**Purpose**: Root component with provider composition and reactive authentication rendering.

**Key Responsibilities**:
- Provider composition (Theme → Error → Auth → Desk → MCPServer)
- Reactive rendering based on AuthContext state
- Authentication loading state management
- Error boundary integration

**Architecture Pattern**:
Provider composition order: Theme → Error → Auth → Desk → MCPServer → AppContent

**AppContent Component**:
- Uses `useAuth()` for reactive authentication state
- Renders DeskContainer directly when authenticated
- No manual view state tracking - purely reactive
- Closes splash screen once authentication is initialized via `close_splashscreen` command

**Authentication Flow**:
1. AuthProvider mounts → Auto-login with local user
2. While initializing → Show loading spinner
3. Once initialized → Show DeskContainer with tab-based MainLayouts

**DeskContainer Architecture**:
- Replaces the previous DeskSwitcher component
- Manages multiple MainLayout instances (one per desk)
- Tab-based switching using opacity transitions
- Preserves gesture and keyboard navigation
- Integrates desk creation overlay

### Entry Point (`main.tsx`)

**Purpose**: React application initialization and DOM mounting.

**Setup**:
- Direct React 18 rendering (without StrictMode)
- Global styles import
- Root element mounting

### Styling System (`styles.css`)

**Theme Configuration**:
- **Dynamic Themes**: Light, dark, and system preference support
- **Semantic Colors**: Warning, info, success, and error states with theme-specific variants
- **CSS Custom Properties**: Consistent color management across themes
- **Tailwind Integration**: v4 with custom theme extension
- **Typography System**: Custom font variables including title font (Jura) and body font (Inconsolata)

**Key Design Tokens**:
- **Primary Colors**: Purple accent (#5E17EB) for brand identity, with lighter variant (#6961EB) as --color-primary-alt
- **Background Colors**: Unified dark backgrounds (#1A1A1A for cards, sidebar, inputs)
- **Border Colors**: Enhanced visibility with lighter borders (oklch(0.45 0.01 240))
- **Semantic Color Tokens**: Component classes now use Tailwind semantic tokens (text-foreground, bg-muted, border-border) instead of hardcoded colors
- **Semantic Colors**: Warning, info, success, and error states
- **Font Variables**: --font-title (Jura), --font-sans, --font-mono (Inconsolata)
- **Semantic Utilities**: text-success, text-warning, text-info, text-error utility classes

## State Management Strategy

### Local Component State
- Form data and UI interactions
- Loading and error states
- Component-specific configurations

### Global State Management
- **Auth Context**: Simple local auto-login authentication state
- **Error Context**: Centralized error state management with React Context
- **Desk Context**: Multi-workstation state management with persistence
- **MCPServer Context**: Centralized MCP server state management with per-desk isolation
- **Theme Context**: Dynamic theming with desk-specific color coordination
- **Settings State**: User preferences and configuration via Tauri commands

### Lifted State Pattern
- Shared state managed by parent components
- Props drilling for simple data flow
- Callback functions for state updates

### Backend Integration
- Tauri commands for data persistence
- MCP server operations and real-time status updates
- Structured error handling with classification
- Direct API calls with comprehensive error recovery

## Data Flow Architecture

### Frontend → Backend Communication
- Tauri invoke() for IPC commands
- Type-safe command invocation with generics
- Authentication, chat, MCP, and settings operations
- Async/await pattern for all backend calls

### Error Handling Strategy
- Centralized error management via ErrorContext
- Error classification for appropriate UI feedback
- Try-catch patterns with structured error display
- User-friendly error messages with recovery guidance

### Type Safety
- Full TypeScript coverage
- Interface definitions for all data structures
- Strict type checking enabled
- Path aliases for clean imports (`@/`)

## UI/UX Patterns

### Design Language
- **Claude Desktop Inspired**: Similar visual hierarchy and spacing
- **Enterprise Professional**: Suitable for business environments
- **Theme Support**: Light and dark themes with automatic system preference detection
- **Responsive**: Adapts to different window sizes
- **Semantic Coloring**: Consistent use of warning, info, success, and error colors

### Interaction Patterns
- **Keyboard Shortcuts**: Enter to send, Shift+Enter for new line
- **Loading States**: Spinners and disabled states during operations
- **Error Feedback**: Toast notifications and inline error messages
- **Focus Management**: Proper tab order and focus indicators

### Accessibility Standards
- Semantic HTML structure
- ARIA labels where appropriate
- Keyboard navigation support
- Screen reader compatibility

## Performance Optimization

### Build Configuration
- **Vite 6**: Fast development and optimized builds
- **Code Splitting**: Automatic chunk splitting for better loading
- **Tree Shaking**: Removes unused code from bundles
- **Asset Optimization**: Compressed images and fonts

### Runtime Performance
- **React 18**: Concurrent features and automatic batching
- **Efficient Re-renders**: Proper dependency arrays and memoization
- **Memory Management**: Cleanup of event listeners and timers

### Bundle Analysis
- Run `npm run build` for production build analysis
- Check bundle sizes in dist/assets/ directory

## Development Experience

### Hot Module Replacement
- Instant feedback during development
- State preservation across edits
- Fast refresh for React components

### TypeScript Integration
- Strict type checking
- IntelliSense support
- Compile-time error detection
- Path alias resolution

### Development Tools
- React DevTools compatibility
- Source maps for debugging
- ESLint integration ready

## Testing Strategy

### Comprehensive Test Coverage (✅ Fully Implemented)
- **Component Testing**: React Testing Library with user-centric testing approach
- **Desk Management Testing**: Complete coverage of desk workflows, gesture navigation, and state preservation
- **Context Testing**: DeskContext and ErrorContext with state management validation
- **Hook Testing**: Custom hooks including useGestures with comprehensive interaction testing
- **Integration Testing**: Complete user workflows from login to desk-specific conversations
- **Utility Function Testing**: Full coverage of error handling, auth, and utility functions
- **Mock Tauri Commands**: Complete isolation testing with realistic responses

### Testing Infrastructure
```
src/test/
├── setup.ts              # Global test configuration and mocks
├── mocks/
│   ├── tauri.ts          # Complete Tauri API command mocking (includes desk commands)
│   └── data.ts           # Test data factories and generators (includes desk factories)
└── utils/
    ├── render.tsx        # Custom render with React providers
    └── test-utils.ts     # Common test helper functions
```

### Current Test Status
- **Test Files**: 17 files with comprehensive coverage
- **Total Tests**: 213+ passing
- **New Test Areas**: Desk Management, MCP Integration, Gesture Navigation, Integration Workflows
- **Coverage Areas**: Authentication, Error Handling, UI Components, Context Management, Desk System, MCP System, Hooks

## Security Considerations

### Client-Side Security
- No sensitive data storage in frontend
- API keys handled by backend only
- Input sanitization via form validation
- XSS prevention through React's built-in protection

### Tauri Integration
- Secure IPC communication
- Limited frontend privileges
- Backend-controlled data access

## Future Enhancements

### State Management
- Consider Zustand or Jotai for complex state
- Global state for user preferences
- Optimistic updates for better UX

### Advanced Features
- Real-time collaboration
- File upload capabilities
- Advanced text editor
- Keyboard shortcut customization

### Performance
- Virtual scrolling for large message lists
- Service worker for offline support
- Progressive loading strategies

## Dependencies

### Core Framework
- `react`: ^18.3.1 - React framework
- `react-dom`: ^18.3.1 - React DOM bindings
- `typescript`: ~5.6.2 - Type safety

### Build Tools
- `vite`: ^6.0.3 - Build tool and dev server
- `@vitejs/plugin-react`: ^4.3.4 - React plugin for Vite

### Tauri Integration
- `@tauri-apps/api`: ^2.1.1 - Tauri frontend API
- `@tauri-apps/plugin-deep-link`: ^2.4.3 - Deep link protocol handling
- `@tauri-apps/plugin-*`: Various Tauri plugins

### Styling
- `tailwindcss`: ^4.1.8 - Utility-first CSS framework
- `@tailwindcss/vite`: ^4.1.8 - Vite integration

### UI Components
- See `./components/CLAUDE.md` for detailed component dependencies
- See `./components/mcp/CLAUDE.md` for MCP component architecture

### Utilities
- See `./lib/CLAUDE.md` for API and utility dependencies