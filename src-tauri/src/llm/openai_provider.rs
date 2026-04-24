use anyhow::{anyhow, Result};
use async_trait::async_trait;
use reqwest::Client;
use serde_json::{json, Value};
use std::sync::atomic::{AtomicU32, Ordering};
use tokio::sync::watch;

use super::provider::{LLMProvider, LLMResponse, ToolCall};
use crate::mcp::NamespacedTool;
use crate::models::{LLMModel, OpenAIModel, LLMProvider as LLMProviderEnum};

static REQUEST_COUNTER: AtomicU32 = AtomicU32::new(0);

pub struct OpenAIProvider {
    client: Client,
    api_key: String,
    model: String,
    base_url: String,
}

impl OpenAIProvider {
    pub fn new(api_key: String) -> Self {
        Self {
            client: Client::new(),
            api_key,
            model: "gpt-4.1-mini".to_string(),
            base_url: LLMProviderEnum::OpenAI.api_base_url().to_string(),
        }
    }

    /// Check if the current model is an O-series reasoning model
    fn is_o_series(&self) -> bool {
        self.model.starts_with("o3") || self.model.starts_with("o4")
    }

    /// Translate internal Claude-format messages to OpenAI format
    /// Uses flat_map to expand tool results into multiple messages
    fn translate_messages(&self, messages: Vec<Value>) -> Vec<Value> {
        messages.iter().flat_map(|msg| {
            let role = msg["role"].as_str().unwrap_or("user");

            // Handle string content (simple case)
            if let Some(content_str) = msg["content"].as_str() {
                // O-series models use "developer" role instead of "system"
                let final_role = if role == "system" && self.is_o_series() {
                    "developer"
                } else {
                    role
                };

                return vec![json!({
                    "role": final_role,
                    "content": content_str
                })];
            }

            // Handle array content (complex case with tool_use/tool_result blocks)
            if let Some(content_array) = msg["content"].as_array() {
                let mut has_tool_calls = false;
                let mut has_tool_results = false;
                let mut text_content = String::new();
                let mut tool_calls_array = Vec::new();

                // First pass: determine what we have
                for item in content_array {
                    match item["type"].as_str() {
                        Some("text") => {
                            if let Some(text) = item["text"].as_str() {
                                text_content.push_str(text);
                            }
                        }
                        Some("tool_use") => {
                            has_tool_calls = true;
                            // Convert Claude tool_use to OpenAI tool_calls format
                            let id = item["id"].as_str().unwrap_or("call_unknown");
                            let name = item["name"].as_str().unwrap_or("unknown");
                            let input = &item["input"];

                            tool_calls_array.push(json!({
                                "id": id,
                                "type": "function",
                                "function": {
                                    "name": name,
                                    "arguments": serde_json::to_string(input).unwrap_or_else(|_| "{}".to_string())
                                }
                            }));
                        }
                        Some("tool_result") => {
                            has_tool_results = true;
                        }
                        _ => {}
                    }
                }

                // Build OpenAI message based on what we found
                if has_tool_calls && role == "assistant" {
                    // Assistant message with tool calls
                    let mut msg_obj = json!({
                        "role": "assistant",
                        "tool_calls": tool_calls_array
                    });

                    // Add content if there's text
                    if !text_content.is_empty() {
                        msg_obj["content"] = json!(text_content);
                    } else {
                        msg_obj["content"] = json!(null);
                    }

                    return vec![msg_obj];
                }

                if has_tool_results && role == "user" {
                    // OpenAI requires separate messages with role "tool" for EACH tool result
                    // Extract ALL tool results and create multiple messages
                    let tool_messages: Vec<Value> = content_array.iter()
                        .filter(|item| item["type"] == "tool_result")
                        .map(|item| {
                            let tool_use_id = item["tool_use_id"].as_str().unwrap_or("unknown");
                            let content = item["content"].clone();

                            // Extract text from content array if it exists
                            let content_text = if let Some(content_arr) = content.as_array() {
                                content_arr.iter()
                                    .filter(|c| c["type"] == "text")
                                    .filter_map(|c| c["text"].as_str())
                                    .collect::<Vec<_>>()
                                    .join("\n")
                            } else {
                                content.to_string()
                            };

                            json!({
                                "role": "tool",
                                "tool_call_id": tool_use_id,
                                "content": content_text
                            })
                        })
                        .collect();

                    return tool_messages;
                }

                // Fallback: simple text message
                vec![json!({
                    "role": role,
                    "content": if text_content.is_empty() { "[empty]".to_string() } else { text_content }
                })]
            } else {
                // Fallback for unknown format
                vec![json!({
                    "role": role,
                    "content": "[unknown content format]"
                })]
            }
        }).collect()
    }

