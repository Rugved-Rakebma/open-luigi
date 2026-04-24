use crate::mcp::types::{MCPServerConfig, MCPTool, MCPResource, MCPPrompt, ConnectionInfo};
use crate::mcp::client::MCPClientWrapper;
use crate::logging;
use anyhow::Result;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;
use tauri::{AppHandle, Emitter};

#[derive(Debug, Clone, serde::Serialize)]
pub struct ServerConnectionState {
    pub server_id: String,
    pub status: ConnectionStatus,
    pub error: Option<String>,
    pub capabilities: Option<MCPCapabilities>,
    #[serde(skip)]
    #[allow(dead_code)]
    pub last_heartbeat: std::time::Instant,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct MCPStatusEvent {
    pub desk_id: String,
    pub server_id: String,
    pub server_name: String,
    pub status: String,
    pub tools: Option<Vec<MCPTool>>,
    pub resources: Option<Vec<MCPResource>>,
    pub prompts: Option<Vec<MCPPrompt>>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub enum ConnectionStatus {
    Connected,
    Disconnected,
    Connecting,
    Error,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct MCPCapabilities {
    pub tools: Vec<MCPTool>,
    pub resources: Vec<MCPResource>,
    pub prompts: Vec<MCPPrompt>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct NamespacedCapabilities {
    pub tools: Vec<NamespacedTool>,
    pub resources: Vec<NamespacedResource>,
    pub prompts: Vec<NamespacedPrompt>,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct NamespacedTool {
    pub original_name: String,
    pub namespaced_name: String,
    pub server_id: String,
    pub tool: MCPTool,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct NamespacedResource {
    pub original_name: String,
    pub namespaced_name: String,
    pub server_id: String,
    pub resource: MCPResource,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct NamespacedPrompt {
    pub original_name: String,
    pub namespaced_name: String,
    pub server_id: String,
    pub prompt: MCPPrompt,
}

#[derive(Clone)]
pub struct MCPRegistry {
    // desk_id -> server_id -> client
    clients: Arc<RwLock<HashMap<String, HashMap<String, MCPClientWrapper>>>>,
    // desk_id -> server_id -> connection_state
    connection_states: Arc<RwLock<HashMap<String, HashMap<String, ServerConnectionState>>>>,
    // desk_id -> cached namespaced tools (refreshed on server connect/disconnect)
    tool_cache: Arc<RwLock<HashMap<String, Vec<NamespacedTool>>>>,
    // desk_id -> tool_name -> server_id (for O(1) tool lookup)
    tool_index: Arc<RwLock<HashMap<String, HashMap<String, String>>>>,
}

impl MCPRegistry {
    pub fn new() -> Self {
        Self {
            clients: Arc::new(RwLock::new(HashMap::new())),
            connection_states: Arc::new(RwLock::new(HashMap::new())),
            tool_cache: Arc::new(RwLock::new(HashMap::new())),
            tool_index: Arc::new(RwLock::new(HashMap::new())),
        }
    }
    
    fn emit_status_event(app_handle: &AppHandle, event: MCPStatusEvent) {
        if let Err(e) = app_handle.emit("mcp_status_changed", &event) {
            log::error!("Failed to emit MCP status event: {}", e);
        }
    }
    
    async fn rebuild_tool_index(&self, desk_id: &str) -> Result<()> {
        let clients = self.clients.read().await;
        let mut index = HashMap::new();
        
        if let Some(desk_clients) = clients.get(desk_id) {
            for (server_id, client) in desk_clients {
                if client.is_connected() {
                    for tool in client.get_tools() {
                        index.insert(tool.name.clone(), server_id.clone());
                    }
                }
            }
        }
        
        self.tool_index.write().await.insert(desk_id.to_string(), index);
        Ok(())
    }
    
    pub async fn connect_server(&self, app_handle: &AppHandle, desk_id: String, server_id: String, config: MCPServerConfig) -> Result<()> {
        // First check if client already exists and is connected
        {
            let clients = self.clients.read().await;
            if let Some(desk_clients) = clients.get(&desk_id) {
                if let Some(client) = desk_clients.get(&server_id) {
                    if client.is_connected() {
                        let server_name = client.config.name.clone();
                        drop(clients); // Release read lock
                        
                        // Emit connecting event for UI consistency
                        Self::emit_status_event(app_handle, MCPStatusEvent {
                            desk_id: desk_id.clone(),
                            server_id: server_id.clone(),
                            server_name: server_name.clone(),
                            status: "Connecting".to_string(),
                            tools: None,
                            resources: None,
                            prompts: None,
                            error: None,
                        });
                        
                        // Now acquire write locks to update
                        let mut clients = self.clients.write().await;
                        let mut states = self.connection_states.write().await;
                        let desk_clients = clients.entry(desk_id.clone()).or_insert_with(HashMap::new);
                        let desk_states = states.entry(desk_id.clone()).or_insert_with(HashMap::new);
                        
                        if let Some(existing_client) = desk_clients.get_mut(&server_id) {
                            // Try to rediscover capabilities
                            match existing_client.discover_capabilities().await {
                                Ok(_) => {
                                    // Get fresh capabilities
                                    let tools = existing_client.get_tools().to_vec();
                                    let resources = existing_client.get_resources().to_vec();
                                    let prompts = existing_client.get_prompts().to_vec();
                                    let tools_len = tools.len();
                                    let resources_len = resources.len();
                                    let prompts_len = prompts.len();
                                    
                                    let capabilities = MCPCapabilities {
                                        tools: tools.clone(),
                                        resources: resources.clone(),
                                        prompts: prompts.clone(),
                                    };
                                    
                                    // Log successful refresh
                                    logging::log_mcp_connected(
                                        &server_name,
                                        server_id.parse::<i64>().unwrap_or(0),
                                        Some(tools_len),
                                        Some(resources_len),
                                        Some(prompts_len)
                                    );
                                    
                                    // Update state
                                    desk_states.insert(server_id.clone(), ServerConnectionState {
                                        server_id: server_id.clone(),
                                        status: ConnectionStatus::Connected,
                                        error: None,
                                        capabilities: Some(capabilities),
                                        last_heartbeat: std::time::Instant::now(),
                                    });
                                    
                                    // Emit connected event
                                    drop(states);
                                    drop(clients);
                                    Self::emit_status_event(app_handle, MCPStatusEvent {
                                        desk_id: desk_id.clone(),
                                        server_id: server_id.clone(),
                                        server_name: server_name.clone(),
                                        status: "Connected".to_string(),
                                        tools: Some(tools),
                                        resources: Some(resources),
                                        prompts: Some(prompts),
                                        error: None,
                                    });
                                    
                                    // Invalidate tool cache
                                    let mut cache = self.tool_cache.write().await;
                                    if cache.remove(&desk_id).is_some() {
                                        log::info!("🗂️ [Tool Cache] Invalidated cache for desk {} after capability refresh", desk_id);
                                    }
                                    drop(cache);
                                    
                                    // Rebuild tool index
                                    self.rebuild_tool_index(&desk_id).await?;
                                    
                                    return Ok(());
                                }
                                Err(e) => {
                                    // Connection unhealthy, will reconnect
                                    log::warn!("⚠️ [Registry] Failed to rediscover capabilities for {}, will reconnect: {}", server_name, e);
                                }
                            }
                        }
                    }
                }
            }
        }
        
        // Normal connection flow (new connection or reconnection)
        let mut clients = self.clients.write().await;
        let mut states = self.connection_states.write().await;
        
        // Ensure desk exists in both maps
        let _desk_clients = clients.entry(desk_id.clone()).or_insert_with(HashMap::new);
        let desk_states = states.entry(desk_id.clone()).or_insert_with(HashMap::new);
        
        // Update connection state to connecting
        desk_states.insert(server_id.clone(), ServerConnectionState {
            server_id: server_id.clone(),
            status: ConnectionStatus::Connecting,
            error: None,
            capabilities: None,
            last_heartbeat: std::time::Instant::now(),
        });
        
        // Get server name before moving config
        let server_name = config.name.clone();
        
        // Emit connecting event
        drop(states); // Release lock before async call
        drop(clients); // Release lock before async call
        Self::emit_status_event(app_handle, MCPStatusEvent {
            desk_id: desk_id.clone(),
            server_id: server_id.clone(),
            server_name: server_name.clone(),
            status: "Connecting".to_string(),
            tools: None,
            resources: None,
            prompts: None,
            error: None,
        });
        
        // Re-acquire locks for normal connection flow
        let mut clients = self.clients.write().await;
        let mut states = self.connection_states.write().await;
        let desk_clients = clients.entry(desk_id.clone()).or_insert_with(HashMap::new);
        let desk_states = states.entry(desk_id.clone()).or_insert_with(HashMap::new);
        
        // Disconnect existing client if present (for reconnection case)
        if let Some(mut existing_client) = desk_clients.remove(&server_id) {
            if let Err(e) = existing_client.disconnect().await {
                log::error!("❌ [Registry] Error disconnecting existing client for server {}: {}", server_id, e);
            }
        }
        
        // Create new client
        crate::logging::log_registry_new_client(&server_id);
        let mut client = MCPClientWrapper::new(format!("{}-{}", desk_id, server_id), config);
        
        // Connect to MCP server
        match client.connect().await {
            Ok(_) => {
                // Get capabilities
                let tools = client.get_tools().to_vec();
                let resources = client.get_resources().to_vec();
                let prompts = client.get_prompts().to_vec();
                let tools_len = tools.len();
                let resources_len = resources.len();
                let prompts_len = prompts.len();
                
                let capabilities = MCPCapabilities {
                    tools: tools.clone(),
                    resources: resources.clone(),
                    prompts: prompts.clone(),
                };
                
                // Log successful connection with capabilities
                logging::log_mcp_connected(
                    &client.config.name,
                    server_id.parse::<i64>().unwrap_or(0),
                    Some(tools_len),
                    Some(resources_len),
                    Some(prompts_len)
                );

                // Update state to connected
                desk_states.insert(server_id.clone(), ServerConnectionState {
                    server_id: server_id.clone(),
                    status: ConnectionStatus::Connected,
                    error: None,
                    capabilities: Some(capabilities),
                    last_heartbeat: std::time::Instant::now(),
                });
                
                // Store client
                desk_clients.insert(server_id.clone(), client);
                
                // Emit connected event
                drop(states); // Release lock before async call
                drop(clients); // Release lock before async call
                Self::emit_status_event(app_handle, MCPStatusEvent {
                    desk_id: desk_id.clone(),
                    server_id: server_id.clone(),
                    server_name: server_name.clone(),
                    status: "Connected".to_string(),
                    tools: Some(tools),
                    resources: Some(resources),
                    prompts: Some(prompts),
                    error: None,
                });
                
                // Invalidate tool cache for this desk when server connects
                let mut cache = self.tool_cache.write().await;
                if cache.remove(&desk_id).is_some() {
                    log::info!("🗂️ [Tool Cache] Invalidated cache for desk {} after server {} connected", desk_id, server_name);
                }
                drop(cache);
                
                // Rebuild tool index
                self.rebuild_tool_index(&desk_id).await?;
                
                Ok(())
            }
            Err(e) => {
                // Log connection failure
                logging::log_mcp_connection_failed(&client.config.name, &e.to_string());
                
                // Update state to error
                desk_states.insert(server_id.clone(), ServerConnectionState {
                    server_id: server_id.clone(),
                    status: ConnectionStatus::Error,
                    error: Some(e.to_string()),
                    capabilities: None,
                    last_heartbeat: std::time::Instant::now(),
                });
                
                // Emit error event
                drop(states); // Release lock before async call
                drop(clients); // Release lock before async call
                Self::emit_status_event(app_handle, MCPStatusEvent {
                    desk_id: desk_id.clone(),
                    server_id: server_id.clone(),
                    server_name: server_name.clone(),
                    status: "Error".to_string(),
                    tools: None,
                    resources: None,
                    prompts: None,
                    error: Some(e.to_string()),
                });
                
                Err(e)
            }
        }
    }
    
    pub async fn disconnect_server(&self, app_handle: &AppHandle, desk_id: &str, server_id: &str) -> Result<()> {
        let mut clients = self.clients.write().await;
        let mut states = self.connection_states.write().await;
        
        let server_name = if let Some(desk_clients) = clients.get_mut(desk_id) {
            if let Some(mut client) = desk_clients.remove(server_id) {
                // Log disconnection
                logging::log_mcp_disconnected(&client.config.name, server_id.parse::<i64>().unwrap_or(0));
                crate::logging::log_registry_client_removed(&client.config.name);
                let name = client.config.name.clone();
                client.disconnect().await?;
                Some(name)
            } else {
                None
            }
        } else {
            None
        };
        
        if let Some(desk_states) = states.get_mut(desk_id) {
            desk_states.insert(server_id.to_string(), ServerConnectionState {
                server_id: server_id.to_string(),
                status: ConnectionStatus::Disconnected,
                error: None,
                capabilities: None,
                last_heartbeat: std::time::Instant::now(),
            });
        }
        
        // Emit disconnected event
        if let Some(name) = server_name {
            drop(states); // Release lock before async call
            drop(clients); // Release lock before async call
            Self::emit_status_event(app_handle, MCPStatusEvent {
                desk_id: desk_id.to_string(),
                server_id: server_id.to_string(),
                server_name: name.clone(),
                status: "Disconnected".to_string(),
                tools: None,
                resources: None,
                prompts: None,
                error: None,
            });
            
            // Invalidate tool cache for this desk when server disconnects
            let mut cache = self.tool_cache.write().await;
            if cache.remove(desk_id).is_some() {
                log::info!("🗂️ [Tool Cache] Invalidated cache for desk {} after server {} disconnected", desk_id, name);
            }
            drop(cache);
            
            // Rebuild tool index
            self.rebuild_tool_index(desk_id).await?;
        }
        
        Ok(())
    }
    
    pub async fn get_connection_info(&self, desk_id: &str) -> Result<ConnectionInfo> {
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            let mut total_tools = 0;
            let mut total_resources = 0;
            let mut total_prompts = 0;
            let mut connected_count = 0;
            
            for client in desk_clients.values() {
                if client.is_connected() {
                    connected_count += 1;
                    total_tools += client.get_tools().len();
                    total_resources += client.get_resources().len();
                    total_prompts += client.get_prompts().len();
                }
            }
            
            // Removed log_desk_summary to eliminate polling log spam
            
            Ok(ConnectionInfo {
                connected: connected_count > 0,
                tools_count: total_tools,
                resources_count: total_resources,
                prompts_count: total_prompts,
            })
        } else {
            Ok(ConnectionInfo {
                connected: false,
                tools_count: 0,
                resources_count: 0,
                prompts_count: 0,
            })
        }
    }
    
    pub async fn get_all_server_statuses(&self, desk_id: &str) -> HashMap<String, ServerConnectionState> {
        let states = self.connection_states.read().await;
        
        if let Some(desk_states) = states.get(desk_id) {
            desk_states.clone()
        } else {
            HashMap::new()
        }
    }
    
    pub async fn list_tools(&self, desk_id: &str) -> Result<Vec<MCPTool>> {
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            let mut all_tools = Vec::new();
            for client in desk_clients.values() {
                if client.is_connected() {
                    all_tools.extend(client.get_tools().to_vec());
                }
            }
            Ok(all_tools)
        } else {
            Err(anyhow::anyhow!("No clients found for desk: {}", desk_id))
        }
    }
    
    pub async fn get_namespaced_tools(&self, desk_id: &str) -> Result<Vec<NamespacedTool>> {
        // First check if we have cached tools for this desk
        let cache = self.tool_cache.read().await;
        if let Some(cached_tools) = cache.get(desk_id) {
            if !cached_tools.is_empty() {
                log::debug!("🗂️ [Tool Cache] Using cached tools for desk {}: {} tools", desk_id, cached_tools.len());
                return Ok(cached_tools.clone());
            }
        }
        drop(cache); // Release read lock before getting write lock

        // No cache found, build tools from connected clients
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            let mut namespaced_tools = Vec::new();
            for (server_id, client) in desk_clients.iter() {
                if client.is_connected() {
                    for tool in client.get_tools() {
                        namespaced_tools.push(NamespacedTool {
                            original_name: tool.name.clone(),
                            namespaced_name: tool.name.clone(),
                            server_id: server_id.clone(),
                            tool: tool.clone(),
                        });
                    }
                }
            }
            
            // Cache the tools for future requests
            if !namespaced_tools.is_empty() {
                let mut cache = self.tool_cache.write().await;
                log::info!("🗂️ [Tool Cache] Caching {} tools for desk {}", namespaced_tools.len(), desk_id);
                cache.insert(desk_id.to_string(), namespaced_tools.clone());
            }
            
            Ok(namespaced_tools)
        } else {
            // Return empty vector when no clients are found - MCP servers are optional
            Ok(Vec::new())
        }
    }
    
    pub async fn list_resources(&self, desk_id: &str) -> Result<Vec<MCPResource>> {
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            let mut all_resources = Vec::new();
            for client in desk_clients.values() {
                if client.is_connected() {
                    all_resources.extend(client.get_resources().to_vec());
                }
            }
            Ok(all_resources)
        } else {
            Err(anyhow::anyhow!("No clients found for desk: {}", desk_id))
        }
    }
    
    pub async fn list_prompts(&self, desk_id: &str) -> Result<Vec<MCPPrompt>> {
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            let mut all_prompts = Vec::new();
            for client in desk_clients.values() {
                if client.is_connected() {
                    all_prompts.extend(client.get_prompts().to_vec());
                }
            }
            Ok(all_prompts)
        } else {
            Err(anyhow::anyhow!("No clients found for desk: {}", desk_id))
        }
    }
    
    pub async fn call_tool(&self, desk_id: &str, server_id: &str, tool_name: &str, arguments: serde_json::Value) -> Result<serde_json::Value> {
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            if let Some(client) = desk_clients.get(server_id) {
                client.call_tool(tool_name, arguments).await
            } else {
                Err(anyhow::anyhow!("No client found for server {} in desk {}", server_id, desk_id))
            }
        } else {
            Err(anyhow::anyhow!("No clients found for desk: {}", desk_id))
        }
    }
    
    pub async fn call_namespaced_tool(&self, desk_id: &str, tool_name: &str, arguments: serde_json::Value) -> Result<serde_json::Value> {
        // Simple index lookup
        let server_id = {
            let index = self.tool_index.read().await;
            index.get(desk_id)
                .and_then(|desk_index| desk_index.get(tool_name))
                .cloned()
                .ok_or_else(|| anyhow::anyhow!("Tool '{}' not found in desk {}", tool_name, desk_id))?
        };
        
        // Get client and call tool
        let clients = self.clients.read().await;
        let client = clients
            .get(desk_id)
            .and_then(|desk| desk.get(&server_id))
            .ok_or_else(|| anyhow::anyhow!("Server not found"))?;
            
        // Use a 30-second timeout for tool execution
        client.call_tool_with_timeout(tool_name, arguments, 30).await
    }
    
    pub async fn get_resource(&self, desk_id: &str, server_id: &str, uri: &str) -> Result<serde_json::Value> {
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            if let Some(client) = desk_clients.get(server_id) {
                client.get_resource(uri).await
            } else {
                Err(anyhow::anyhow!("No client found for server {} in desk {}", server_id, desk_id))
            }
        } else {
            Err(anyhow::anyhow!("No clients found for desk: {}", desk_id))
        }
    }
    
