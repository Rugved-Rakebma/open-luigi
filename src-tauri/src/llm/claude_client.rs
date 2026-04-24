use anyhow::{Result, anyhow};
use serde_json::Value;
use reqwest::Client;
use crate::models::{ToolCall, LLMProvider};

/// Pure Claude API client with response parsing utilities
pub struct ClaudeApiClient {
    client: Client,
    api_key: String,
    model: String,
    base_url: String,
}

/// Parsed response from Claude API
#[derive(Debug, Clone)]
pub struct ClaudeResponse {
    /// Main text content from the response
    pub content: String,
    /// Separate thoughts if different from main content
    pub thoughts: Option<String>,
    /// Tool calls requested by Claude
    pub tool_calls: Vec<ToolCall>,
    /// Raw API response for debugging
    pub _raw_response: Value,
}

impl ClaudeApiClient {
    /// Create a new Claude API client
    pub fn new(api_key: String) -> Self {
        Self {
            client: Client::new(),
            api_key,
            model: "claude-sonnet-4-20250514".to_string(),
            base_url: LLMProvider::Anthropic.api_base_url().to_string(),
        }
    }

    /// Call Claude API with conversation history and tools
    pub async fn call_claude_api(
        &self,
        messages: Vec<Value>,
        tools: Option<Vec<Value>>,
        system_prompt: Option<String>,
        tool_choice: Option<Value>,
    ) -> Result<ClaudeResponse> {
        let mut request_body = serde_json::json!({
            "model": self.model,
            "max_tokens": 4096,
            "messages": messages
        });

        // Add system prompt if provided
        if let Some(system) = system_prompt {
            request_body["system"] = serde_json::json!(system);
        }

        // Log before we move tools
        log::info!("🚀 Claude API Request:");
        log::info!("📊 Tools: {} available", tools.as_ref().map_or(0, |t| t.len()));

        // Add tools if provided
        if let Some(tools) = tools {
            if !tools.is_empty() {
                request_body["tools"] = Value::Array(tools);
            }
        }

        // Add tool_choice if provided (for forcing specific tool execution)
        if let Some(choice) = tool_choice {
            request_body["tool_choice"] = choice;
            log::info!("🎯 Forced tool choice: {:?}", request_body["tool_choice"]);
        }
        log::info!("📜 Conversation ({} messages):", messages.len());
        for msg in &messages {
            if let Some(role) = msg.get("role").and_then(|r| r.as_str()) {
                if let Some(content) = msg.get("content") {
                    if content.is_string() {
                        let content_str = content.as_str().unwrap_or("");
                        let preview = if content_str.len() > 50 {
                            format!("{}...", &content_str[..50])
                        } else {
                            content_str.to_string()
                        };
                        log::info!("  └─ {}: \"{}\"", role, preview);
                    } else if content.is_array() {
                        // Handle complex content - extract file information if present
                        if let Some(arr) = content.as_array() {
                            let mut _text_blocks = 0;
                            let mut files: Vec<String> = Vec::new();

                            for item in arr {
                                if let Some(item_type) = item.get("type").and_then(|t| t.as_str()) {
                                    if item_type == "text" {
                                        _text_blocks += 1;
                                        // Try to extract file names from text blocks
                                        if let Some(text) = item.get("text").and_then(|t| t.as_str()) {
                                            // Look for file pattern
                                            if text.starts_with("--- File: ") && text.contains(" ---") {
                                                if let Some(end_idx) = text.find(" ---") {
                                                    let file_name = &text[10..end_idx];
                                                    files.push(file_name.to_string());
                                                }
                                            }
                                        }
                                    }
                                }
                            }

                            if !files.is_empty() {
                                log::info!("  └─ {}: [message + {} files: {}]",
                                    role, files.len(), files.join(", "));
                            } else {
                                log::info!("  └─ {}: [complex content with {} items]",
                                    role, arr.len());
                            }
                        }
                    }
                }
            }
        }

        let response = self.client
            .post(&self.base_url)
            .header("Content-Type", "application/json")
            .header("x-api-key", &self.api_key)
            .header("anthropic-version", "2023-06-01")
            .json(&request_body)
            .send()
            .await
            .map_err(|e| anyhow!("Request failed: {}", e))?;

        if !response.status().is_success() {
            let error_text = response.text().await.unwrap_or_else(|_| "Unknown error".to_string());
            return Err(anyhow!("API request failed: {}", error_text));
        }

        let response_text = response.text().await
            .map_err(|e| anyhow!("Failed to read response: {}", e))?;

        let response_json: Value = serde_json::from_str(&response_text)
            .map_err(|e| anyhow!("Failed to parse JSON: {}", e))?;

        let parsed_response = self.parse_claude_response(response_json)?;
        
        // Log response details
        log::info!("✅ Claude API Response");
        log::info!("📝 Content: \"{}\"", if parsed_response.content.chars().count() > 50 {
            let truncated: String = parsed_response.content.chars().take(50).collect();
            format!("{}...", truncated)
        } else {
            parsed_response.content.clone()
        });
        log::info!("🔧 Tool Calls ({}):", parsed_response.tool_calls.len());
        if parsed_response.tool_calls.is_empty() {
            log::info!("  └─ None");
        } else {
            for tc in &parsed_response.tool_calls {
                log::info!("  └─ {}()", tc.name);
            }
        }
        
        Ok(parsed_response)
    }

