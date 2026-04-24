# Open Luigi

## Overview
Open Luigi is a powerful AI workstation platform that transforms traditional chat interfaces into comprehensive AI-powered work environments. Built with Tauri 2, React 18, and TypeScript, it provides a secure, native desktop experience for conversational AI interactions enhanced by Model Context Protocol (MCP) server integration.

## Project Vision
Open Luigi serves as a foundational AI workstation platform where each "workspace" represents a specialized MCP-powered environment. The application enables users to configure, connect, and interact with multiple MCP servers simultaneously, transforming simple chat conversations into powerful AI-assisted workflows with access to diverse tool ecosystems.

## Terminology Note
**Important**: Throughout the codebase, you'll see the term "desk" used in code (variables, functions, database tables, etc.), but in all user-facing text, we use "workspace" instead. This discrepancy exists for historical reasons - the product evolved from "desks" to "workspaces" but refactoring all code would be too extensive. When working on this project:
- **Code**: Continue using "desk" in variable names, function names, database fields
- **User-facing text**: Always use "workspace" in UI labels, messages, documentation

## Architecture

### High-Level Structure
```
open-luigi/
├── src/                    # React frontend (see ./src/CLAUDE.md)
├── src-tauri/             # Rust backend (see ./src-tauri/CLAUDE.md)
├── public/                # Static assets
├── package.json           # Node.js dependencies
├── tsconfig.json          # TypeScript configuration
├── vite.config.ts         # Build configuration
└── README.md              # Development instructions
```

### Technology Stack
- **Frontend**: React 18 + TypeScript + Vite 6
- **Backend**: Rust with Tauri 2
- **UI Framework**: Tailwind CSS v4 + shadcn/ui
- **Database**: SQLite for local persistence
- **LLM Integration**: Anthropic Claude Sonnet 3.7
- **MCP Integration**: rmcp SDK v0.2.1 for Model Context Protocol support

## Key Features

### Authentication System
- **Local Auto-Login** - Automatic local user session on startup (no external auth required)
- **AuthContext Integration** - Reactive state management with isAuthenticated, isLoading, isInitialized flags
- **Race Condition Prevention** - MainLayout waits for authentication before initialization
- **Comprehensive Logging** - Timestamped authentication flow logging for debugging

### Workspace Management System ("Desk" in code)
- **Multi-Workstation Interface** - Organize work across different workspace contexts (Personal, Work, Team, Enterprise)
- **Expandable/Collapsible UI** - Toggle between expanded workspace selection (50% height) and collapsed header (64px)
- **Gesture Navigation** - 2-finger swipe support for seamless workspace switching
- **Proper Tabbed Interface** - Each workspace maintains completely isolated UI state (conversations, screen selection, sidebar state)
- **No Auto-Selection** - Users start with conversation list and manually choose conversations
- **State Isolation** - Switching workspaces preserves individual workspace state like browser tabs
- **Database Integration** - Real-time workspace and conversation management via SQLite
- **Visual Hierarchy** - Center-focused workspace cards with integration status display

### Chat Interface
- Modern chat UI inspired by Claude Desktop
- Real-time streaming responses from Claude Sonnet 3.7
- **Workspace-aware Conversations** - Each workspace creates and manages its own conversation contexts
- **Full conversation context** - Multi-turn conversations with memory
- **Message pagination** - Efficient loading of large conversation histories
- **Comprehensive error handling** - Multi-tier error display with recovery guidance
- Message persistence with SQLite
- Syntax highlighting for code blocks
- Markdown rendering with GFM support

### User Interface
- **Dynamic Theme System** - Light, dark, and system theme support with real-time switching
- **Semantic Color System** - Consistent warning, info, success, and error color handling
- **Two-Tone Desk Color System** - Background and accent color pairs that change based on active desk in both themes
- **Desk-Specific Colors** - Background colors for containers and accent colors for titles, icons, and hover states
- Orange/red accent colors for primary actions (independent of desk colors)
- **Desk Management System** - Expandable/collapsible workstation interface with gesture navigation
- **Screen-based Architecture** - Multiple screens with state preservation and consistent border styling (Chat, Chats, Prompts, Resources)
- **Gesture Navigation** - 2-finger swipe support for seamless desk switching
- Responsive sidebar navigation (280px / 64px)
- Collapsible conversation history
- Professional typography and spacing