    /// Parse OpenAI response to extract content and tool calls
    fn parse_response(&self, response: Value) -> Result<(String, Vec<ToolCall>)> {
        let choice = &response["choices"][0];
        let message = &choice["message"];

        // Extract text content
        let content = message["content"]
            .as_str()
            .unwrap_or("")
            .to_string();

        // Extract tool calls if present
        let mut tool_calls = Vec::new();
        if let Some(calls_array) = message["tool_calls"].as_array() {
            for call in calls_array {
                if call["type"] == "function" {
                    let id = call["id"].as_str()
                        .ok_or_else(|| anyhow!("Tool call missing id"))?;
                    let function = &call["function"];
                    let name = function["name"].as_str()
                        .ok_or_else(|| anyhow!("Function missing name"))?;

                    // Parse arguments JSON string to Value
                    let args_str = function["arguments"].as_str().unwrap_or("{}");
                    let input: Value = serde_json::from_str(args_str)
                        .unwrap_or_else(|_| json!({}));

                    tool_calls.push(ToolCall {
                        id: id.to_string(),
                        name: name.to_string(),
                        input,
                    });
                }
            }
        }

        Ok((content, tool_calls))
    }

    /// Format conversation history for logging (similar to Gemini provider)
    fn format_conversation_for_log(&self, messages: &[Value]) -> String {
        let mut output = String::new();

        for msg in messages {
            let role = msg["role"].as_str().unwrap_or("UNKNOWN");

            if let Some(content_str) = msg["content"].as_str() {
                let truncated = if content_str.len() > 50 {
                    format!("{}...", &content_str[..50])
                } else {
                    content_str.to_string()
                };
                output.push_str(&format!("  └─ {}: \"{}\"\n", role, truncated));
            } else if msg.get("tool_calls").is_some() {
                output.push_str(&format!("  └─ {}: [Tool Calls]\n", role));
            } else {
                output.push_str(&format!("  └─ {}: [Complex Message]\n", role));
            }
        }

        output
    }

    /// Format tool calls for logging
    fn format_tool_calls_for_log(&self, tool_calls: &[ToolCall]) -> String {
        if tool_calls.is_empty() {
            return String::from("  └─ None\n");
        }

        let mut output = String::new();
        for call in tool_calls {
            output.push_str(&format!("  └─ {}()\n", call.name));
        }

        output
    }

