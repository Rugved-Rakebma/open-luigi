# LLM Module

## Purpose
Provides a provider abstraction layer supporting multiple LLM providers (Claude, Gemini, OpenAI) with unified interfaces for API communication, tool execution, and response handling.

## Architecture Overview

The LLM module implements a trait-based provider pattern enabling seamless switching between different LLM providers (Claude, Gemini, OpenAI) while maintaining consistent interfaces for the rest of the application.

## Module Components

```
llm/
├── provider.rs         # LLMProvider trait definition
├── claude_provider.rs  # Claude provider implementation
├── gemini_provider.rs  # Gemini provider implementation
├── openai_provider.rs  # OpenAI provider implementation
├── claude_client.rs    # Legacy Claude API client (being phased out)
└── mod.rs             # Module exports
```

### Provider Abstraction (`provider.rs`)

**Purpose**: Defines the unified interface that all LLM providers must implement.

**LLMProvider Trait**:
- **call_api**: Async method for LLM API calls with messages, tools, and cancellation support
  - Includes `tool_choice: Option<Value>` for forcing specific tool execution
  - Includes `cancel_receiver: watch::Receiver<bool>` parameter
  - Providers monitor cancellation signal and abort gracefully
- **convert_tools**: Converts MCP NamespacedTool to provider-specific format
- **reconstruct_content**: Rebuilds assistant content for conversation history
- **model**: Returns the active LLMModel enum
- **provider**: Returns the LLMProvider enum type

**Shared Types**:
- **ToolCall**: Provider-agnostic tool call representation
- **LLMResponse**: Unified response structure with content, thoughts, and tool calls

### Claude Provider (`claude_provider.rs`)

**Purpose**: Anthropic Claude implementation of the LLMProvider trait.

**Key Features**:
- Direct API communication with Anthropic endpoints
- Claude-specific message formatting and tool conversion
- Forced tool execution via tool_choice parameter
- Thought extraction from `<anythingllm:thinking>` tags
- Support for Claude's content block structure
- Enhanced request/response logging for debugging
- Cancellation support via tokio::select

**Implementation Details**:
- Models: claude-sonnet-4-5 (default), claude-opus-4-1, claude-sonnet-4
- Handles tool_use and tool_result content blocks
- Maintains Claude's message role requirements
- Schema sanitization: Removes top-level union keywords (oneOf/anyOf/allOf), handles multi-type arrays

### Gemini Provider (`gemini_provider.rs`)

**Purpose**: Google Gemini implementation of the LLMProvider trait.

**Key Features**:
- Gemini API integration with proper authentication
- Message format translation from Claude to Gemini format
- Function calling support (Gemini's tool equivalent)
- Response normalization to unified format
- Logs warning when tool_choice provided (forced execution not supported)

**Message Translation**:
- Role mapping: assistant → MODEL, user → USER
- System messages handled as USER with "System:" prefix
- tool_use → functionCall conversion
- tool_result → functionResponse conversion with error handling
- Maintains tool ID to name mapping for proper associations
- Error responses properly formatted per Gemini API requirements

**Implementation Details**:
- Models: gemini-2.5-pro, gemini-2.5-flash, gemini-2.5-flash-lite
- Part-based content structure handling
- Request counter for debugging
- Enhanced schema cleaning: Removes union keywords, numerical constraints, truncates large enums (120 limit)

### OpenAI Provider (`openai_provider.rs`)

**Purpose**: OpenAI GPT implementation of the LLMProvider trait.

**Key Features**:
- OpenAI Chat Completions API integration
- Message format translation from Claude to OpenAI format
- Function calling support (OpenAI's tool equivalent)
- Response normalization to unified format
- Cancellation support via tokio::select

**Message Translation**:
- System messages handled in messages array with "system" role
- tool_use → tool_calls conversion with function type
- tool_result → tool role messages for function responses
- tool_choice converted from Claude format to OpenAI function format
- Multiple tool results expanded to separate messages per OpenAI requirements
- Maintains tool ID associations for proper response tracking

**Implementation Details**:
- Models: gpt-4.1, gpt-4.1-mini, o3
- Function-based tool calling structure
- Request counter for debugging
- O-series support: Uses "developer" role instead of "system", max_completion_tokens parameter
- Comprehensive schema sanitization: Removes union keywords, ensures required properties and additionalProperties fields

### Legacy Claude Client (`claude_client.rs`)

**Status**: Being phased out in favor of ClaudeProvider implementation.

**Remaining Utilities**:
- Response parsing helpers
- Content reconstruction methods
- Will be fully deprecated once migration completes

## Integration Architecture

### Provider Selection
- Dynamic provider instantiation based on active model
- Box<dyn LLMProvider> for trait object polymorphism
- Provider-specific initialization with API keys

### Command Layer Integration
- InteractionOrchestrator uses LLMProvider trait
- Dynamic provider selection based on user settings
- Unified tool execution regardless of provider
- Consistent error handling across providers

### MCP Integration
- Tool discovery remains provider-agnostic
- Each provider converts tools to its specific format
- Tool execution results normalized for consistency
- Namespace preservation across providers

## Error Handling

### Provider-Specific Errors
- API authentication failures
- Rate limiting with provider-specific limits
- Invalid API response formats
- Network timeouts and connectivity issues

### Unified Error Propagation
- All providers return `anyhow::Result`
- Errors include provider context for debugging
- Consistent error classification for frontend
- Detailed error messages for troubleshooting

## Design Principles

### Provider Abstraction
- Clean trait-based design for extensibility
- Provider-specific logic isolated in implementations
- Shared response types for consistency
- Easy addition of new providers

### Type Safety
- Strongly typed provider and model enums
- Validated API responses
- Safe JSON parsing with error handling
- Compile-time provider/model validation

### Flexibility
- Configurable models per provider
- Extensible tool format conversion
- Support for provider-specific features
- Backward compatibility maintenance

This module provides the foundation for multi-provider LLM support while maintaining clean architecture boundaries and consistent interfaces.