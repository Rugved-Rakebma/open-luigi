use anyhow::{anyhow, Result};
use async_trait::async_trait;
use reqwest::Client;
use serde_json::{json, Value};
use uuid::Uuid;
use std::sync::atomic::{AtomicU32, Ordering};
use tokio::sync::watch;

use super::provider::{LLMProvider, LLMResponse, ToolCall};
use crate::mcp::NamespacedTool;
use crate::models::{LLMModel, GeminiModel, LLMProvider as LLMProviderEnum};

static REQUEST_COUNTER: AtomicU32 = AtomicU32::new(0);

pub struct GeminiProvider {
    client: Client,
    api_key: String,
    model: String,
    base_url: String,
}

impl GeminiProvider {
    pub fn new(api_key: String) -> Self {
        Self {
            client: Client::new(),
            api_key,
            model: "gemini-2.5-flash".to_string(), // Use Gemini 2.5 Flash
            base_url: LLMProviderEnum::Gemini.api_base_url().to_string(),
        }
    }

    fn translate_messages(&self, messages: Vec<Value>) -> Vec<Value> {
        // First pass: collect tool names from previous messages
        let mut tool_id_to_name: std::collections::HashMap<String, String> = std::collections::HashMap::new();
        for msg in &messages {
            if let Some(content_array) = msg["content"].as_array() {
                for content_item in content_array {
                    if content_item["type"] == "tool_use" {
                        if let (Some(id), Some(name)) = (
                            content_item["id"].as_str(),
                            content_item["name"].as_str()
                        ) {
                            tool_id_to_name.insert(id.to_string(), name.to_string());
                        }
                    }
                }
            }
        }
        
        // Second pass: translate messages
        let tool_id_to_name_ref = &tool_id_to_name;
        messages.iter().map(move |msg| {
            let role = msg["role"].as_str().unwrap_or("user");
            
            // Handle different content types
            if let Some(content_str) = msg["content"].as_str() {
                // Simple text content
                let gemini_role = match role {
                    "user" => "USER",
                    "assistant" => "MODEL",
                    "system" => "USER", // Gemini doesn't have system role, use USER with context
                    _ => "USER",
                };

                json!({
                    "role": gemini_role,
                    "parts": [{
                        "text": if role == "system" {
                            format!("System: {}", content_str)
                        } else {
                            content_str.to_string()
                        }
                    }]
                })
            } else if let Some(content_array) = msg["content"].as_array() {
                // Complex content (e.g., tool results from Claude format)
                let mut parts = Vec::new();
                
                for content_item in content_array {
                    if content_item["type"] == "text" {
                        parts.push(json!({
                            "text": content_item["text"].as_str().unwrap_or("")
                        }));
                    } else if content_item["type"] == "tool_use" {
                        // Convert Claude tool use to Gemini function call
                        parts.push(json!({
                            "functionCall": {
                                "name": content_item["name"].as_str().unwrap_or(""),
                                "args": content_item["input"]
                            }
                        }));
                    } else if content_item["type"] == "tool_result" {
                        // Convert Claude tool result to Gemini function response
                        let tool_name = if let Some(tool_use_id) = content_item.get("tool_use_id").and_then(|id| id.as_str()) {
                            tool_id_to_name_ref.get(tool_use_id).cloned().unwrap_or_else(|| {
                                log::warn!("Could not find tool name for tool_use_id: {}", tool_use_id);
                                "unknown".to_string()
                            })
                        } else {
                            "unknown".to_string()
                        };
                        
                        // Check if this is an error response
                        let is_error = content_item.get("is_error")
                            .and_then(|e| e.as_bool())
                            .unwrap_or(false);
                        
                        // Format response according to Gemini API requirements
                        let response = if is_error {
                            json!({
                                "result": json!({
                                    "error": content_item["content"]
                                })
                            })
                        } else {
                            json!({
                                "result": content_item["content"]
                            })
                        };
                        
                        parts.push(json!({
                            "functionResponse": {
                                "name": tool_name,
                                "response": response
                            }
                        }));
                    }
                }
                
                let gemini_role = match role {
                    "user" if parts.iter().any(|p| p.get("functionResponse").is_some()) => "FUNCTION",
                    "user" => "USER", 
                    "assistant" => "MODEL",
                    _ => "USER",
                };
                
                // Ensure parts is never empty for Gemini
                if parts.is_empty() {
                    parts.push(json!({"text": ""}));
                }
                
                json!({
                    "role": gemini_role,
                    "parts": parts
                })
            } else {
                // Fallback
                json!({
                    "role": "USER",
                    "parts": [{"text": "[Empty message]"}]
                })
            }
        }).collect()
    }

