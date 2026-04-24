use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Union type for all possible interaction events
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum InteractionEvent {
    LlmContentReceived(LLMContentEvent),
    LlmThoughtsReceived(LLMThoughtsEvent),
    ToolExecutionStarted(ToolExecutionStartedEvent),
    ToolExecutionCompleted(ToolExecutionCompletedEvent),
    InteractionComplete(InteractionCompleteEvent),
    InteractionError(InteractionErrorEvent),
    InteractionCancelled(InteractionCancelledEvent),
}

/// Event emitted when Claude responds with content
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LLMContentEvent {
    /// Conversation ID this event belongs to
    pub conversation_id: i64,
    /// The assistant's response text
    pub content: String,
    /// Round number in the interaction (1, 2, etc.)
    pub interaction_round: u32,
    /// Whether this is the final content for this round
    pub is_final: bool,
    /// Optional thoughts if different from main content
    pub thoughts: Option<String>,
}

/// Event emitted when Claude's reasoning differs from main content
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LLMThoughtsEvent {
    /// Conversation ID this event belongs to
    pub conversation_id: i64,
    /// Claude's internal reasoning text
    pub thoughts: String,
    /// Round number in the interaction
    pub interaction_round: u32,
}

/// Event emitted when a tool begins execution
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolExecutionStartedEvent {
    /// Conversation ID this event belongs to
    pub conversation_id: i64,
    /// Unique execution ID for tracking this tool call
    pub tool_execution_id: String,
    /// The original tool use ID from Claude
    pub tool_use_id: String,
    /// Namespaced tool name
    pub tool_name: String,
    /// Tool parameters passed from Claude
    pub parameters: Value,
    /// Timestamp when execution started
    pub started_at: u64,
}

/// Event emitted when a tool completes execution
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolExecutionCompletedEvent {
    /// Conversation ID this event belongs to
    pub conversation_id: i64,
    /// Execution ID that matches the started event
    pub tool_execution_id: String,
    /// The original tool use ID from Claude
    pub tool_use_id: String,
    /// Namespaced tool name
    pub tool_name: String,
    /// Whether the tool executed successfully
    pub success: bool,
    /// Tool result data (present if success = true)
    pub result_data: Option<Value>,
    /// Error message (present if success = false)
    pub error_message: Option<String>,
    /// Execution time in milliseconds
    pub execution_time_ms: u64,
    /// Timestamp when execution completed
    pub completed_at: u64,
}

/// Event emitted when the entire interaction chain finishes
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InteractionCompleteEvent {
    /// Conversation ID this event belongs to
    pub conversation_id: i64,
    /// Total number of rounds in this interaction
    pub total_rounds: u32,
    /// Total number of tools executed
    pub total_tools_executed: u32,
    /// Whether the conversation is complete (no more tool calls needed)
    pub conversation_complete: bool,
    /// Summary of tool execution results
    pub tool_summary: Vec<ToolExecutionSummary>,
}

/// Event emitted for fatal interaction errors
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InteractionErrorEvent {
    /// Conversation ID this event belongs to
    pub conversation_id: i64,
    /// Error message
    pub error: String,
    /// Error type for categorization
    pub error_type: InteractionErrorType,
    /// Round number where error occurred
    pub interaction_round: u32,
    /// Additional context about the error
    pub context: Option<String>,
}

/// Summary of a tool execution for the completion event
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ToolExecutionSummary {
    /// Tool name
    pub tool_name: String,
    /// Execution status
    pub status: ToolExecutionStatus,
    /// Execution time in milliseconds
    pub execution_time_ms: u64,
    /// Brief description or error message
    pub description: String,
}

/// Tool execution status
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ToolExecutionStatus {
    Success,
    Error,
}

/// Event emitted when user cancels the interaction
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InteractionCancelledEvent {
    /// Conversation ID this event belongs to
    pub conversation_id: i64,
    /// Round number where cancellation occurred
    pub interaction_round: u32,
    /// Number of tools that were cancelled
    pub cancelled_tools: u32,
}

/// Event emitted when a conversation is updated (title or message count changes)
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationUpdatedEvent {
    /// Conversation ID that was updated
    pub conversation_id: i64,
    /// Updated conversation title
    pub title: String,
    /// Current total message count
    pub message_count: i32,
}

/// Types of interaction errors
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum InteractionErrorType {
    /// API call to Claude failed
    ApiError,
    /// Tool execution failed and couldn't continue
    ToolError,
    /// Configuration or setup error
    ConfigurationError,
    /// Parsing or data format error
    ParseError,
    /// Generic error
    Unknown,
}

// Helper structs for internal use during interaction processing

/// Internal state for tracking tool executions
#[derive(Debug, Clone)]
pub struct ToolExecutionTracker {
    pub execution_id: String,
    pub tool_use_id: String,
    pub tool_name: String,
    pub parameters: Value,
    pub started_at: u64,
    pub status: ToolExecutionStatus,
    pub result_data: Option<Value>,
    pub error_message: Option<String>,
    pub execution_time_ms: u64,
}

impl ToolExecutionTracker {
    pub fn new(tool_use_id: String, tool_name: String, parameters: Value) -> Self {
        let execution_id = uuid::Uuid::new_v4().to_string();
        let started_at = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;

        Self {
            execution_id,
            tool_use_id,
            tool_name,
            parameters,
            started_at,
            status: ToolExecutionStatus::Success, // Default, will be updated
            result_data: None,
            error_message: None,
            execution_time_ms: 0,
        }
    }

    pub fn mark_completed(&mut self, success: bool, result_data: Option<Value>, error_message: Option<String>) {
        let completed_at = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_millis() as u64;

        self.execution_time_ms = completed_at.saturating_sub(self.started_at);
        self.status = if success { ToolExecutionStatus::Success } else { ToolExecutionStatus::Error };
        self.result_data = result_data;
        self.error_message = error_message;
    }

    pub fn to_started_event(&self, conversation_id: i64) -> ToolExecutionStartedEvent {
        ToolExecutionStartedEvent {
            conversation_id,
            tool_execution_id: self.execution_id.clone(),
            tool_use_id: self.tool_use_id.clone(),
            tool_name: self.tool_name.clone(),
            parameters: self.parameters.clone(),
            started_at: self.started_at,
        }
    }

    pub fn to_summary(&self) -> ToolExecutionSummary {
        let description = match &self.status {
            ToolExecutionStatus::Success => format!("Completed in {}ms", self.execution_time_ms),
            ToolExecutionStatus::Error => self.error_message.clone().unwrap_or_else(|| "Unknown error".to_string()),
        };

        ToolExecutionSummary {
            tool_name: self.tool_name.clone(),
            status: self.status.clone(),
            execution_time_ms: self.execution_time_ms,
            description,
        }
    }
}