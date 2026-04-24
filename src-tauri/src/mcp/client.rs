use crate::mcp::types::{MCPServerConfig, MCPTool, MCPResource, MCPPrompt, ConnectionState, TransportType};
use crate::mcp::transport::create_transport_command;
use anyhow::Result;
use rmcp::{ServiceExt, transport::TokioChildProcess, service::RunningService, service::RoleClient};
use rmcp::transport::StreamableHttpClientTransport;
use rmcp::transport::streamable_http_client::StreamableHttpClientTransportConfig;
use rmcp::model::{CallToolRequestParam, PaginatedRequestParam, ReadResourceRequestParam, GetPromptRequestParam, InitializeRequestParam, ClientInfo, ClientCapabilities, Implementation};
use tokio::time::{timeout, Duration};

#[derive(Debug)]
pub struct MCPClientWrapper {
    pub config: MCPServerConfig,
    pub state: ConnectionState,
    pub tools: Vec<MCPTool>,
    pub resources: Vec<MCPResource>,
    pub prompts: Vec<MCPPrompt>,
    service: Option<RunningService<RoleClient, InitializeRequestParam>>,
}

/// Converts a std::process::Command to tokio::process::Command, preserving ALL configuration
/// 
/// CRITICAL: This function ensures environment variables are not lost during conversion.
/// Without this, MCP servers fail in production because they can't find npx/node in PATH.
/// This was the root cause of the "Command 'npx' not found" error that occurred when:
/// 1. create_transport_command() sets up proper environment (PATH, HOME, etc.)
/// 2. Original code only copied program and args to tokio::Command
/// 3. All environment setup was lost, causing npx to not be found
/// 
/// This function preserves:
/// - All environment variables (including PATH for finding Node.js)
/// - Current working directory (if set)
/// - All command arguments
fn convert_std_to_tokio_command(std_cmd: &std::process::Command) -> tokio::process::Command {
    let mut tokio_cmd = tokio::process::Command::new(std_cmd.get_program());
    
    // Copy all arguments
    tokio_cmd.args(std_cmd.get_args());
    
    // CRITICAL: Copy all environment variables
    for (key, value) in std_cmd.get_envs() {
        if let Some(key_str) = key.to_str() {
            match value {
                Some(value_os) => {
                    if let Some(value_str) = value_os.to_str() {
                        tokio_cmd.env(key_str, value_str);
                    }
                }
                None => {
                    // Handle case where value is None (env var removal)
                    tokio_cmd.env_remove(key_str);
                }
            }
        }
    }
    
    // Copy current directory if set
    if let Some(dir) = std_cmd.get_current_dir() {
        tokio_cmd.current_dir(dir);
    }
    
    // Configure stdio for piped communication
    tokio_cmd.stdin(std::process::Stdio::piped());
    tokio_cmd.stdout(std::process::Stdio::piped());
    tokio_cmd.stderr(std::process::Stdio::piped());

    // Hide console window on Windows
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        tokio_cmd.creation_flags(CREATE_NO_WINDOW);
    }

    tokio_cmd
}

impl MCPClientWrapper {
    pub fn new(_desk_id: String, config: MCPServerConfig) -> Self {
        Self {
            config,
            state: ConnectionState::Disconnected,
            tools: Vec::new(),
            resources: Vec::new(),
            prompts: Vec::new(),
            service: None,
        }
    }
    
    pub async fn connect(&mut self) -> Result<()> {
        if matches!(self.state, ConnectionState::Connected) {
            return Ok(());
        }
        
        self.state = ConnectionState::Connecting;
        
        match self.config.transport_type {
            TransportType::Stdio => {
                self.connect_stdio().await
                    .map_err(|e| anyhow::anyhow!("Failed to establish stdio connection: {}", e))?;
            }
            TransportType::HttpStreamable => {
                self.connect_http_streamable().await
                    .map_err(|e| anyhow::anyhow!("Failed to establish HTTP connection: {}", e))?;
            }
        }
        
        // Verify the connection is working before proceeding
        self.verify_connection().await
            .map_err(|e| anyhow::anyhow!("Connection established but server is not responding properly: {}", e))?;
        
        // Discover capabilities after connection
        self.discover_capabilities().await?;
        
        self.state = ConnectionState::Connected;
        Ok(())
    }
    