### Data Persistence
- SQLite database for all application data
- **Per-Desk State Isolation** - Each MainLayout instance manages its own conversation and screen state
- **Tabbed Behavior** - Desk switching shows isolated state, not shared conversation state
- **Global State Persistence** - Desk selection and expanded state preserved across sessions
- Conversation history with metadata
- Auto-generated conversation titles
- Message timestamps and role tracking
- **Encrypted API key storage** - User-configurable with validation

### MCP Integration System
- **Multi-Server Architecture** - Connect multiple MCP servers per workspace with individual management
- **Tool Namespacing** - Automatic conflict resolution between servers using prefixed naming
- **Real-time Tool Execution** - Seamless tool integration during chat conversations with comprehensive logging
- **Server Management UI** - Complete interface for MCP server configuration and monitoring
- **Database Integration** - Persistent server configurations and capability caching
- **Transport Support** - stdio transport with future HTTP-streamable support
- **Structured Logging** - Icon-based logging throughout all MCP operations for debugging and monitoring

### File Management System
- **Comprehensive File Preview** - Multi-format viewer supporting images, markdown, JSON, CSV/TSV, PDFs, and text files
- **Interactive Data Visualization** - JSON tree viewer with expand/collapse, CSV/TSV tables with statistics
- **Advanced Image Viewer** - Zoom, rotation, EXIF data, transparency support with checkered backgrounds
- **Google Drive Integration** - Import files directly from Google Drive via MCP servers
- **Native Drag & Drop** - System-wide file drop support with visual feedback
- **File Attachments** - Attach files to chat messages with resource chip display
- **Smart File Detection** - Automatic file type detection and optimized rendering
- **Base64 Image Loading** - Secure file reading through Tauri filesystem API

### Security & Configuration
- **Local Authentication** - Simple local session management
- **API Key Management** - User-configurable LLM provider API keys with validation
- **Encrypted Storage** - XOR encryption with base64 encoding for sensitive data
- **Environment Configuration** - Build-time and runtime environment detection
- **Error Handling** - Structured error management preventing information leakage
- **User Control** - No hardcoded secrets, user manages own credentials

## Design Decisions

### Tabbed Interface Architecture
- **Global State**: Only desk selection (`activeDesk`) and desk header expansion state (`isExpanded`)
- **Local Per-Desk State**: Each MainLayout instance manages conversation selection, screen navigation, and sidebar state
- **Proper Isolation**: Switching desks shows completely independent UI state, like browser tabs
- **Default Behavior**: New desks start with ChatsScreen (conversation list), no auto-selected conversations
- **User Control**: Users manually choose conversations from list, giving them full control over workflow

### Authentication Strategy
- **Local Auto-Login**: Automatic local user creation and session on startup
- **Reactive State Management**: AuthContext provides isAuthenticated, isLoading, isInitialized flags
- **Race Condition Prevention**: UI components wait for authentication initialization before loading data
- **Comprehensive Logging**: Full authentication flow logging for debugging and monitoring

### Chat Architecture
- **Streaming First**: Real-time response rendering
- **Desk-aware Conversations**: Each desk maintains separate conversation contexts
- **Conversation Management**: Full CRUD operations with deletion support
- **Message Attribution**: Clear user vs assistant distinction
- **Context Preservation**: Full conversation history maintained and sent to LLM
- **Multi-turn Conversations**: Claude remembers previous messages in conversation
- **Performance Optimization**: Pagination for large conversation histories
- **Error Recovery**: Comprehensive error handling with user guidance and retry mechanisms

### MCP Integration Architecture
- **Multi-Server Model**: Each desk supports multiple MCP servers with individual connection management
- **Tool Namespacing**: Automatic prefixing prevents conflicts between servers (e.g., "1_brave_search")
- **Registry Pattern**: Central MCPRegistry manages all server connections with desk-to-server-to-client mapping
- **Transport Abstraction**: Supports stdio transport with designed extensibility for HTTP-streamable
- **Database Persistence**: Server configurations and capabilities cached in SQLite with real-time synchronization

