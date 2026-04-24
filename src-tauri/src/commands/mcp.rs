use crate::mcp::{MCPRegistry, MCPServerConfig, MCPServer, MCPTool, MCPResource, MCPPrompt, ConnectionInfo, TransportType, ServerConnectionState, MCPCapabilities, NamespacedCapabilities};
use crate::mcp::security;
use crate::db::get_connection;
use crate::logging;
use crate::vault::VaultManager;
use tauri::{AppHandle, State};
use std::collections::HashMap;

#[tauri::command]
pub async fn mcp_add_server(
    desk_id: String,
    config: MCPServerConfig,
    app: AppHandle,
) -> Result<MCPServer, String> {
    // Security validation for stdio transport
    // Since the UI only allows NPM packages via npx, validate those
    if matches!(config.transport_type, TransportType::Stdio) {
        // Check if it's an npx command with a package
        if config.command == Some("npx".to_string()) && !config.args.is_empty() {
            // Skip the -y flag if present to get the actual package name
            let package_idx = if config.args.get(0).map_or(false, |a| a == "-y") { 1 } else { 0 };

            if let Some(package_name) = config.args.get(package_idx) {
                // Validate the package name for security issues
                security::validate_npm_package(package_name)?;
            }
        }

        // Validate environment variables for security issues
        security::validate_env_vars(&config.env)?;
    }

    // Store all env vars and headers in vault
    let vault = VaultManager::new(&app).map_err(|e| e.to_string())?;
    let mut credential_vault_ids = HashMap::new();
    let mut headers_vault_ids = HashMap::new();

    // Store env vars in vault (for stdio)
    if !config.env.is_empty() {
        credential_vault_ids = vault.store_env_vars(
            &app,
            config.env.clone(),
            &desk_id,
            &config.name
        ).map_err(|e| format!("Failed to store env vars: {}", e))?;
    }

    // Store headers in vault (for http-streamable)
    if !config.headers.is_empty() {
        for (key, value) in &config.headers {
            let display_name = format!("{} - {} header ({})", config.name, key, desk_id);
            let metadata = serde_json::json!({
                "header_name": key,
                "desk_id": desk_id,
                "server_name": config.name,
            });

            let id = vault.store_value(
                &app,
                value,
                &config.name,  // Use server name as provider
                &display_name,
                Some(metadata),
            ).map_err(|e| format!("Failed to store header: {}", e))?;

            headers_vault_ids.insert(key.clone(), id);
        }
    }

    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let mut stmt = conn.prepare(
        "INSERT INTO mcp_servers (desk_id, name, transport_type, command, args, env, credential_vault_ids, working_dir, url, headers, headers_vault_ids)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)"
    ).map_err(|e| e.to_string())?;

    let transport_type_str: String = config.transport_type.clone().into();

    stmt.execute([
        desk_id.clone(),
        config.name.clone(),
        transport_type_str.clone(),
        config.command.clone().unwrap_or_default(),
        serde_json::to_string(&config.args).unwrap_or_default(),
        String::new(), // env field is now legacy
        serde_json::to_string(&credential_vault_ids).unwrap_or_default(),
        config.working_dir.clone().unwrap_or_default(),
        config.url.clone().unwrap_or_default(),
        String::new(), // headers field is now legacy
        serde_json::to_string(&headers_vault_ids).unwrap_or_default(),
    ]).map_err(|e| e.to_string())?;
    
    let server_id = conn.last_insert_rowid();

    // Log server addition
    logging::log_server_added(&config.name, &desk_id);

    Ok(MCPServer {
        id: server_id,
        desk_id,
        name: config.name,
        transport_type: transport_type_str,
        is_active: true,
        created_at: chrono::Utc::now().to_rfc3339(),
        updated_at: chrono::Utc::now().to_rfc3339(),
        command: config.command,
        args: config.args,
        env: config.env,
        working_dir: config.working_dir,
        url: config.url,
        headers: config.headers,
    })
}

