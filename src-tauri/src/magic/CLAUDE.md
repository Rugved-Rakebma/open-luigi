# Magic Operations System

## Overview
AI-powered operation system that provides intelligent automation for common desk management tasks. Supports multiple LLM providers (Claude, Gemini, OpenAI) through unified provider abstraction, generating contextual content based on desk configuration, MCP server capabilities, and user-provided context.

## Architecture

### Operation Types
The system supports multiple distinct operation types, each with specialized instruction sets and prompt building logic:

#### **WorkspaceEnrich**
- **Purpose**: Generates comprehensive workspace configuration with workflow starters and context management
- **Context Required**:
  - MCP server capabilities and metadata
  - Server name and configuration details
- **Output**: Structured JSON response containing:
  - `deskName`: Target workspace name (EXACTLY 2 words, 3 words maximum)
  - `deskCategory`: Workspace category
  - `deskDescription`: Workspace purpose and capabilities
  - `systemPrompt`: AI system prompt with ID echoing instructions
  - `workflowStarters`: Array of 5 actionable prompts (8-12 words each, at least 3 zero-input)
  - `contextKeys`: Important variables to track across conversations
- **Tool-Based Response**: Uses `enrich_workspace` tool definition for structured JSON output
- **Use Case**: Workspace creation and configuration with enriched metadata

#### **ConversationTitle**
- **Purpose**: Auto-generates concise, descriptive conversation titles
- **Context Required**:
  - `maxLength`: Character limit for title (default: 50)
  - `messages`: Recent conversation messages (up to 10)
- **Output**: Scannable title capturing conversation essence
- **Use Case**: Automatic conversation labeling, conversation list organization

#### **ConversationToPrompt**
- **Purpose**: Extracts reusable workflow prompts from conversation history with structured metadata
- **Context Required**:
  - `conversationId`: Target conversation identifier (retrieves full conversation from database)
- **Output**: Structured JSON response containing:
  - `name`: Concise, action-oriented prompt name (3-6 words)
  - `content`: Workflow prompt with {variable} syntax for parameterization
  - `workflow`: Metadata object with:
    - `summary`: One-sentence explanation of workflow purpose
    - `stages`: Array of discrete workflow steps as complete sentences
- **Tool-Based Response**: Uses Claude tool definition to force structured JSON output
- **Use Case**: Converting successful chat interactions into reusable prompt templates with analysis metadata

#### **AnalyzeBugReport**
- **Purpose**: Analyzes user feedback to generate structured bug reports for development teams
- **Context Required**:
  - `feedback`: User-provided feedback text
  - `toolExecutions`: Array of tool execution details with status and errors
  - `mcpServers`: Connected MCP server configurations
- **Output**: Technical bug analysis with root cause identification and actionable solutions
- **Use Case**: Converting user feedback into developer-ready bug reports with technical context

#### **PreviewAsDash**
- **Purpose**: Extracts and visualizes actual data from tool execution results
- **Context Required**:
  - `conversationId`: Source conversation for dashboard generation
  - `workflow`: Optional workflow metadata (unused in current implementation)
- **Output**: Standard markdown focused on data from tool results (no custom protocols)
- **Database Integration**: Fetches conversation history focusing on successful tool executions
- **Use Case**: Creating data-focused dashboards that display retrieved information

#### **DataExport**
- **Purpose**: Converts structured data to various formats with precision
- **Context Required**:
  - `data`: Source data to convert
  - `format`: Target format (json, csv, yaml, table, xml)
  - `options`: Optional format-specific options
- **Output**: Data converted to requested format with proper escaping and structure
- **Use Case**: Exporting conversation data, analytics, or tool results to different formats

## Multi-Provider Architecture

Magic operations support multiple LLM providers through the unified LLMProvider trait:

**Provider Support**:
- Dynamic provider instantiation based on active model configuration
- Supports Claude (Anthropic), Gemini (Google), and OpenAI providers
- Automatic provider selection from user settings

**Tool Execution**:
- Forced tool execution via `tool_choice` parameter for structured JSON outputs
- WorkspaceEnrich uses `enrich_workspace` tool with forced execution
- ConversationToPrompt uses `generate_workflow_prompt` tool
- ConversationToComponents uses `generate_workflow_components` tool
- AnalyzeBugReport uses `create_bug_report` tool

**Cancellation Support**:
- Infrastructure for operation cancellation via tokio watch channels
- Currently unused but available for future user-initiated cancellation

## Implementation Details

### Instruction Sets (`instructions` module)
Each operation type has a dedicated instruction set in the `instructions` module:

**Key Instructions**:
- **WORKSPACE_ENRICH**: Comprehensive workspace configuration generation
  - Generates workspace name, category, description
  - Creates system prompt with ID echoing instructions
  - Produces 5 workflow starters (at least 3 zero-input)
  - Identifies context keys for variable tracking
  - Uses `enrich_workspace` tool for structured JSON output

Each instruction set provides:
- Clear role definition for Claude
- Specific formatting requirements
- Quality guidelines and constraints
- Output format specifications

### Prompt Building (`build_prompt` function)
Dynamic prompt construction based on operation type and context.

**Key Features**:
- **Context Validation**: Ensures required fields are present
- **Dynamic Content**: Adapts to available MCP servers and tools
- **Error Handling**: Returns descriptive errors for missing context
- **Tool Integration**: Automatically incorporates MCP server capabilities
- **Database Integration**: ConversationToPrompt retrieves conversation history from SQLite

