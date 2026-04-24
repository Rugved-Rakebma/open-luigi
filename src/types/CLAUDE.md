# Type System Architecture

## Overview
TypeScript type definitions organized across multiple modules to support Open Luigi's distributed architecture, providing type safety for event-driven chat workflows, MCP integration, and desk management.

## Type Distribution Strategy

### Current Type Organization
The codebase uses a distributed type system across multiple locations:

```
Type Locations:
├── src/types/
│   └── [Currently empty]      # Reserved for future type consolidation
├── src/lib/
│   ├── desk-types.ts          # Core desk and conversation types
│   ├── api.ts                 # MCP server and API types (13+ interfaces)
│   ├── errors.ts              # Error handling type definitions
│   ├── desk-colors.ts         # UI color system types
│   ├── semantic-colors.ts     # Semantic color definitions
│   ├── interaction-types.ts   # Event-driven interaction types
│   ├── message-stream-types.ts # Unified message stream types
│   └── message-stream-utils.ts # Stream utility type definitions
├── src/hooks/
│   ├── useMessageStream.ts    # Message stream hook and types
│   └── useConversation.ts     # Conversation interface
├── src/components/
│   └── [various]/             # Component-specific prop interfaces
└── src/test/mocks/
    └── data.ts                # Test data types (some duplication)
```

## Core Type Categories

### 1. Event-Driven Interaction Types (`src/lib/interaction-types.ts`)

**Purpose**: Defines event types for the event-driven LLM interaction system, matching backend event structures.

**Key Event Types**:
- **LLMContentEvent**: Streaming assistant responses
  - `type: 'llm-content-received'`
  - `content: string` - Assistant's response text
  - `interactionRound: number` - Current round number
  - `isFinal: boolean` - Whether this completes the round
  - `thoughts?: string` - Optional thoughts

- **ToolExecutionStartedEvent**: Tool execution begins
  - `type: 'tool-execution-started'`
  - `toolExecutionId: string` - Unique execution ID
  - `toolName: string` - Namespaced tool name
  - `toolUseId: string` - Claude's tool use ID
  - `parameters: Record<string, any>` - Tool parameters
  - `startedAt: number` - Unix timestamp

- **ToolExecutionCompletedEvent**: Tool execution results
  - `type: 'tool-execution-completed'`
  - `toolExecutionId: string` - Matches started event
  - `success: boolean` - Execution status
  - `resultData?: any` - Tool output if successful
  - `errorMessage?: string` - Error if failed
  - `executionTimeMs: number` - Execution duration

- **InteractionCompleteEvent**: Final interaction summary
  - `type: 'interaction-complete'`
  - `totalRounds: number` - Total interaction rounds
  - `totalToolsExecuted: number` - Tools executed count
  - `conversationComplete: boolean` - Conversation status
  - `toolSummary: ToolExecutionSummary[]` - Execution summaries

### 2. Core Domain Types (`src/lib/desk-types.ts`)

**Purpose**: Central business logic types for desk and conversation management.

**Key Types**:
- **Desk**: Core workstation entity
  - `id: string` - Unique desk identifier
  - `name: string` - User-visible desk name
  - `category: 'PERSONAL' | 'WORK' | 'TEAM' | 'ENTERPRISE'` - Desk categorization
  - `integrations: string[]` - Connected MCP servers
  - `systemPrompt?: string` - AI assistant configuration
  - `createdAt: string` - Creation timestamp

- **DeskState**: Application-level desk management
  - `activeDesk: Desk | null` - Currently selected desk
  - `isExpanded: boolean` - Desk switcher UI state
  - `desks: Desk[]` - Available desk list

- **Conversation**: Chat conversation metadata
  - `id: number` - Database conversation ID
  - `title: string` - User-visible conversation title
  - `deskId: string` - Associated desk identifier
  - `messageCount: number` - Message count for UI display

### 3. Message Stream Types (`src/lib/message-stream-types.ts`)

**Purpose**: Unified stream item types for the event-driven message system.

**Core Stream Item Types**:
- **UserStreamItem**: User messages in the stream
  - `type: 'user'`
  - `content: string` - User's message
  - `status: 'completed'` - Always completed on creation

- **AssistantStreamItem**: Assistant responses with streaming support
  - `type: 'assistant'`
  - `content: string` - Assistant's response
  - `thoughts?: string` - Internal reasoning
  - `status: 'loading' | 'streaming' | 'completed' | 'error'`

- **ToolExecutionStreamItem**: Tool execution tracking
  - `type: 'tool_execution'`
  - `toolName: string` - Tool being executed
  - `executionId: string` - Unique execution ID
  - `parameters: Record<string, any>` - Input parameters
  - `result?: any` - Execution result
  - `status: 'loading' | 'completed' | 'error'`