#[tauri::command]
pub async fn mcp_list_servers(
    desk_id: String,
    app: AppHandle,
) -> Result<Vec<MCPServer>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, desk_id, name, transport_type, is_active, created_at, updated_at,
                command, args, env, working_dir, url, headers
         FROM mcp_servers WHERE desk_id = ?1 ORDER BY created_at DESC"
    ).map_err(|e| e.to_string())?;
    
    let servers = stmt.query_map([&desk_id], |row| {
        // Parse JSON fields
        let args_json: String = row.get(8).unwrap_or_default();
        let args = serde_json::from_str(&args_json).unwrap_or_else(|_| Vec::new());
        
        let env_json: String = row.get(9).unwrap_or_default();
        let env = serde_json::from_str(&env_json).unwrap_or_else(|_| HashMap::new());
        
        let headers_json: String = row.get(12).unwrap_or_default();
        let headers = serde_json::from_str(&headers_json).unwrap_or_else(|_| HashMap::new());
        
        Ok(MCPServer {
            id: row.get(0)?,
            desk_id: row.get(1)?,
            name: row.get(2)?,
            transport_type: row.get(3)?,
            is_active: row.get(4)?,
            created_at: row.get(5)?,
            updated_at: row.get(6)?,
            command: row.get(7)?,
            args,
            env,
            working_dir: row.get(10)?,
            url: row.get(11)?,
            headers,
        })
    }).map_err(|e| e.to_string())?;
    
    let mut result = Vec::new();
    for server in servers {
        result.push(server.map_err(|e| e.to_string())?);
    }
    
    Ok(result)
}