    fn translate_tools(&self, tools: Vec<Value>) -> Vec<Value> {
        tools.iter().map(|tool| {
            let mut parameters = tool["parameters"].clone();
            
            // IMPORTANT: Gemini has strict requirements for tool parameter schemas
            // This method cleans MCP tool schemas to be Gemini-compatible
            
            // 1. Remove JSON Schema meta-fields that Gemini doesn't support
            // These fields are for validation tooling, not for the LLM
            if let Some(params_obj) = parameters.as_object_mut() {
                params_obj.remove("$schema");          // JSON Schema version identifier
                params_obj.remove("additionalProperties"); // Controls extra properties
            }
            
            // 2. Fix format fields for string parameters
            // Gemini ONLY supports format values of "enum" or "date-time" for strings
            // Other formats like "uuid", "uri", "email" must be removed
            // This must be done recursively as formats can be nested in complex schemas
            self.clean_schema_for_gemini(&mut parameters);
            
            // 3. Fix array parameters - Gemini requires 'items' field for all arrays
            // MCP tools sometimes omit this, so we add a generic string items field
            if let Some(properties) = parameters.get_mut("properties").and_then(|p| p.as_object_mut()) {
                for (_key, value) in properties.iter_mut() {
                    if let Some(type_val) = value.get("type").and_then(|t| t.as_str()) {
                        if type_val == "array" && value.get("items").is_none() {
                            // Add a generic items field for arrays without it
                            value.as_object_mut().unwrap().insert(
                                "items".to_string(),
                                json!({"type": "string"})
                            );
                        }
                    }
                }
            }
            
            // Return the cleaned tool definition
            json!({
                "name": tool["name"],
                "description": tool["description"],
                "parameters": parameters
            })
        }).collect()
    }

    fn parse_response(&self, response: Value) -> Result<(String, Vec<ToolCall>)> {
        let candidates = response["candidates"]
            .as_array()
            .ok_or_else(|| anyhow!("No candidates in Gemini response"))?;
        
        if candidates.is_empty() {
            return Err(anyhow!("Empty candidates array in Gemini response"));
        }

        let candidate = &candidates[0];
        let content = &candidate["content"];
        let parts = content["parts"]
            .as_array()
            .ok_or_else(|| anyhow!("No parts in candidate content"))?;

        let mut text_content = String::new();
        let mut tool_calls = Vec::new();

        for part in parts {
            if let Some(text) = part["text"].as_str() {
                text_content.push_str(text);
            }
            
            if let Some(function_call) = part.get("functionCall") {
                let name = function_call["name"]
                    .as_str()
                    .ok_or_else(|| anyhow!("Function call missing name"))?;
                
                let args = function_call.get("args")
                    .cloned()
                    .unwrap_or_else(|| json!({}));
                
                tool_calls.push(ToolCall {
                    id: format!("call_{}", Uuid::new_v4()),
                    name: name.to_string(),
                    input: args,
                });
            }
        }

        Ok((text_content.trim().to_string(), tool_calls))
    }
}

