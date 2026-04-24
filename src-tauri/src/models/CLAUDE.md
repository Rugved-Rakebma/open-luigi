# Models Module

## Overview
Core data structures and type definitions for the application, providing TypeScript-compatible serialization for frontend-backend communication.

## File Structure

- chat_types.rs: Chat-related type definitions
- interaction_events.rs: Event-driven interaction types
- llm_types.rs: LLM provider and model enums
- CLAUDE.md: This documentation

## General Architecture

### Serialization Strategy
- Uses `#[serde(rename_all = "camelCase")]` for TypeScript compatibility
- Rust `snake_case` fields become JavaScript `camelCase`
- Seamless frontend-backend data exchange
- Type safety across language boundaries

### JSON Handling
- `serde_json::Value` for flexible data structures
- Preserves arbitrary JSON structures
- Enables dynamic parameter handling

## Integration Points

### Database Integration
- Types serialized to JSON for database storage
- Structured data storage in database columns
- Message metadata stored as structured JSON

### Command Layer Integration
- Types used throughout command handlers
- Type safety ensures consistent data handling

### Frontend Communication
- Types sent via Tauri IPC
- Direct serialization to TypeScript interfaces
- No manual type conversion required
- Compile-time type checking

## Error Handling

### Type Safety
- All types implement `Debug`, `Clone`, `Serialize`, `Deserialize`
- Optional fields for graceful error handling

### Validation Patterns
- Required fields ensure data completeness
- Optional fields provide flexibility
- Structured error messages for debugging

## Testing Strategy

### Type Testing
- Serialization round-trip tests
- JSON compatibility validation
- Error case handling

### Integration Testing
- End-to-end workflow testing
- Database persistence verification
- Frontend type compatibility

## Interaction Events (`interaction_events.rs`)

**Purpose**: Defines event types for the new event-driven LLM interaction architecture.

### Event Types

**InteractionEvent** (Union Type):
- Tagged union for all possible interaction events
- Uses kebab-case naming for event type discrimination
- Variants: LlmContentReceived, LlmThoughtsReceived, ToolExecutionStarted, ToolExecutionCompleted, InteractionComplete, InteractionError, InteractionCancelled

**LLMContentEvent**:
- **conversation_id**: Conversation ID this event belongs to
- **content**: Assistant's response text
- **interaction_round**: Current round number (1, 2, etc.)
- **is_final**: Whether this is the final content for the round
- **thoughts**: Optional thoughts if different from main content

**LLMThoughtsEvent**:
- **conversation_id**: Conversation ID this event belongs to
- **thoughts**: Claude's internal reasoning text
- **interaction_round**: Round number in the interaction

**ToolExecutionStartedEvent**:
- **conversation_id**: Conversation ID this event belongs to
- **tool_execution_id**: Unique execution ID (UUID)
- **tool_use_id**: Original tool use ID from Claude
- **tool_name**: Namespaced tool name
- **parameters**: Tool parameters as JSON Value
- **started_at**: Unix timestamp of start time

**ToolExecutionCompletedEvent**:
- **conversation_id**: Conversation ID this event belongs to
- **tool_execution_id**: Matches the started event
- **tool_use_id**: Original tool use ID from Claude
- **tool_name**: Namespaced tool name
- **success**: Whether execution succeeded
- **result_data**: Tool result (if success = true)
- **error_message**: Error details (if success = false)
- **execution_time_ms**: Total execution time
- **completed_at**: Unix timestamp of completion

**InteractionCompleteEvent**:
- **conversation_id**: Conversation ID this event belongs to
- **total_rounds**: Number of interaction rounds
- **total_tools_executed**: Total tools executed
- **conversation_complete**: Whether conversation finished
- **tool_summary**: Array of ToolExecutionSummary

**InteractionErrorEvent**:
- **conversation_id**: Conversation ID this event belongs to
- **error**: Error message
- **error_type**: Categorized error type
- **interaction_round**: Round where error occurred
- **context**: Additional error context

**InteractionCancelledEvent**:
- **conversation_id**: Conversation ID this event belongs to
- **interaction_round**: Round number where cancellation occurred
- **cancelled_tools**: Number of tools that were cancelled

**ConversationUpdatedEvent**:
- **conversation_id**: Conversation ID that was updated
- **title**: Updated conversation title
- **message_count**: Current total message count

### Supporting Types

**ToolExecutionSummary**:
- **tool_name**: Tool name
- **status**: ToolExecutionStatus (success/error)
- **execution_time_ms**: Execution duration
- **description**: Brief description or error

**ToolExecutionStatus**:
- Enum: Success, Error

**InteractionErrorType**:
- Enum: ApiError, ToolError, ConfigurationError, ParseError, Unknown

### Internal Helper Types

**ToolExecutionTracker**:
- Internal state tracking for tool executions
- Methods: new(), mark_completed(), to_started_event(), to_completed_event(), to_summary()
- Converts to/from API event types

## LLM Types (`llm_types.rs`)

**Purpose**: Defines strongly-typed enums for LLM providers and models with comprehensive metadata.

### Core Types

**LLMProvider**:
- Enum of supported providers: Anthropic, Gemini, OpenAI
- Methods: api_key_prefix(), display_name(), api_key_storage_key(), docs_url(), api_base_url()
- Provider-specific configuration and validation

**LLMModel**:
- Tagged enum with provider-specific model variants
- Methods: display_name(), model_id(), context_window(), max_output_tokens(), supports_tools(), supports_vision(), provider(), tier()
- Comprehensive model capabilities and metadata
- Serialization: provider field uses lowercase in JSON (rename_all = "lowercase")

**AnthropicModel**:
- ClaudeSonnet45 (claude-sonnet-4-5-20250929)
- ClaudeOpus41 (claude-opus-4-1-20250805)
- ClaudeSonnet4 (claude-sonnet-4-20250514)

**GeminiModel**:
- Gemini25Pro (gemini-2.5-pro)
- Gemini25Flash (gemini-2.5-flash)
- Gemini25FlashLite (gemini-2.5-flash-lite)

**OpenAIModel**:
- GPT41 (gpt-4.1)
- GPT41Mini (gpt-4.1-mini)
- O3 (o3)

**ModelTier**:
- Fast: Cheapest, fastest models (Flash Lite)
- Balanced: Good performance/cost balance (Sonnet 4, Flash, GPT-4.1)
- Premium: Most capable models (Sonnet 4.5, Opus 4.1, Pro, O3)

**Model Capabilities**:
- Context Windows:
  - Anthropic: 200K tokens (all models)
  - Gemini: 2M tokens (Pro), 1M tokens (Flash, Flash Lite)
  - OpenAI: 1M tokens (GPT-4.1, GPT-4.1-mini), 200K tokens (O3)
- Max Output Tokens:
  - Anthropic: 64K (Sonnet 4.5), 32K (Opus 4.1), 64K (Sonnet 4)
  - Gemini: 65K tokens (all 2.5 models)
  - OpenAI: 32K (GPT-4.1, GPT-4.1-mini), 100K (O3 reasoning model)

**LLMConfiguration**:
- Current provider, model, and API key status

**ModelInfo**:
- Frontend-friendly model information structure
- Includes all capabilities and metadata

### Benefits
- **Type Safety**: Can't mix providers and models
- **No Magic Strings**: Everything is enum-based
- **Centralized Metadata**: All model info in one place
- **Easy Extension**: Add providers/models by extending enums
- **Validation**: Built-in with enum variants

This models module provides the foundation for type-safe communication between frontend and backend components.