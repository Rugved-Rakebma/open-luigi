use anyhow::Result;
use async_trait::async_trait;
use serde_json::{json, Value};
use tokio::sync::watch;

use super::claude_client::ClaudeApiClient;
use super::provider::{LLMProvider, LLMResponse, ToolCall};
use crate::mcp::NamespacedTool;
use crate::models::{LLMModel, AnthropicModel};

pub struct ClaudeProvider {
    client: ClaudeApiClient,
}

impl ClaudeProvider {
    pub fn new(api_key: String) -> Self {
        Self {
            client: ClaudeApiClient::new(api_key),
        }
    }
    
    /// Sanitize JSON Schema to ensure it conforms to JSON Schema draft 2020-12
    /// This handles cases where MCP servers return invalid schema types
    fn sanitize_json_schema(&self, schema: &Value) -> Value {
        self.sanitize_json_schema_recursive(schema, true)
    }

    fn sanitize_json_schema_recursive(&self, schema: &Value, is_top_level: bool) -> Value {
        match schema {
            Value::Object(map) => {
                let mut sanitized = serde_json::Map::new();
                for (key, value) in map {
                    // 1. Remove unsupported union keywords at top level (Claude API requirement)
                    if is_top_level && (key == "oneOf" || key == "anyOf" || key == "allOf") {
                        log::warn!("⚠️ Removing '{}' from top-level schema (not supported by Claude API)", key);
                        continue; // Skip this key
                    }

                    if key == "type" {
                        // 2. Check for invalid types and convert them
                        if let Value::String(type_str) = value {
                            let valid_type = match type_str.as_str() {
                                // "file" is not a valid JSON Schema type
                                // Convert to string since file paths/contents are typically strings
                                "file" => "string",
                                // Keep valid types as-is
                                "string" | "number" | "integer" | "boolean" | "array" | "object" | "null" => type_str.as_str(),
                                // Default unknown types to string
                                _ => {
                                    log::warn!("⚠️ Unknown JSON Schema type '{}', defaulting to 'string'", type_str);
                                    "string"
                                }
                            };
                            sanitized.insert(key.clone(), Value::String(valid_type.to_string()));
                        } else if let Value::Array(type_array) = value {
                            // 3. Handle multi-type arrays
                            if type_array.len() > 1 {
                                // Take first non-null type
                                let first_type = type_array.iter()
                                    .find(|t| t.as_str() != Some("null"))
                                    .cloned()
                                    .unwrap_or_else(|| Value::String("string".to_string()));
                                log::warn!("⚠️ Converting multi-type array {:?} to single type", type_array);
                                sanitized.insert(key.clone(), first_type);
                            } else {
                                sanitized.insert(key.clone(), value.clone());
                            }
                        } else {
                            sanitized.insert(key.clone(), value.clone());
                        }
                    } else if key == "properties" {
                        // For properties, we need to recursively sanitize each property schema
                        if let Value::Object(props) = value {
                            let mut sanitized_props = serde_json::Map::new();
                            for (prop_name, prop_schema) in props {
                                sanitized_props.insert(prop_name.clone(), self.sanitize_json_schema_recursive(prop_schema, false));
                            }
                            sanitized.insert(key.clone(), Value::Object(sanitized_props));
                        } else {
                            sanitized.insert(key.clone(), value.clone());
                        }
                    } else if key == "items" || key == "additionalProperties" {
                        // Recursively sanitize these schema-containing fields
                        sanitized.insert(key.clone(), self.sanitize_json_schema_recursive(value, false));
                    } else if key == "oneOf" || key == "anyOf" || key == "allOf" {
                        // Remove union keywords from nested schemas too (safer approach)
                        log::warn!("⚠️ Removing '{}' from nested schema (may cause issues)", key);
                        continue;
                    } else {
                        // For all other keys, just clone the value
                        sanitized.insert(key.clone(), value.clone());
                    }
                }
                Value::Object(sanitized)
            }
            Value::Array(arr) => {
                Value::Array(arr.iter().map(|v| self.sanitize_json_schema_recursive(v, false)).collect())
            }
            _ => schema.clone()
        }
    }
}

#[async_trait]
impl LLMProvider for ClaudeProvider {
    async fn call_api(
        &self,
        messages: Vec<Value>,
        tools: Option<Vec<Value>>,
        system_prompt: Option<String>,
        tool_choice: Option<Value>,
        mut cancel_receiver: watch::Receiver<bool>,
    ) -> Result<LLMResponse> {
        // Use tokio::select to handle cancellation
        tokio::select! {
            result = self.client.call_claude_api(messages, tools, system_prompt, tool_choice) => {
                let response = result?;
                Ok(LLMResponse {
                    content: response.content,
                    thoughts: response.thoughts,
                    tool_calls: response.tool_calls.into_iter().map(|tc| ToolCall {
                        id: tc.id,
                        name: tc.name,
                        input: tc.input,
                    }).collect(),
                    _raw_response: response._raw_response,
                })
            }
            _ = cancel_receiver.changed() => {
                if *cancel_receiver.borrow() {
                    Err(anyhow::anyhow!("API call cancelled by user"))
                } else {
                    // This shouldn't happen, but just in case
                    Err(anyhow::anyhow!("Unexpected cancellation signal"))
                }
            }
        }
    }

    fn convert_tools(&self, tools: &[NamespacedTool]) -> Vec<Value> {
        tools.iter().map(|tool| {
            // Sanitize the input schema to ensure it's valid JSON Schema
            let sanitized_schema = self.sanitize_json_schema(&tool.tool.input_schema);
            
            json!({
                "name": tool.namespaced_name,
                "description": tool.tool.description,
                "input_schema": sanitized_schema
            })
        }).collect()
    }

    fn reconstruct_content(&self, content: &str, tool_calls: &[ToolCall]) -> Vec<Value> {
        let claude_tool_calls: Vec<crate::models::ToolCall> = tool_calls.iter().map(|tc| {
            crate::models::ToolCall {
                id: tc.id.clone(),
                name: tc.name.clone(),
                input: tc.input.clone(),
            }
        }).collect();
        
        self.client.reconstruct_assistant_content(content, &claude_tool_calls)
    }

    fn model(&self) -> LLMModel {
        // Default to Claude Sonnet 4.5 (latest model)
        // TODO: Make this configurable
        LLMModel::Anthropic(AnthropicModel::ClaudeSonnet45)
    }
}