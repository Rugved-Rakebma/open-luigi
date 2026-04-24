use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MCPServerConfig {
    pub name: String,
    pub transport_type: TransportType,
    
    // stdio-specific fields
    pub command: Option<String>,
    pub args: Vec<String>,
    pub env: HashMap<String, String>,
    pub working_dir: Option<String>,
    
    // HTTP-Streamable specific fields
    pub url: Option<String>,
    pub headers: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum TransportType {
    Stdio,
    HttpStreamable,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MCPServer {
    pub id: i64,
    pub desk_id: String,
    pub name: String,
    pub transport_type: String,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: String,

    // Configuration fields
    pub command: Option<String>,
    pub args: Vec<String>,
    pub env: HashMap<String, String>,
    pub working_dir: Option<String>,
    pub url: Option<String>,
    pub headers: HashMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConnectionInfo {
    pub connected: bool,
    pub tools_count: usize,
    pub resources_count: usize,
    pub prompts_count: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MCPTool {
    pub name: String,
    pub description: Option<String>,
    pub input_schema: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MCPResource {
    pub name: String,
    pub description: Option<String>,
    pub uri: String,
    pub mime_type: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MCPPrompt {
    pub name: String,
    pub description: Option<String>,
    pub arguments: Vec<MCPPromptArgument>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MCPPromptArgument {
    pub name: String,
    pub description: Option<String>,
    pub required: bool,
}

#[derive(Debug, Clone)]
pub enum ConnectionState {
    Disconnected,
    Connecting,
    Connected,
    #[allow(dead_code)]
    Error(String),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MCPError {
    pub id: i64,
    pub desk_id: String,
    pub server_id: Option<i64>,
    pub error_type: String,
    pub error_message: String,
    pub stack_trace: Option<String>,
    pub timestamp: String,
}

impl Default for MCPServerConfig {
    fn default() -> Self {
        Self {
            name: String::new(),
            transport_type: TransportType::Stdio,
            command: None,
            args: Vec::new(),
            env: HashMap::new(),
            working_dir: None,
            url: None,
            headers: HashMap::new(),
        }
    }
}

impl MCPServerConfig {
    #[allow(dead_code)]
    pub fn new_stdio(name: String, command: String, args: Vec<String>) -> Self {
        Self {
            name,
            transport_type: TransportType::Stdio,
            command: Some(command),
            args,
            env: HashMap::new(),
            working_dir: None,
            url: None,
            headers: HashMap::new(),
        }
    }
    
    #[allow(dead_code)]
    pub fn new_http_streamable(name: String, url: String) -> Self {
        Self {
            name,
            transport_type: TransportType::HttpStreamable,
            command: None,
            args: Vec::new(),
            env: HashMap::new(),
            working_dir: None,
            url: Some(url),
            headers: HashMap::new(),
        }
    }
}

impl From<TransportType> for String {
    fn from(transport_type: TransportType) -> Self {
        match transport_type {
            TransportType::Stdio => "stdio".to_string(),
            TransportType::HttpStreamable => "http-streamable".to_string(),
        }
    }
}

impl TryFrom<String> for TransportType {
    type Error = String;
    
    fn try_from(value: String) -> Result<Self, Self::Error> {
        match value.as_str() {
            "stdio" => Ok(TransportType::Stdio),
            "http-streamable" => Ok(TransportType::HttpStreamable),
            _ => Err(format!("Invalid transport type: {}", value)),
        }
    }
}

impl ConnectionState {
    pub fn is_connected(&self) -> bool {
        matches!(self, ConnectionState::Connected)
    }
    
    #[allow(dead_code)]
    pub fn is_error(&self) -> bool {
        matches!(self, ConnectionState::Error(_))
    }
    
    #[allow(dead_code)]
    pub fn error_message(&self) -> Option<&str> {
        match self {
            ConnectionState::Error(msg) => Some(msg),
            _ => None,
        }
    }
}