    /// Verifies that the MCP server connection is healthy by attempting to list tools
    async fn verify_connection(&mut self) -> Result<()> {
        if let Some(service) = &self.service {
            log::info!("🔍 Verifying MCP server connection for: {}", self.config.name);
            
            // Try to list tools as a health check with a timeout
            let tools_future = service.list_tools(Some(PaginatedRequestParam { cursor: None }));
            match timeout(Duration::from_secs(5), tools_future).await {
                Ok(Ok(response)) => {
                    let tool_count = response.tools.len();
                    log::info!("✅ MCP server {} is healthy and has {} tools available", self.config.name, tool_count);
                    Ok(())
                }
                Ok(Err(e)) => {
                    log::error!("❌ MCP server {} failed health check: {}", self.config.name, e);
                    Err(anyhow::anyhow!("Server health check failed: {}", e))
                }
                Err(_) => {
                    log::error!("❌ MCP server {} health check timed out after 5 seconds", self.config.name);
                    Err(anyhow::anyhow!("Server health check timed out after 5 seconds"))
                }
            }
        } else {
            Err(anyhow::anyhow!("No service connection available"))
        }
    }
    
    async fn connect_stdio(&mut self) -> Result<()> {
        log::info!("🔌 Connecting to MCP server via stdio: {}", self.config.name);
        
        // Create the command with all environment setup
        let std_cmd = create_transport_command(&self.config)?;
        
        
        // Convert to tokio Command preserving ALL configuration
        let mut tokio_cmd = convert_std_to_tokio_command(&std_cmd);
        
        // Important: Don't suppress stderr completely - use piped instead
        // This allows us to capture errors while preventing corruption
        tokio_cmd.stderr(std::process::Stdio::piped());
        
        // Log command execution details
        log::info!(
            "🚀 Starting MCP server '{}' with command: {} {}",
            self.config.name,
            self.config.command.as_deref().unwrap_or("unknown"),
            self.config.args.join(" ")
        );
        
        // Create transport with better error handling
        let transport = TokioChildProcess::new(tokio_cmd)
            .map_err(|e| {
                log::error!("❌ Failed to spawn process for MCP server '{}': {}", self.config.name, e);
                log::error!("Command was: {} {}", 
                    self.config.command.as_deref().unwrap_or("unknown"),
                    self.config.args.join(" ")
                );
                anyhow::anyhow!("Failed to start MCP server '{}': {}", self.config.name, e)
            })?;
        
        // Create proper client info (same as HTTP)

        let client_info = ClientInfo {
            protocol_version: Default::default(),
            capabilities: ClientCapabilities::default(),
            client_info: Implementation {
                name: "open-luigi".to_string(),
                title: Some("Open Luigi".to_string()),
                version: "0.1.0".to_string(),
                website_url: None,
                icons: None,
            },
        };

        // Create service with better error handling
        let service = client_info.serve(transport).await
            .map_err(|e| {
                log::error!("❌ Failed to initialize service for MCP server '{}': {}", self.config.name, e);
                anyhow::anyhow!("Failed to initialize MCP server '{}': {}", self.config.name, e)
            })?;
        
        self.service = Some(service);
        
        Ok(())
    }