**MCP Server Integration**:
- Extracts server names, package names, and tool descriptions
- Handles empty server lists gracefully
- Formats tool capabilities for prompt inclusion
- Supports complex nested tool descriptions
- Provides capability metadata for workspace enrichment

### API Integration
#### **execute_magic_operation Command**
Tauri command that orchestrates magic operations.

**Flow**:
1. **Provider Selection**: Determines LLM provider from active model configuration
2. **API Key Retrieval**: Gets user-configured API key for selected provider
3. **Instruction Loading**: Selects appropriate instruction set
4. **Prompt Building**: Constructs operation-specific prompt
5. **Provider API Call**: Calls LLM via provider trait with tool_choice for structured outputs
6. **Response Processing**: Extracts tool calls or content and returns generated data

**Key Features**:
- Multi-provider support via unified LLMProvider trait
- Forced tool execution for structured JSON outputs
- Configurable temperature and max tokens
- Comprehensive error handling
- Cancellation infrastructure (currently unused)

#### **execute_magic_operation_advanced Command**
Enhanced command with runtime configuration overrides.

**Additional Parameters**:
- `model_override`: Override default model selection
- `temperature_override`: Custom temperature setting
- `max_tokens_override`: Custom token limit

**Use Cases**:
- DataExport operations requiring higher token limits
- Fine-tuning output quality with temperature control
- Model-specific operations for optimal results

## Error Handling

### Comprehensive Error Management
- **Context Validation**: Missing required fields return descriptive errors
- **API Integration**: Network and API errors handled with user-friendly messages
- **Structured Logging**: All operations logged with context for debugging
- **Error Classification**: Uses existing error handling infrastructure

### Logging Infrastructure
**Structured Logging Features**:
- **Icon-based Prefixes**: ✨ for execution, 📤 for requests, 📡 for responses
- **Operation Context**: Includes operation type and desk ID
- **Debug Information**: Full request/response logging in debug mode
- **Error Context**: Detailed error logging with recovery suggestions

## Frontend Integration

### React Hook (`useMagicOperation`)
**Location**: `src/hooks/useMagicOperation.ts`

Provides React integration with loading states, error handling, and success callbacks.

### API Client (`magic-operations.ts`)
**Location**: `src/lib/magic-operations.ts`

Frontend API client with Tauri IPC integration for all magic operation types.


## Security Considerations

### API Key Management
- Uses existing secure API key storage system
- API keys never exposed to frontend
- Backend-only API communication
- User-controlled API key configuration

### Input Validation
- All context parameters validated before API calls
- Malicious input filtered and sanitized
- Operation type whitelist prevents arbitrary operations
- Desk ID validation ensures user owns target desk

### Response Security
- No sensitive data included in prompts
- Generated content filtered for safety
- Error messages sanitized before frontend display
- API responses validated before processing

## Performance Characteristics

### API Efficiency
- **Model**: Active model from user settings (Claude, Gemini, or OpenAI)
- **Token Limits**: 1000-8000 tokens depending on operation type
- **Non-streaming**: Simple request/response for better error handling
- **Timeout Handling**: Provider-specific timeout configuration

### Caching Strategy
- No client-side caching (operations are contextual and time-sensitive)
- API key cached securely in backend
- Instruction sets compiled at build time
- Minimal memory footprint per operation

## Development Workflow

### Adding New Operation Types
1. **Add Instruction Set**: Create instruction constant in `instructions` module
2. **Implement Prompt Builder**: Add case to `build_prompt` function
3. **Update Type Definitions**: Add to frontend `MagicOperationType` enum
4. **Add Tests**: Create unit tests for prompt building and API integration
5. **Document Usage**: Add examples and use cases to documentation

### Testing Strategy
- **Unit Tests**: Prompt building logic and context validation
- **Integration Tests**: End-to-end API calls with mock responses
- **Error Testing**: Invalid context and API failure scenarios
- **Performance Tests**: Response time and token usage optimization

## Integration Points

### Desk Management System
- **DeskCreationModal**: System prompt generation during desk creation
- **Desk Configuration**: Dynamic prompts based on MCP server capabilities
- **Context Awareness**: Desk-specific prompt generation and customization

### MCP Server Integration
- **Capability Discovery**: Automatic tool detection and prompt integration
- **Server Management**: Integration with MCP registry for real-time capabilities
- **Tool Documentation**: Automatic tool description inclusion in prompts

### Conversation Management
- **Auto-titling**: Background conversation title generation
- **Workflow Extraction**: Converting conversations to reusable prompt templates
- **Context Preservation**: Conversation history integration in prompts

## Future Enhancements

### Advanced Features
- **Template System**: User-defined prompt templates
- **A/B Testing**: Multiple prompt variations with quality scoring
- **Batch Operations**: Multiple magic operations in single request
- **Custom Instructions**: User-defined instruction sets per desk

### Performance Optimizations
- **Streaming Responses**: Real-time content generation
- **Response Caching**: Intelligent caching for repeated operations
- **Token Optimization**: Dynamic token allocation based on operation complexity
- **Parallel Processing**: Concurrent magic operations for bulk workflows

### Integration Expansions
- **Voice Integration**: Audio input for magic operations
- **Image Context**: Visual context inclusion in prompts
- **External APIs**: Integration with third-party AI services
- **Workflow Automation**: Chained magic operations for complex workflows