#[async_trait]
impl LLMProvider for GeminiProvider {
    async fn call_api(
        &self,
        messages: Vec<Value>,
        tools: Option<Vec<Value>>,
        system_prompt: Option<String>,
        tool_choice: Option<Value>,
        mut cancel_receiver: watch::Receiver<bool>,
    ) -> Result<LLMResponse> {
        let url = format!("{}/models/{}:generateContent?key={}", self.base_url, self.model, self.api_key);

        let request_id = REQUEST_COUNTER.fetch_add(1, Ordering::SeqCst) + 1;
        let start_time = std::time::Instant::now();

        // Log request summary
        log::info!("🚀 Gemini API Request #{}:", request_id);
        log::info!("📊 Tools: {} available", tools.as_ref().map_or(0, |t| t.len()));

        // Gemini doesn't support forced tool execution - log warning if attempted
        if tool_choice.is_some() {
            log::warn!("⚠️ Gemini doesn't support forced tool execution (tool_choice parameter ignored)");
            log::warn!("⚠️ Relying on system prompt instructions to encourage tool usage");
        }

        log::info!("📜 Conversation ({} messages):", messages.len());
        log::info!("{}", self.format_conversation_for_log(&messages));
        
        let translated_messages = self.translate_messages(messages);
        
        let generation_config = json!({
            "temperature": 0.7,
            "maxOutputTokens": 8192,
            "topP": 0.95,
            "topK": 40,
        });

        let mut body = json!({
            "contents": translated_messages,
            "generationConfig": generation_config
        });

        // Add system instruction at the root level if provided
        // Gemini expects systemInstruction as a Content object with parts
        if let Some(system) = system_prompt {
            body["systemInstruction"] = json!({
                "parts": [{
                    "text": system
                }]
            });
        }

        if let Some(tools_array) = tools {
            if !tools_array.is_empty() {
                body["tools"] = json!([{
                    "function_declarations": self.translate_tools(tools_array)
                }]);
            }
        }


        // Use tokio::select to handle cancellation
        tokio::select! {
            response_result = self.client
                .post(&url)
                .header("Content-Type", "application/json")
                .json(&body)
                .send() => {
                    
                let response = response_result?;
                
                if !response.status().is_success() {
                    let error_text = response.text().await?;
                    let elapsed = start_time.elapsed();
                    log::error!("❌ Gemini API Request #{} failed after {:.1}s", request_id, elapsed.as_secs_f64());
                    return Err(anyhow!("Gemini API error: {}", error_text));
                }

                let response_json: Value = response.json().await?;
                let (content, tool_calls) = self.parse_response(response_json.clone())?;
                
                let elapsed = start_time.elapsed();
                
                // Log response summary
                log::info!("✅ Gemini API Response #{}", request_id);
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
                    thoughts: None, // Gemini doesn't separate thoughts
                    tool_calls,
                    _raw_response: response_json,
                })
            }
            _ = cancel_receiver.changed() => {
                if *cancel_receiver.borrow() {
                    let elapsed = start_time.elapsed();
                    log::info!("🛑 Gemini API Request #{} cancelled after {:.1}s", request_id, elapsed.as_secs_f64());
                    Err(anyhow!("API call cancelled by user"))
                } else {
                    Err(anyhow!("Unexpected cancellation signal"))
                }
            }
        }
    }

    fn convert_tools(&self, tools: &[NamespacedTool]) -> Vec<Value> {
        tools.iter().map(|tool| {
            json!({
                "name": tool.namespaced_name,
                "description": tool.tool.description,
                "parameters": tool.tool.input_schema
            })
        }).collect()
    }

    fn reconstruct_content(&self, content: &str, tool_calls: &[ToolCall]) -> Vec<Value> {
        let mut content_blocks = vec![];
        
        // Add text content if present
        if !content.is_empty() {
            content_blocks.push(json!({
                "type": "text",
                "text": content
            }));
        }
        
        // Add tool use blocks in Claude format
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
        // Default to Gemini 2.5 Flash for now
        // TODO: Make this configurable
        LLMModel::Gemini(GeminiModel::Gemini25Flash)
    }
}

impl GeminiProvider {
    /// Recursively clean schema for Gemini compatibility
    /// Removes unsupported fields and fixes format restrictions
    fn clean_schema_for_gemini(&self, schema: &mut Value) {
        match schema {
            Value::Object(map) => {
                // 1. Remove unsupported union keywords - Gemini doesn't support these
                map.remove("oneOf");
                map.remove("anyOf");
                map.remove("allOf");

                // 2. Remove numerical constraints - Gemini doesn't support these
                map.remove("minimum");
                map.remove("maximum");
                map.remove("exclusiveMinimum");
                map.remove("exclusiveMaximum");

                // 3. Remove other unsupported keywords
                map.remove("default");
                map.remove("optional");

                // 4. Fix multi-type arrays - Gemini prefers nullable over type arrays
                if let Some(type_val) = map.get("type") {
                    if let Some(type_array) = type_val.as_array() {
                        // Convert ["type", "null"] to type with nullable: true
                        if type_array.len() == 2 && type_array.contains(&json!("null")) {
                            let non_null_type = type_array.iter()
                                .find(|t| t.as_str() != Some("null"))
                                .cloned()
                                .unwrap_or_else(|| json!("string"));
                            map.insert("type".to_string(), non_null_type);
                            map.insert("nullable".to_string(), json!(true));
                        } else if type_array.len() > 1 {
                            // Multiple non-null types - take first
                            let first_type = type_array.get(0).cloned().unwrap_or_else(|| json!("string"));
                            map.insert("type".to_string(), first_type);
                        }
                    }
                }

                // 5. Check if this is a string type with format
                if let (Some(Value::String(type_val)), Some(format_val)) =
                    (map.get("type"), map.get("format")) {
                    if type_val == "string" {
                        // Only keep format if it's enum or date-time
                        if let Some(format_str) = format_val.as_str() {
                            if format_str != "enum" && format_str != "date-time" {
                                map.remove("format");
                            }
                        }
                    }
                }

                // 6. Limit enum size to avoid Gemini errors
                if let Some(enum_val) = map.get_mut("enum") {
                    if let Some(enum_array) = enum_val.as_array_mut() {
                        if enum_array.len() > 120 {
                            log::warn!("Truncating enum with {} values to 120 for Gemini compatibility", enum_array.len());
                            enum_array.truncate(120);
                        }
                    }
                }

                // 7. Recursively clean all nested objects
                for (_key, value) in map.iter_mut() {
                    self.clean_schema_for_gemini(value);
                }
            }
            Value::Array(arr) => {
                // Recursively clean all array elements
                for value in arr.iter_mut() {
                    self.clean_schema_for_gemini(value);
                }
            }
            _ => {} // Other types don't need cleaning
        }
    }