    /// Sanitize JSON Schema for OpenAI compatibility
    /// Fixes common MCP tool schema issues that break OpenAI function calling
    fn sanitize_schema_for_openai(&self, schema: &mut Value) {
        if let Some(obj) = schema.as_object_mut() {
            // 1. Remove unsupported union keywords - OpenAI doesn't support these
            obj.remove("oneOf");
            obj.remove("anyOf");
            obj.remove("allOf");
            obj.remove("$ref");

            // 2. Fix multi-type arrays - only ["type", "null"] supported
            if let Some(type_val) = obj.get("type") {
                if let Some(type_array) = type_val.as_array() {
                    // Only allow [type, "null"] pattern
                    if type_array.len() > 2 || (type_array.len() == 2 && !type_array.contains(&json!("null"))) {
                        // Take first non-null type
                        let first_type = type_array.iter()
                            .find(|t| t.as_str() != Some("null"))
                            .cloned()
                            .unwrap_or_else(|| json!("string"));
                        obj.insert("type".to_string(), first_type);
                    }
                }
            }

            // 3. Ensure objects have properties field (required by OpenAI)
            if obj.get("type").and_then(|t| t.as_str()) == Some("object") {
                if !obj.contains_key("properties") {
                    obj.insert("properties".to_string(), json!({}));
                }

                // 4. Add additionalProperties: false for strict mode
                if !obj.contains_key("additionalProperties") {
                    obj.insert("additionalProperties".to_string(), json!(false));
                }

                // 5. Ensure required array exists
                if !obj.contains_key("required") {
                    obj.insert("required".to_string(), json!([]));
                }
            }

            // 6. Fix array parameters - ensure items field exists
            if obj.get("type").and_then(|t| t.as_str()) == Some("array") {
                if !obj.contains_key("items") {
                    obj.insert("items".to_string(), json!({"type": "string"}));
                }
            }

            // 7. Recursively clean properties
            if let Some(properties) = obj.get_mut("properties").and_then(|p| p.as_object_mut()) {
                for (_key, value) in properties.iter_mut() {
                    self.sanitize_schema_for_openai(value);
                }
            }

            // 8. Recursively clean items
            if let Some(items) = obj.get_mut("items") {
                self.sanitize_schema_for_openai(items);
            }

            // 9. Recursively clean nested schemas in arrays
            if let Some(items_array) = obj.get_mut("items").and_then(|i| i.as_array_mut()) {
                for item in items_array.iter_mut() {
                    self.sanitize_schema_for_openai(item);
                }
            }
        }
    }
}

#[async_trait]
impl LLMProvider for OpenAIProvider {
    async fn call_api(
        &self,
        messages: Vec<Value>,
        tools: Option<Vec<Value>>,
        system_prompt: Option<String>,
        tool_choice: Option<Value>,
        mut cancel_receiver: watch::Receiver<bool>,
    ) -> Result<LLMResponse> {
        let url = format!("{}/chat/completions", self.base_url);

        let request_id = REQUEST_COUNTER.fetch_add(1, Ordering::SeqCst) + 1;
        let start_time = std::time::Instant::now();

        // Log request summary
        log::info!("🚀 OpenAI API Request #{}:", request_id);
        log::info!("📊 Tools: {} available", tools.as_ref().map_or(0, |t| t.len()));

        // OpenAI uses system message in messages array
        // O-series models use "developer" role instead of "system"
        let mut openai_messages = Vec::new();
        if let Some(system) = system_prompt {
            let system_role = if self.is_o_series() { "developer" } else { "system" };
            openai_messages.push(json!({
                "role": system_role,
                "content": system
            }));
        }

        // Translate messages from Claude format to OpenAI format
        let translated = self.translate_messages(messages.clone());
        openai_messages.extend(translated);

        log::info!("📜 Conversation ({} messages):", openai_messages.len());
        log::info!("{}", self.format_conversation_for_log(&openai_messages));

        // Build request body
        let mut body = json!({
            "model": self.model,
            "messages": openai_messages,
            "temperature": 0.7,
        });

        // O-series models require max_completion_tokens, others use max_tokens
        if self.is_o_series() {
            body["max_completion_tokens"] = json!(100_000);
        } else {
            body["max_tokens"] = json!(32_000);
        }

        // Add tools if provided - convert from Anthropic format to OpenAI format
        if let Some(tools_array) = tools {
            if !tools_array.is_empty() {
                // Convert tools from Anthropic format to OpenAI format
                let openai_tools: Vec<Value> = tools_array.iter().map(|tool| {
                    // Extract Anthropic tool fields (name, description, input_schema)
                    let name = tool.get("name").and_then(|n| n.as_str()).unwrap_or("unknown");
                    let description = tool.get("description").and_then(|d| d.as_str()).unwrap_or("");
                    let mut parameters = tool.get("input_schema").cloned().unwrap_or_else(|| json!({}));

                    // Apply schema sanitization for OpenAI compatibility
                    self.sanitize_schema_for_openai(&mut parameters);

                    // Convert to OpenAI format
                    json!({
                        "type": "function",
                        "function": {
                            "name": name,
                            "description": description,
                            "parameters": parameters
                        }
                    })
                }).collect();

                body["tools"] = json!(openai_tools);
                log::info!("🔧 Converted {} tools from Anthropic to OpenAI format", openai_tools.len());

                // Handle tool_choice - OpenAI uses different format than Claude
                if let Some(choice) = tool_choice {
                    // Convert Claude format {type: "tool", name: "X"} to OpenAI format
                    if let Some(tool_name) = choice.get("name").and_then(|n| n.as_str()) {
                        body["tool_choice"] = json!({
                            "type": "function",
                            "function": {
                                "name": tool_name
                            }
                        });
                        log::info!("🎯 Forced tool choice: {}", tool_name);
                    } else {
                        log::warn!("⚠️ Invalid tool_choice format, using 'auto'");
                        body["tool_choice"] = json!("auto");
                    }
                } else {
                    body["tool_choice"] = json!("auto");
                }
            }
        }

        // Call API with cancellation support
        tokio::select! {
            response_result = self.client
                .post(&url)
                .header("Authorization", format!("Bearer {}", self.api_key))
                .header("Content-Type", "application/json")
                .json(&body)
                .send() => {

                let response = response_result?;

                if !response.status().is_success() {
                    let error_text = response.text().await?;
                    let elapsed = start_time.elapsed();
                    log::error!("❌ OpenAI API Request #{} failed after {:.1}s", request_id, elapsed.as_secs_f64());
                    return Err(anyhow!("OpenAI API error: {}", error_text));
                }

                let response_json: Value = response.json().await?;
                let (content, tool_calls) = self.parse_response(response_json.clone())?;

                let elapsed = start_time.elapsed();

                // Log response summary
                log::info!("✅ OpenAI API Response #{}", request_id);
                log::info!("📝 Content: \"{}\"",
                    if content.chars().count() > 50 {
                        let truncated: String = content.chars().take(50).collect();
                        format!("{}...", truncated)
                    } else {
                        content.clone()
                    }
                );
                log::info!("🔧 Tool Calls ({}):", tool_calls.len());
                log::info!("{}", self.format_tool_calls_for_log(&tool_calls));
                log::info!("⏱️  Response time: {:.1}s", elapsed.as_secs_f64());

                Ok(LLMResponse {
                    content,
                    thoughts: None, // OpenAI doesn't separate thoughts
                    tool_calls,
                    _raw_response: response_json,
                })
            }
            _ = cancel_receiver.changed() => {
                if *cancel_receiver.borrow() {
                    let elapsed = start_time.elapsed();
                    log::info!("🛑 OpenAI API Request #{} cancelled after {:.1}s", request_id, elapsed.as_secs_f64());
                    Err(anyhow!("API call cancelled by user"))
                } else {
                    Err(anyhow!("Unexpected cancellation signal"))
                }
            }
        }
    }