    pub async fn get_prompt(&self, desk_id: &str, server_id: &str, name: &str, arguments: serde_json::Value) -> Result<serde_json::Value> {
        let clients = self.clients.read().await;
        
        if let Some(desk_clients) = clients.get(desk_id) {
            if let Some(client) = desk_clients.get(server_id) {
                client.get_prompt(name, arguments).await
            } else {
                Err(anyhow::anyhow!("No client found for server {} in desk {}", server_id, desk_id))
            }
        } else {
            Err(anyhow::anyhow!("No clients found for desk: {}", desk_id))
        }
    }
    
    pub async fn get_desk_capabilities(&self, desk_id: &str) -> Result<NamespacedCapabilities> {
        let namespaced_tools = self.get_namespaced_tools(desk_id).await?;
        let _resources = self.list_resources(desk_id).await?;
        let _prompts = self.list_prompts(desk_id).await?;
        
        let clients = self.clients.read().await;
        let mut namespaced_resources = Vec::new();
        let mut namespaced_prompts = Vec::new();
        
        if let Some(desk_clients) = clients.get(desk_id) {
            for (server_id, client) in desk_clients.iter() {
                if client.is_connected() {
                    for resource in client.get_resources() {
                        namespaced_resources.push(NamespacedResource {
                            original_name: resource.name.clone(),
                            namespaced_name: resource.name.clone(),
                            server_id: server_id.clone(),
                            resource: resource.clone(),
                        });
                    }
                    
                    for prompt in client.get_prompts() {
                        namespaced_prompts.push(NamespacedPrompt {
                            original_name: prompt.name.clone(),
                            namespaced_name: prompt.name.clone(),
                            server_id: server_id.clone(),
                            prompt: prompt.clone(),
                        });
                    }
                }
            }
        }
        
        Ok(NamespacedCapabilities {
            tools: namespaced_tools,
            resources: namespaced_resources,
            prompts: namespaced_prompts,
        })
    }
    
}

impl Default for MCPRegistry {
    fn default() -> Self {
        Self::new()
    }
}