    /// Format conversation history for logging
    fn format_conversation_for_log(&self, messages: &[Value]) -> String {
        let mut output = String::new();
        
        // First, build tool_id to name mapping like we do in translate_messages
        let mut tool_id_to_name: std::collections::HashMap<String, String> = std::collections::HashMap::new();
        for msg in messages {
            if let Some(content_array) = msg["content"].as_array() {
                for content_item in content_array {
                    if content_item["type"] == "tool_use" {
                        if let (Some(id), Some(name)) = (
                            content_item["id"].as_str(),
                            content_item["name"].as_str()
                        ) {
                            tool_id_to_name.insert(id.to_string(), name.to_string());
                        }
                    }
                }
            }
        }
        
        for msg in messages {
            let role = msg["role"].as_str().unwrap_or("UNKNOWN");
            
            // Handle string content
            if let Some(content_str) = msg["content"].as_str() {
                let truncated = if content_str.len() > 50 {
                    format!("{}...", &content_str[..50])
                } else {
                    content_str.to_string()
                };
                output.push_str(&format!("  └─ {}: \"{}\"\n", role, truncated));
            } 
            // Handle array content (tool calls/results)
            else if let Some(content_array) = msg["content"].as_array() {
                let mut main_text = String::new();
                let mut tool_calls = Vec::new();
                let mut tool_results = Vec::new();
                
                for item in content_array {
                    match item["type"].as_str() {
                        Some("text") => {
                            if let Some(text) = item["text"].as_str() {
                                main_text = if text.len() > 50 {
                                    format!("{}...", &text[..50])
                                } else {
                                    text.to_string()
                                };
                            }
                        }
                        Some("tool_use") => {
                            let name = item["name"].as_str().unwrap_or("unknown");
                            tool_calls.push(format!("🔧 {} (pending)", name));
                        }
                        Some("tool_result") => {
                            let tool_id = item["tool_use_id"].as_str().unwrap_or("unknown");
                            let is_error = item.get("is_error").and_then(|e| e.as_bool()).unwrap_or(false);
                            let icon = if is_error { "❌" } else { "✅" };
                            
                            // Try to extract a summary of the result
                            let content = item["content"].as_str().unwrap_or("...");
                            let summary = if content.chars().count() > 50 {
                                let truncated: String = content.chars().take(50).collect();
                                format!("{}...", truncated)
                            } else {
                                content.to_string()
                            };
                            
                            // Show tool name if we can find it
                            let tool_display = if let Some(tool_name) = tool_id_to_name.get(tool_id) {
                                tool_name.to_string()
                            } else {
                                tool_id.to_string()
                            };
                            tool_results.push(format!("{} {} → {}", icon, tool_display, summary));
                        }
                        _ => {}
                    }
                }
                
                // Format the output
                if !main_text.is_empty() {
                    output.push_str(&format!("  └─ {}: \"{}\"\n", role, main_text));
                } else if !tool_results.is_empty() {
                    output.push_str(&format!("  └─ {}: [Tool Results]\n", role));
                    for result in &tool_results {
                        output.push_str(&format!("      └─ {}\n", result));
                    }
                } else {
                    output.push_str(&format!("  └─ {}: [Empty Message]\n", role));
                }
                
                // Add tool calls if present
                for call in &tool_calls {
                    output.push_str(&format!("      └─ {}\n", call));
                }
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
            // Try to extract key parameters
            let params = if let Some(obj) = call.input.as_object() {
                let keys: Vec<String> = obj.keys()
                    .take(3) // Show first 3 params
                    .map(|k| {
                        let val = &obj[k];
                        let val_str = match val {
                            Value::String(s) => format!("\"{}\"", if s.len() > 20 { &s[..20] } else { s }),
                            Value::Number(n) => n.to_string(),
                            Value::Bool(b) => b.to_string(),
                            _ => "...".to_string(),
                        };
                        format!("{}: {}", k, val_str)
                    })
                    .collect();
                
                if obj.len() > 3 {
                    format!("({}...)", keys.join(", "))
                } else {
                    format!("({})", keys.join(", "))
                }
            } else {
                String::from("()")
            };
            
            output.push_str(&format!("  └─ {}{})\n", call.name, params));
        }
        
        output
    }
}