    async fn connect_http_streamable(&mut self) -> Result<()> {
        log::info!("🔌 Connecting to MCP server via HTTP-Streamable: {}", self.config.name);

        // Get the URL from config
        let url = self.config.url.as_ref()
            .ok_or_else(|| anyhow::anyhow!("HTTP-Streamable transport requires URL"))?;

        // Log connection details
        log::info!(
            "🚀 Starting HTTP-Streamable MCP server '{}' at URL: {}",
            self.config.name,
            url
        );

        // Build auth header if headers contain Authorization
        let auth_header = self.config.headers.get("Authorization")
            .map(|v| v.clone());

        // Log auth status
        let has_auth = auth_header.is_some();
        if has_auth {
            log::info!("🔐 Using Authorization header for {}", self.config.name);
        } else {
            log::info!("🔓 No Authorization header for {}", self.config.name);
        }

        // Create transport based on whether we have auth
        let transport = if let Some(auth) = auth_header {
            // Create config with authentication
            log::debug!("Creating transport with auth for URL: {}", url);
            let config = StreamableHttpClientTransportConfig::with_uri(url.as_str())
                .auth_header(auth.as_str());

            StreamableHttpClientTransport::from_config(config)
        } else {
            // Simple transport without auth
            log::debug!("Creating transport without auth for URL: {}", url);
            StreamableHttpClientTransport::from_uri(url.as_str())
        };

        log::info!("📡 Transport created, attempting to serve...");

        // Create proper client info (like the working example)

        let client_info = ClientInfo {
            protocol_version: Default::default(),
            capabilities: ClientCapabilities::default(),
            client_info: Implementation {
                name: "open-luigi".to_string(),
                title: Some("Open Luigi".to_string()),
                version: "0.1.0".to_string(),
                website_url: None,
                icons: None,
            },
        };

        // Create service with better error handling
        let service = client_info.serve(transport).await
            .map_err(|e| {
                // Log detailed error information
                log::error!("❌ Failed to initialize HTTP service for MCP server '{}'", self.config.name);
                log::error!("   Error details: {:?}", e);
                log::error!("   URL was: {}", url);
                log::error!("   Auth configured: {}", has_auth);

                // Check for common error patterns
                let error_str = format!("{:?}", e);
                if error_str.contains("connection closed") {
                    log::error!("   💡 Connection closed - server may require authentication or the endpoint may be incorrect");
                    log::error!("   💡 For SSE endpoints, make sure the URL ends with /sse");
                    log::error!("   💡 For regular HTTP endpoints, use /mcp or the base URL");
                }

                anyhow::anyhow!("Failed to initialize HTTP MCP server '{}': {}", self.config.name, e)
            })?;

        log::info!("✅ HTTP service initialized successfully for {}", self.config.name);
        self.service = Some(service);

        Ok(())
    }

    pub async fn discover_capabilities(&mut self) -> Result<()> {
        if let Some(service) = &self.service {
            // List tools
            match service.list_tools(Some(PaginatedRequestParam { cursor: None })).await {
                Ok(response) => {
                    self.tools = response.tools.into_iter().map(|tool| MCPTool {
                        name: tool.name.to_string(),
                        description: tool.description.map(|s| s.to_string()),
                        input_schema: serde_json::Value::Object((*tool.input_schema).clone()),
                    }).collect();
                    
                    if self.tools.is_empty() {
                        crate::logging::log_capability_not_available(&self.config.name, "tools");
                    } else {
                        crate::logging::log_capability_tools_discovered(&self.config.name, self.tools.len());
                    }
                }
                Err(_e) => {
                    crate::logging::log_capability_not_available(&self.config.name, "tools");
                }
            }
            
            // List resources
            match service.list_resources(Some(PaginatedRequestParam { cursor: None })).await {
                Ok(response) => {
                    self.resources = response.resources.into_iter().map(|resource| MCPResource {
                        name: resource.name.to_string(),
                        description: resource.description.clone().map(|s| s.to_string()),
                        uri: resource.uri.to_string(),
                        mime_type: resource.mime_type.clone().map(|s| s.to_string()),
                    }).collect();
                    
                    if self.resources.is_empty() {
                        crate::logging::log_capability_not_available(&self.config.name, "resources");
                    } else {
                        crate::logging::log_capability_resources_discovered(&self.config.name, self.resources.len());
                    }
                }
                Err(_e) => {
                    crate::logging::log_capability_not_available(&self.config.name, "resources");
                }
            }
            
            // List prompts
            match service.list_prompts(Some(PaginatedRequestParam { cursor: None })).await {
                Ok(response) => {
                    self.prompts = response.prompts.into_iter().map(|prompt| MCPPrompt {
                        name: prompt.name.to_string(),
                        description: prompt.description.map(|s| s.to_string()),
                        arguments: prompt.arguments.unwrap_or_default().into_iter().map(|arg| crate::mcp::types::MCPPromptArgument {
                            name: arg.name.to_string(),
                            description: arg.description.map(|s| s.to_string()),
                            required: arg.required.unwrap_or(false),
                        }).collect(),
                    }).collect();
                    
                    if self.prompts.is_empty() {
                        crate::logging::log_capability_not_available(&self.config.name, "prompts");
                    } else {
                        crate::logging::log_capability_prompts_discovered(&self.config.name, self.prompts.len());
                    }
                }
                Err(_e) => {
                    crate::logging::log_capability_not_available(&self.config.name, "prompts");
                }
            }
        }
        
        Ok(())
    }
    