#[tauri::command]
pub async fn mcp_update_server(
    server_id: i64,
    config: MCPServerConfig,
    app: AppHandle,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<MCPServer, String> {
    // Security validation for stdio transport (same as mcp_add_server)
    if matches!(config.transport_type, TransportType::Stdio) {
        // Check if it's an npx command with a package
        if config.command == Some("npx".to_string()) && !config.args.is_empty() {
            // Skip the -y flag if present to get the actual package name
            let package_idx = if config.args.get(0).map_or(false, |a| a == "-y") { 1 } else { 0 };

            if let Some(package_name) = config.args.get(package_idx) {
                // Validate the package name for security issues
                security::validate_npm_package(package_name)?;
            }
        }

        // Validate environment variables for security issues
        security::validate_env_vars(&config.env)?;
    }

    // First get the desk_id for this server
    let desk_id = {
        let conn = get_connection(&app).map_err(|e| e.to_string())?;
        let mut stmt = conn.prepare("SELECT desk_id FROM mcp_servers WHERE id = ?1").map_err(|e| e.to_string())?;
        stmt.query_row([server_id], |row| {
            let desk_id: String = row.get(0)?;
            Ok(desk_id)
        }).map_err(|e| e.to_string())?
    };
    
    // Disconnect the server if it's connected
    let _ = mcp_registry.disconnect_server(&app, &desk_id, &server_id.to_string()).await;
    
    // Update server configuration in database
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let transport_type_str: String = config.transport_type.clone().into();
    
    conn.execute(
        "UPDATE mcp_servers 
         SET name = ?1, transport_type = ?2, command = ?3, args = ?4, 
             env = ?5, working_dir = ?6, url = ?7, headers = ?8, 
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?9",
        [
            &config.name,
            &transport_type_str,
            &config.command.clone().unwrap_or_default(),
            &serde_json::to_string(&config.args).unwrap_or_default(),
            &serde_json::to_string(&config.env).unwrap_or_default(),
            &config.working_dir.clone().unwrap_or_default(),
            &config.url.clone().unwrap_or_default(),
            &serde_json::to_string(&config.headers).unwrap_or_default(),
            &server_id.to_string(),
        ],
    ).map_err(|e| e.to_string())?;
    
    // Delete old capabilities since they might have changed
    conn.execute(
        "DELETE FROM mcp_server_capabilities WHERE server_id = ?1",
        [server_id],
    ).map_err(|e| e.to_string())?;
    
    // Get the updated server info
    let mut stmt = conn.prepare(
        "SELECT id, desk_id, name, transport_type, is_active, created_at, updated_at,
                command, args, env, working_dir, url, headers
         FROM mcp_servers WHERE id = ?1"
    ).map_err(|e| e.to_string())?;
    
    let server = stmt.query_row([server_id], |row| {
        // Parse JSON fields
        let args_json: String = row.get(8).unwrap_or_default();
        let args = serde_json::from_str(&args_json).unwrap_or_else(|_| Vec::new());
        
        let env_json: String = row.get(9).unwrap_or_default();
        let env = serde_json::from_str(&env_json).unwrap_or_else(|_| HashMap::new());
        
        let headers_json: String = row.get(12).unwrap_or_default();
        let headers = serde_json::from_str(&headers_json).unwrap_or_else(|_| HashMap::new());
        
        Ok(MCPServer {
            id: row.get(0)?,
            desk_id: row.get(1)?,
            name: row.get(2)?,
            transport_type: row.get(3)?,
            is_active: row.get(4)?,
            created_at: row.get(5)?,
            updated_at: row.get(6)?,
            command: row.get(7)?,
            args,
            env,
            working_dir: row.get(10)?,
            url: row.get(11)?,
            headers,
        })
    }).map_err(|e| e.to_string())?;
    
    // Log server update
    logging::log_mcp_update(&config.name, server_id);
    
    Ok(server)
}

#[tauri::command]
pub async fn mcp_delete_server(
    server_id: i64,
    desk_id: String,
    app: AppHandle,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<(), String> {
    // Get server name before deleting
    let server_name = {
        let conn = get_connection(&app).map_err(|e| e.to_string())?;
        let mut stmt = conn.prepare("SELECT name FROM mcp_servers WHERE id = ?1").map_err(|e| e.to_string())?;
        stmt.query_row([server_id], |row| {
            let name: String = row.get(0)?;
            Ok(name)
        }).unwrap_or_else(|_| format!("server-{}", server_id))
    };
    
    // First disconnect from registry if connected
    let server_id_str = server_id.to_string();
    if let Err(e) = mcp_registry.disconnect_server(&app, &desk_id, &server_id_str).await {
        // Log but don't fail - server might not be connected
        log::warn!("⚠️ [MCP] Failed to disconnect server {} during deletion: {}", server_id, e);
    }
    
    // Then remove from database
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    conn.execute(
        "DELETE FROM mcp_servers WHERE id = ?1",
        [server_id]
    ).map_err(|e| e.to_string())?;
    
    // Log server deletion
    logging::log_server_deleted(&server_name, server_id);
    
    Ok(())
}

#[tauri::command]
pub async fn mcp_connect_server(
    desk_id: String,
    server_id: String,
    app: AppHandle,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<ConnectionInfo, String> {
    // Get server config and vault IDs from database
    let (config, credential_vault_ids, headers_vault_ids) = {
        let conn = get_connection(&app).map_err(|e| e.to_string())?;

        let mut stmt = conn.prepare(
            "SELECT name, transport_type, command, args, env, credential_vault_ids, working_dir, url, headers, headers_vault_ids
             FROM mcp_servers WHERE id = ?1 AND desk_id = ?2 AND is_active = true"
        ).map_err(|e| e.to_string())?;

        stmt.query_row([&server_id, &desk_id], |row| {
            let transport_type_str: String = row.get(1)?;
            let transport_type = TransportType::try_from(transport_type_str)
                .map_err(|_e| rusqlite::Error::InvalidColumnType(1, "transport_type".to_string(), rusqlite::types::Type::Text))?;

            let args_str: String = row.get(3)?;
            let args: Vec<String> = serde_json::from_str(&args_str).unwrap_or_default();

            // Try vault IDs first, fallback to legacy env field
            let credential_vault_ids_str: Option<String> = row.get(5)?;
            let credential_vault_ids: HashMap<String, String> = credential_vault_ids_str
                .and_then(|s| serde_json::from_str(&s).ok())
                .unwrap_or_default();

            // If no vault IDs, check legacy env field
            let env = if credential_vault_ids.is_empty() {
                let env_str: Option<String> = row.get(4)?;
                env_str.and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default()
            } else {
                HashMap::new() // Will be resolved from vault
            };

            // Similar for headers
            let headers_vault_ids_str: Option<String> = row.get(9)?;
            let headers_vault_ids: HashMap<String, String> = headers_vault_ids_str
                .and_then(|s| serde_json::from_str(&s).ok())
                .unwrap_or_default();

            let headers = if headers_vault_ids.is_empty() {
                let headers_str: Option<String> = row.get(8)?;
                headers_str.and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default()
            } else {
                HashMap::new() // Will be resolved from vault
            };

            let config = MCPServerConfig {
                name: row.get(0)?,
                transport_type,
                command: Some(row.get(2)?),
                args,
                env,
                working_dir: Some(row.get(6)?),
                url: Some(row.get(7)?),
                headers,
            };

            Ok((config, credential_vault_ids, headers_vault_ids))
        }).map_err(|e| e.to_string())?
    };

    // Resolve vault references if present
    let mut resolved_config = config.clone();
    if !credential_vault_ids.is_empty() || !headers_vault_ids.is_empty() {
        let vault = VaultManager::new(&app).map_err(|e| e.to_string())?;

        if !credential_vault_ids.is_empty() {
            resolved_config.env = vault.resolve_vault_ids(&app, &credential_vault_ids)
                .map_err(|e| format!("Failed to resolve env vars from vault: {}", e))?;
        }

        if !headers_vault_ids.is_empty() {
            resolved_config.headers = vault.resolve_vault_ids(&app, &headers_vault_ids)
                .map_err(|e| format!("Failed to resolve headers from vault: {}", e))?;
        }
    }
    
    // Log connection attempt with condensed command info
    let command_info = match (&resolved_config.command, &resolved_config.args.is_empty()) {
        (Some(cmd), false) => format!("{} {}", cmd, resolved_config.args.join(" ")),
        (Some(cmd), true) => cmd.clone(),
        _ => "unknown command".to_string(),
    };
    logging::log_mcp_connecting(&resolved_config.name, &command_info);

    // Connect via registry with resolved config
    mcp_registry.connect_server(&app, desk_id.clone(), server_id.clone(), resolved_config).await
        .map_err(|e| e.to_string())?;
    
    // Database status table removed - using runtime state only
    
    // Get connection info
    let connection_info = mcp_registry.get_connection_info(&desk_id).await
        .map_err(|e| e.to_string())?;
    
    Ok(connection_info)
}

#[tauri::command]
pub async fn mcp_disconnect_server(
    desk_id: String,
    server_id: String,
    app: AppHandle,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<(), String> {
    // Disconnect from registry
    mcp_registry.disconnect_server(&app, &desk_id, &server_id).await
        .map_err(|e| e.to_string())?;
    
    // Database status table removed - using runtime state only
    
    Ok(())
}

#[tauri::command]
pub async fn mcp_get_status(
    desk_id: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<ConnectionInfo, String> {
    mcp_registry.get_connection_info(&desk_id).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_list_tools(
    desk_id: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<Vec<MCPTool>, String> {
    mcp_registry.list_tools(&desk_id).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_list_resources(
    desk_id: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<Vec<MCPResource>, String> {
    mcp_registry.list_resources(&desk_id).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_list_prompts(
    desk_id: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<Vec<MCPPrompt>, String> {
    mcp_registry.list_prompts(&desk_id).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_call_tool(
    desk_id: String,
    tool_name: String,
    arguments: serde_json::Value,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<serde_json::Value, String> {
    // Try namespaced tool calling first
    if tool_name.contains('.') {
        mcp_registry.call_namespaced_tool(&desk_id, &tool_name, arguments).await
            .map_err(|e| e.to_string())
    } else {
        // Legacy: try default server
        mcp_registry.call_tool(&desk_id, "default", &tool_name, arguments).await
            .map_err(|e| e.to_string())
    }
}

#[tauri::command]
pub async fn mcp_call_server_tool(
    desk_id: String,
    server_id: String,
    tool_name: String,
    arguments: serde_json::Value,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<serde_json::Value, String> {
    mcp_registry.call_tool(&desk_id, &server_id, &tool_name, arguments).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_get_resource(
    desk_id: String,
    uri: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<serde_json::Value, String> {
    // Legacy: try default server
    mcp_registry.get_resource(&desk_id, "default", &uri).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_get_server_resource(
    desk_id: String,
    server_id: String,
    uri: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<serde_json::Value, String> {
    mcp_registry.get_resource(&desk_id, &server_id, &uri).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_get_prompt(
    desk_id: String,
    name: String,
    arguments: serde_json::Value,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<serde_json::Value, String> {
    // Legacy: try default server
    mcp_registry.get_prompt(&desk_id, "default", &name, arguments).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_get_server_prompt(
    desk_id: String,
    server_id: String,
    name: String,
    arguments: serde_json::Value,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<serde_json::Value, String> {
    mcp_registry.get_prompt(&desk_id, &server_id, &name, arguments).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_test_connection(
    config: MCPServerConfig,
    _mcp_registry: State<'_, MCPRegistry>,
) -> Result<MCPCapabilities, String> {
    use crate::mcp::client::MCPClientWrapper;

    // Security validation for stdio transport before testing connection
    if matches!(config.transport_type, TransportType::Stdio) {
        // Check if it's an npx command with a package
        if config.command == Some("npx".to_string()) && !config.args.is_empty() {
            // Skip the -y flag if present to get the actual package name
            let package_idx = if config.args.get(0).map_or(false, |a| a == "-y") { 1 } else { 0 };

            if let Some(package_name) = config.args.get(package_idx) {
                // Validate the package name for security issues
                security::validate_npm_package(package_name)?;
            }
        }

        // Validate environment variables for security issues
        security::validate_env_vars(&config.env)?;
    }

    // Log test connection
    logging::log_test_connection_start(&config.name);
    
    // Create temporary client
    let mut temp_client = MCPClientWrapper::new("temp-test".to_string(), config.clone());
    
    // Attempt connection
    match temp_client.connect().await {
        Ok(_) => {
            // Get capabilities
            let tools = temp_client.get_tools();
            let resources = temp_client.get_resources();
            let prompts = temp_client.get_prompts();
            
            let capabilities = MCPCapabilities {
                tools: tools.to_vec(),
                resources: resources.to_vec(),
                prompts: prompts.to_vec(),
            };
            
            // Log success
            logging::log_test_connection_success(&config.name, tools.len(), resources.len(), prompts.len());
            
            // Disconnect temporary client
            temp_client.disconnect().await.map_err(|e| e.to_string())?;
            
            Ok(capabilities)
        }
        Err(e) => {
            // Log failure
            logging::log_test_connection_failed(&config.name, &e.to_string());
            Err(e.to_string())
        }
    }
}

#[tauri::command]
pub async fn mcp_get_all_server_statuses(
    desk_id: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<HashMap<String, ServerConnectionState>, String> {
    Ok(mcp_registry.get_all_server_statuses(&desk_id).await)
}

#[tauri::command]
pub async fn mcp_get_desk_capabilities(
    desk_id: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<NamespacedCapabilities, String> {
    mcp_registry.get_desk_capabilities(&desk_id).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn mcp_get_server_capabilities(
    desk_id: String,
    server_id: String,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<MCPCapabilities, String> {
    let states = mcp_registry.get_all_server_statuses(&desk_id).await;
    
    if let Some(state) = states.get(&server_id) {
        if let Some(capabilities) = &state.capabilities {
            Ok(capabilities.clone())
        } else {
            Err("No capabilities found for server".to_string())
        }
    } else {
        Err("Server not found".to_string())
    }
}

#[tauri::command]
pub async fn mcp_auto_connect_desk_servers(
    desk_id: String,
    app: AppHandle,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<Vec<String>, String> {
    // Get all active servers for this desk
    let servers = mcp_list_servers(desk_id.clone(), app.clone()).await?;
    let active_servers: Vec<_> = servers.into_iter().filter(|s| s.is_active).collect();

    // Log auto-connection start
    logging::log_mcp_auto_connect_start(&desk_id, active_servers.len());

    let mut connected_servers = Vec::new();
    let mut failed_servers = Vec::new();

    for server in active_servers {
        let server_id_str = server.id.to_string();
        logging::log_registry_lookup(&server.name, server.id);

        // Attempt to connect each server
        match mcp_connect_server(desk_id.clone(), server_id_str.clone(), app.clone(), mcp_registry.clone()).await {
            Ok(_) => {
                connected_servers.push(server.name.clone());
            }
            Err(e) => {
                logging::log_mcp_connection_failed(&server.name, &e);
                failed_servers.push(format!("{}: {}", server.name, e));
            }
        }
    }

    // Log completion summary
    logging::log_mcp_auto_connect_complete(connected_servers.len(), connected_servers.len() + failed_servers.len());

    Ok(connected_servers)
}

#[tauri::command]
pub async fn mcp_log_error(
    desk_id: String,
    server_id: Option<i64>,
    error_type: String,
    error_message: String,
    stack_trace: Option<String>,
    app: AppHandle,
) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    conn.execute(
        "INSERT INTO mcp_errors (desk_id, server_id, error_type, error_message, stack_trace) 
         VALUES (?1, ?2, ?3, ?4, ?5)",
        [
            desk_id,
            server_id.map(|id| id.to_string()).unwrap_or_default(),
            error_type,
            error_message,
            stack_trace.unwrap_or_default(),
        ]
    ).map_err(|e| e.to_string())?;
    
    Ok(())
}

/// Execute a single MCP tool directly for dashboard refresh functionality
#[tauri::command]
pub async fn execute_mcp_tool(
    desk_id: String,
    tool_name: String,
    parameters: serde_json::Value,
    mcp_registry: State<'_, MCPRegistry>,
) -> Result<serde_json::Value, String> {
    log::info!("🔄 [Dashboard] Executing tool '{}' for desk '{}' with params: {:?}", 
              tool_name, desk_id, parameters);
    
    // Use the existing call_namespaced_tool which handles server routing and namespacing
    match mcp_registry.call_namespaced_tool(&desk_id, &tool_name, parameters).await {
        Ok(result) => {
            log::info!("✅ [Dashboard] Tool '{}' executed successfully", tool_name);
            Ok(result)
        },
        Err(e) => {
            log::error!("❌ [Dashboard] Tool '{}' execution failed: {}", tool_name, e);
            Err(format!("Tool execution failed: {}", e))
        }
    }
}