- **SystemStreamItem**: System messages and notifications
  - `type: 'system'`
  - `content: string` - System message
  - `level?: 'info' | 'warning' | 'error'` - Message severity

### 4. MCP Integration Types (`src/lib/api.ts`)

**Purpose**: Comprehensive type definitions for Model Context Protocol server management.

**Key MCP Types** (13+ interfaces):
- **MCPServer**: Server configuration and metadata
- **MCPCapabilities**: Server capability discovery
- **ServerConnectionState**: Real-time connection status
- **ToolDefinition**: MCP tool specifications
- **ResourceDefinition**: MCP resource specifications
- **PromptDefinition**: MCP prompt templates

**Connection Management Types**:
- Connection status tracking
- Server lifecycle management
- Error state handling
- Capability caching

### 5. Error Handling Types (`src/lib/errors.ts`)

**Purpose**: Structured error management with classification and user-friendly messaging.

**Key Types**:
- **AppError**: Application-specific error interface
- **ErrorType**: Error classification enum
- **ErrorState**: Error state management
- **ErrorSeverity**: Error priority levels

### 6. UI Color System Types

**Purpose**: Theme-aware color management for dynamic UI theming.

**Desk Colors (`src/lib/desk-colors.ts`)**:
- Background color definitions per desk and theme
- Color transition specifications
- Theme compatibility matrices

**Semantic Colors (`src/lib/semantic-colors.ts`)**:
- Warning, info, success, error color definitions
- Theme-specific color variants
- Accessibility-compliant color schemes

## Type Import Patterns

### Recommended Import Strategy

**Event-Driven Interaction Types**:
Import interaction events from @/lib/interaction-types

**Core Domain Types**:
Import desk and conversation types from @/lib/desk-types

**Message Stream Types**:
Import stream items and utilities from @/lib/message-stream-types and hooks

**MCP Types**:
Import MCP server and capability types from @/lib/api

**Error Types**:
Import error classification utilities from @/lib/errors

## Type Evolution and Migration

### Recent Type System Changes
1. **Event-Driven Architecture**: New event types for real-time LLM interactions
2. **Unified Message Stream**: Single stream replacing separate message types
3. **MCP Type Expansion**: Comprehensive MCP server management types
4. **Error Type Standardization**: Structured error handling across modules

### Type Duplication Issues
- **Test vs Production**: Some type duplication between `src/test/mocks/data.ts` and production types
- **Cross-Module Types**: Some interfaces redefined in multiple files
- **Migration Needed**: Consolidation of shared types to reduce duplication

### Future Type Organization

**Planned Improvements**:
1. **Central Type Registry**: Move shared types to `src/types/` directory
2. **Reduce Duplication**: Eliminate redundant type definitions
3. **Import Standardization**: Consistent import patterns across codebase
4. **Type Testing**: Automated type compatibility testing

## Testing Strategy

### Type Safety Testing
- Compile-time type checking via TypeScript
- Runtime type validation for external data
- Interface compatibility testing

### Test Type Management
- Mock type factories in `src/test/mocks/data.ts`
- Test-specific type extensions
- Production type compatibility validation

## Development Guidelines

### Type Definition Principles
1. **Explicit over Implicit**: Prefer explicit type definitions over `any`
2. **Interface over Type**: Use interfaces for extensible object types
3. **Strict Null Checks**: All types account for null/undefined states
4. **Generic Constraints**: Use generic constraints for reusable types

### Naming Conventions
- **Interfaces**: PascalCase with descriptive names
- **Type Unions**: Use string literals for discrete options
- **Optional Fields**: Use `?:` for optional properties
- **Arrays**: Use `Type[]` over `Array<Type>`

### Import Organization
- **Type-only imports**: Use `import type` for type-only imports
- **Path aliases**: Use `@/` alias for clean import paths
- **Barrel exports**: Group related types in index files

## Dependencies

### Core TypeScript Support
- `typescript`: ~5.6.2 - Strict type checking
- `@types/react`: React type definitions
- `@types/node`: Node.js type definitions

### Type Utilities
- Utility types from TypeScript standard library
- Custom type helpers for common patterns
- Generic type constraints for reusability

## Future Enhancements

### Planned Type System Improvements
1. **Type-Safe API Layer**: Runtime type validation for Tauri commands
2. **Schema Validation**: Integration with Zod for runtime type checking
3. **Type Generation**: Auto-generated types from backend schemas
4. **Cross-Language Types**: Shared types between Rust backend and TypeScript frontend

### Advanced Type Features
- **Template Literal Types**: For dynamic type generation
- **Mapped Types**: For type transformations
- **Conditional Types**: For complex type logic
- **Type Guards**: Runtime type checking functions

This distributed type system provides comprehensive type safety while maintaining flexibility for the evolving multi-step chat and MCP integration features.