    pub async fn call_tool(&self, tool_name: &str, arguments: serde_json::Value) -> Result<serde_json::Value> {
        if let Some(service) = &self.service {
            let request = CallToolRequestParam {
                name: tool_name.to_string().into(),
                arguments: arguments.as_object().cloned(),
            };            
            let result = service.call_tool(request).await?;
                        
            // Convert the result to a simple JSON value
            Ok(serde_json::to_value(result)?)
        } else {
            Err(anyhow::anyhow!("Service not connected"))
        }
    }
    
    pub async fn call_tool_with_timeout(&self, tool_name: &str, arguments: serde_json::Value, timeout_secs: u64) -> Result<serde_json::Value> {
        let duration = Duration::from_secs(timeout_secs);
        
        match timeout(duration, self.call_tool(tool_name, arguments)).await {
            Ok(result) => result,
            Err(_) => Err(anyhow::anyhow!("Tool execution timed out after {} seconds", timeout_secs))
        }
    }
    
    pub async fn get_resource(&self, uri: &str) -> Result<serde_json::Value> {
        if let Some(service) = &self.service {
            let request = ReadResourceRequestParam {
                uri: uri.to_string(),
            };
            
            let result = service.read_resource(request).await?;
            
            // Convert the result to a simple JSON value
            Ok(serde_json::to_value(result)?)
        } else {
            Err(anyhow::anyhow!("Service not connected"))
        }
    }
    
    pub async fn get_prompt(&self, name: &str, arguments: serde_json::Value) -> Result<serde_json::Value> {
        if let Some(service) = &self.service {
            let request = GetPromptRequestParam {
                name: name.to_string(),
                arguments: arguments.as_object().cloned(),
            };
            
            let result = service.get_prompt(request).await?;
            
            // Convert the result to a simple JSON value
            Ok(serde_json::to_value(result)?)
        } else {
            Err(anyhow::anyhow!("Service not connected"))
        }
    }
    
    pub async fn disconnect(&mut self) -> Result<()> {
        if let Some(service) = self.service.take() {
            if let Err(e) = service.cancel().await {
                log::error!("❌ [MCP] Error canceling service: {}", e);
            }
        }
        
        self.state = ConnectionState::Disconnected;
        self.tools.clear();
        self.resources.clear();
        self.prompts.clear();
        
        Ok(())
    }
    
    pub fn is_connected(&self) -> bool {
        self.state.is_connected()
    }
    
    pub fn get_tools(&self) -> &[MCPTool] {
        &self.tools
    }
    
    pub fn get_resources(&self) -> &[MCPResource] {
        &self.resources
    }
    
    pub fn get_prompts(&self) -> &[MCPPrompt] {
        &self.prompts
    }
}