### API Key Management
- **User Configuration**: Settings interface for API key management
- **Real-time Validation**: API key tested against Anthropic before storage
- **Secure Storage**: XOR encryption with base64 encoding for local persistence
- **Masked Display**: User-friendly masked view of configured keys
- **Error Integration**: Clear guidance when API key issues occur

### UI/UX Principles
- **Claude Desktop Inspired**: Familiar chat interface patterns
- **Enterprise Professional**: Suitable for business environments
- **Accessibility First**: Keyboard navigation and screen reader support
- **Performance Focused**: Sub-3 second startup, smooth interactions

### Data Architecture
- **Local First**: All data stored locally with SQLite
- **Relational Design**: Normalized schema with foreign keys
- **Future Extensible**: JSON metadata fields for evolution
- **ACID Compliance**: Reliable data consistency

### Logging Architecture
- **Structured Logging**: Icon-based logging with consistent formatting throughout the application
- **Professional Output**: Clean, one-line logs replacing verbose console output
- **Comprehensive Coverage**: MCP operations, tool execution, capability discovery, and error handling
- **Configurable Levels**: env_logger with INFO level default for operational visibility

## Engineering Principles

### Simplicity Over Complexity
When implementing features, prioritize simple, maintainable solutions over complex ones. If you find yourself writing overly complex logic:
1. Step back and reconsider the approach
2. Look for simpler patterns that achieve the same goal
3. Don't be afraid to delete complex code and start fresh

**Example**: Complex metric grouping initially used complex index tracking and state management. The simplified solution using a single regex to wrap consecutive elements was cleaner and more maintainable.

### Progressive Enhancement
Start with working basics, then enhance:
1. Get the core functionality working with simple patterns
2. Add enhancements that don't break the basic flow
3. Keep fallbacks for when enhancements aren't supported

**Example**: Content preview uses markdown-it for reliable parsing, then enhances specific patterns for rich UI components. If enhancement fails, basic markdown still renders correctly.

### Hybrid Approaches
Sometimes the best solution combines multiple techniques:
1. Use robust libraries for complex parsing (markdown-it for markdown)
2. Pre/post-process for custom patterns (metrics, progress bars)
3. Keep both simple and enhanced views for comparison

**Example**: Content rendering has both simple and enhanced views with custom patterns, giving users choice and developers comparison points.

## Development Workflow

### Prerequisites
- Node.js 18+ or Bun
- Rust (latest stable)
- Platform-specific dependencies (see README.md)

### Development Commands
```bash
# Install dependencies
npm install

# Start development server (normal development)
npm run tauri dev

# Clean rebuild (if issues occur)
npm run dev:clean

# Build for production
npm run tauri build
```

### Hot Reload Behavior
- **Frontend changes**: Auto-reload via Vite (instant)
- **Backend changes**: Auto-recompile via cargo watch (~10-30 seconds)
- **Keep `npm run tauri dev` running** while making changes
- Manual restart only needed for: database schema, major config changes

### Ending Coding Sessions
When completing development work:
1. **Verify app is running**: Ensure `npm run tauri dev` is active in terminal
2. **Verify core flows**: Login -> Desk selection -> Chat -> New conversation -> Message exchange
3. **Verify gesture navigation**: 2-finger swipe between desks works smoothly
4. **Check for errors**: Monitor terminal for compilation/runtime errors
5. **No manual restart needed**: Changes auto-reload in running app
6. **API Key configured**: Users configure their own Anthropic API keys via Settings interface

### Project Configuration
- **API Key**: User-configurable via Settings interface with encrypted storage
- **Database**: Auto-initialized on first run with settings table
- **Icons**: Platform-specific icons included
- **Build**: Cross-platform installers generated

## Documentation Structure

This project uses a hierarchical CLAUDE.md documentation system:

