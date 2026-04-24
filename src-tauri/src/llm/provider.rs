use anyhow::Result;
use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use tokio::sync::watch;

use crate::mcp::NamespacedTool;
use crate::models::{LLMModel, LLMProvider as LLMProviderEnum};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolCall {
    pub id: String,
    pub name: String,
    pub input: Value,
}

#[derive(Debug)]
pub struct LLMResponse {
    pub content: String,
    pub thoughts: Option<String>,
    pub tool_calls: Vec<ToolCall>,
    pub _raw_response: Value,
}

#[async_trait]
pub trait LLMProvider: Send + Sync {
    async fn call_api(
        &self,
        messages: Vec<Value>,
        tools: Option<Vec<Value>>,
        system_prompt: Option<String>,
        tool_choice: Option<Value>,
        cancel_receiver: watch::Receiver<bool>,
    ) -> Result<LLMResponse>;

    fn convert_tools(&self, tools: &[NamespacedTool]) -> Vec<Value>;

    fn reconstruct_content(&self, content: &str, tool_calls: &[ToolCall]) -> Vec<Value>;

    #[allow(dead_code)]
    fn model(&self) -> LLMModel;

    #[allow(dead_code)]
    fn provider(&self) -> LLMProviderEnum {
        self.model().provider()
    }
}