    fn convert_tools(&self, tools: &[NamespacedTool]) -> Vec<Value> {
        tools.iter().map(|tool| {
            let mut parameters = tool.tool.input_schema.clone();

            // Apply comprehensive schema sanitization for OpenAI compatibility
            self.sanitize_schema_for_openai(&mut parameters);

            json!({
                "type": "function",
                "function": {
                    "name": tool.namespaced_name,
                    "description": tool.tool.description,
                    "parameters": parameters
                }
            })
        }).collect()
    }

    fn reconstruct_content(&self, content: &str, tool_calls: &[ToolCall]) -> Vec<Value> {
        // Return Claude format for internal consistency
        let mut content_blocks = vec![];

        if !content.is_empty() {
            content_blocks.push(json!({
                "type": "text",
                "text": content
            }));
        }

        for tool_call in tool_calls {
            content_blocks.push(json!({
                "type": "tool_use",
                "id": tool_call.id,
                "name": tool_call.name,
                "input": tool_call.input
            }));
        }

        content_blocks
    }

    fn model(&self) -> LLMModel {
        // Return the model based on the current model string
        match self.model.as_str() {
            "gpt-4.1" => LLMModel::OpenAI(OpenAIModel::GPT41),
            "gpt-4.1-mini" => LLMModel::OpenAI(OpenAIModel::GPT41Mini),
            "o3" => LLMModel::OpenAI(OpenAIModel::O3),
            _ => LLMModel::OpenAI(OpenAIModel::GPT41Mini), // Default fallback
        }
    }
}