### Frontend Documentation
- `src/CLAUDE.md` - Frontend architecture overview
- `src/components/CLAUDE.md` - Component organization
- `src/components/*/CLAUDE.md` - Feature-specific components
- `src/contexts/CLAUDE.md` - React Context providers
- `src/hooks/CLAUDE.md` - Custom React hooks
- `src/lib/CLAUDE.md` - Utilities and API clients

### Backend Documentation
- `src-tauri/CLAUDE.md` - Backend architecture overview
- `src-tauri/src/commands/CLAUDE.md` - IPC command layer
- `src-tauri/src/db/CLAUDE.md` - Database management

### Navigation Pattern
Each CLAUDE.md file:
- Focuses on its immediate directory
- References child documentation
- Avoids duplicating parent/child information
- Provides focused context for AI assistance

## Security Considerations

### Application Security
- **Local Data**: All sensitive data stored locally
- **IPC Security**: Tauri command validation
- **Input Sanitization**: Form validation and SQL prepared statements
- **API Key Management**: Backend-only API key storage

### Authentication Security
- **Local Auth**: Simple local user auto-login
- **User Isolation**: Database foreign key constraints
- **Future Ready**: Architecture supports real authentication

## Performance Targets

### Application Performance
- **Startup Time**: < 3 seconds
- **UI Responsiveness**: Smooth 60fps interactions
- **Memory Usage**: Efficient resource utilization
- **Database Queries**: Optimized with proper indexing

### Chat Performance
- **Streaming Latency**: Real-time response rendering
- **Message History**: Fast conversation loading
- **Scroll Performance**: Smooth navigation through long chats
- **Input Responsiveness**: Immediate feedback on user actions

## Future Roadmap

### Phase 2: Real Integration
- Add server discovery and management
- Implement real user profiles

### Phase 3: Advanced Features
- File attachment support
- Message editing and deletion
- Conversation export/import
- Search within conversations
- Custom keyboard shortcuts

### Phase 4: Enterprise Features
- Multi-organization support
- Advanced security features
- Audit logging and compliance
- Custom enterprise branding
- Enhanced logging with JSON output and log aggregation

## Deployment

### Build Artifacts
- **macOS**: `.dmg` installer, universal `.app` bundle (Intel + Apple Silicon)
- **Windows**: `.exe` (NSIS installer - recommended), `.msi` installer
- **Linux**: `.deb` package, `.AppImage` (coming soon)

### Platform Build Instructions

#### macOS Build
```bash
# Standard build
bun run build:mac

# Notarized build for distribution
bun run build:mac:notarized
```
Output: `src-tauri/target/release/bundle/dmg/`

#### Windows Build
**Must be built on Windows machine**

Prerequisites:
1. Install [Rust](https://rustup.rs/)
2. Install [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
   - Select "Desktop development with C++" workload
3. Install Node.js 20+ or Bun

Build steps:
```bash
bun install
bun run tauri build
```

Output:
- `src-tauri/target/release/bundle/nsis/Open Luigi_0.6.0_x64-setup.exe` (recommended)
- `src-tauri/target/release/bundle/msi/Open Luigi_0.6.0_x64_en-US.msi`

**NSIS installer is recommended** as it:
- Installs per-user (no admin privileges required)
- Provides modern installer UI
- Handles updates cleanly

### Distribution Strategy
- **Direct Downloads**: GitHub releases with pre-built installers
- **CI/CD**: GitHub Actions workflow for automated builds (`.github/workflows/build.yml`)
- **Platform Package Managers**: Future support for Homebrew (macOS), Chocolatey (Windows)
- **Auto-update**: Planned for future releases

### GitHub Actions CI/CD
Automatic builds for both platforms when pushing version tags:
```bash
git tag v0.6.0
git push origin v0.6.0
```
Creates draft release with macOS and Windows installers.

## Contributing

### Code Style
- TypeScript strict mode enabled
- Rust formatting with `cargo fmt`
- Tailwind CSS for styling
- Conventional commit messages

### Development Principles
- Security first approach
- Performance optimization
- Accessibility compliance
- Cross-platform compatibility

This foundational implementation provides a solid base for building a comprehensive open-source AI desktop application while maintaining clean architecture and excellent user experience.