    /// Parse Claude API response into structured data
    pub fn parse_claude_response(&self, response: Value) -> Result<ClaudeResponse> {
        let content = self.extract_content_and_thoughts(&response);
        let tool_calls = self.extract_tool_calls(&response)?;

        Ok(ClaudeResponse {
            content: content.text,
            thoughts: content.thoughts,
            tool_calls,
            _raw_response: response,
        })
    }

    /// Extract text content and thoughts from Claude response
    pub fn extract_content_and_thoughts(&self, response: &Value) -> ContentAndThoughts {
        let mut main_content = String::new();
        let mut thoughts: Option<String> = None;

        if let Some(content_array) = response.get("content").and_then(|c| c.as_array()) {
            for block in content_array {
                if let Some(block_type) = block.get("type").and_then(|t| t.as_str()) {
                    match block_type {
                        "text" => {
                            if let Some(text) = block.get("text").and_then(|t| t.as_str()) {
                                // Simple heuristic: if text starts with thinking patterns, treat as thoughts
                                if text.trim_start().starts_with("Let me think") ||
                                   text.trim_start().starts_with("I need to") ||
                                   text.trim_start().starts_with("First, I'll") {
                                    thoughts = Some(text.to_string());
                                } else {
                                    main_content.push_str(text);
                                }
                            }
                        }
                        _ => {} // Handle other block types if needed
                    }
                }
            }
        }

        ContentAndThoughts {
            text: main_content,
            thoughts,
        }
    }

    /// Extract tool calls from Claude response
    pub fn extract_tool_calls(&self, response: &Value) -> Result<Vec<ToolCall>> {
        let mut tool_calls = Vec::new();
        
        if let Some(content_array) = response.get("content").and_then(|c| c.as_array()) {
            for block in content_array {
                if block.get("type").and_then(|t| t.as_str()) == Some("tool_use") {
                    let id = block.get("id")
                        .and_then(|i| i.as_str())
                        .ok_or_else(|| anyhow!("Tool use block missing id"))?;
                    let name = block.get("name")
                        .and_then(|n| n.as_str())
                        .ok_or_else(|| anyhow!("Tool use block missing name"))?;
                    let input = block.get("input")
                        .ok_or_else(|| anyhow!("Tool use block missing input"))?;

                    tool_calls.push(ToolCall {
                        id: id.to_string(),
                        name: name.to_string(),
                        input: input.clone(),
                    });

                    log::info!("🔧 Found tool call: {} (id: {})", name, id);
                }
            }
        }
        
        Ok(tool_calls)
    }

    /// Reconstruct assistant content for follow-up API calls
    pub fn reconstruct_assistant_content(&self, content: &str, tool_calls: &[ToolCall]) -> Vec<Value> {
        let mut content_blocks = vec![];
        
        // Add text content if present
        if !content.is_empty() {
            content_blocks.push(serde_json::json!({
                "type": "text",
                "text": content
            }));
        }
        
        // Add tool use blocks
        for tool_call in tool_calls {
            content_blocks.push(serde_json::json!({
                "type": "tool_use",
                "id": tool_call.id,
                "name": tool_call.name,
                "input": tool_call.input
            }));
        }
        
        content_blocks
    }

}

/// Helper struct for content and thoughts extraction
#[derive(Debug, Clone)]
pub struct ContentAndThoughts {
    pub text: String,
    pub thoughts: Option<String>,
}

/// Tool result structure for API calls
#[derive(Debug, Clone)]
pub struct ToolResultForApi {
    pub tool_use_id: String,
    #[allow(dead_code)]
    pub success: bool,
    pub data: Option<Value>,
    pub error: Option<String>,
}

impl From<&crate::models::interaction_events::ToolExecutionTracker> for ToolResultForApi {
    fn from(tracker: &crate::models::interaction_events::ToolExecutionTracker) -> Self {
        Self {
            tool_use_id: tracker.tool_use_id.clone(),
            success: matches!(tracker.status, crate::models::interaction_events::ToolExecutionStatus::Success),
            data: tracker.result_data.clone(),
            error: tracker.error_message.clone(),
        }
    }
}