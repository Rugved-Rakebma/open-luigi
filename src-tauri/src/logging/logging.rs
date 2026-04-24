use log::{debug, error, info, warn};

/// Logging module for structured, icon-based logging with consistent formatting
/// Provides clean, one-line logs with visual icons for different operation types


/// MCP Connection Events
pub fn log_mcp_connecting(server_name: &str, command: &str) {
    info!("🔄 [MCP] Connecting: {} ({})", server_name, command);
}

pub fn log_mcp_connected(server_name: &str, id: i64, tools: Option<usize>, resources: Option<usize>, prompts: Option<usize>) {
    let mut parts = vec![format!("🔌 [MCP] Connected: {}", server_name)];

    if let Some(tool_count) = tools {
        if tool_count > 0 {
            parts.push(format!("{} tools", tool_count));
        }
    }

    if let Some(resource_count) = resources {
        if resource_count > 0 {
            parts.push(format!("{} resources", resource_count));
        }
    }

    if let Some(prompt_count) = prompts {
        if prompt_count > 0 {
            parts.push(format!("{} prompts", prompt_count));
        }
    }

    info!("{}", parts.join(", "));

    // Move warnings to DEBUG level
    if tools == Some(0) || tools.is_none() {
        debug!("  └─ No tools available for {}", server_name);
    }
    if resources == Some(0) || resources.is_none() {
        debug!("  └─ No resources available for {}", server_name);
    }
    if prompts == Some(0) || prompts.is_none() {
        debug!("  └─ No prompts available for {}", server_name);
    }

    debug!("  └─ Server ID: {}", id);
}

pub fn log_mcp_disconnected(server_name: &str, id: i64) {
    info!("🔴 [MCP] Disconnected: {} (ID: {})", server_name, id);
}

pub fn log_mcp_connection_failed(server_name: &str, error: &str) {
    error!("❌ [MCP] Connection failed: {} - {}", server_name, error);
}

/// MCP Auto-connection
pub fn log_mcp_auto_connect_start(desk_name: &str, server_count: usize) {
    info!("⚡ [MCP] Auto-connecting {} servers for desk: {}", server_count, desk_name);
}

pub fn log_mcp_auto_connect_complete(connected: usize, total: usize) {
    if connected == total {
        info!("✅ [MCP] Auto-connection complete: {}/{} servers connected", connected, total);
    } else {
        warn!("⚠️ [MCP] Auto-connection partial: {}/{} servers connected", connected, total);
    }
}

/// Registry Operations
pub fn log_registry_lookup(server_name: &str, id: i64) {
    debug!("🗂️ [Registry] Looking up server: {} (ID: {})", server_name, id);
}


pub fn log_registry_new_client(server_name: &str) {
    debug!("🗂️ [Registry] Creating new client for: {}", server_name);
}

pub fn log_registry_client_removed(server_name: &str) {
    debug!("🗂️ [Registry] Removing disconnected client: {}", server_name);
}


/// Server Management
pub fn log_server_added(server_name: &str, desk_name: &str) {
    info!("➕ [Server] Added: {} to desk: {}", server_name, desk_name);
}

pub fn log_server_deleted(server_name: &str, id: i64) {
    info!("🗑️ [Server] Deleted: {} (ID: {})", server_name, id);
}

pub fn log_mcp_update(server_name: &str, id: i64) {
    info!("📝 [Server] Updated: {} (ID: {})", server_name, id);
}



/// Capability Discovery
pub fn log_capability_tools_discovered(server_name: &str, count: usize) {
    info!("🔧 [MCP] Tools discovered: {} ({} tools)", server_name, count);
}

pub fn log_capability_resources_discovered(server_name: &str, count: usize) {
    info!("📋 [MCP] Resources discovered: {} ({} resources)", server_name, count);
}

pub fn log_capability_prompts_discovered(server_name: &str, count: usize) {
    info!("💬 [MCP] Prompts discovered: {} ({} prompts)", server_name, count);
}

pub fn log_capability_not_available(server_name: &str, capability_type: &str) {
    warn!("⚠️ [MCP] No {} available: {}", capability_type, server_name);
}


/// Error Consolidation
#[allow(dead_code)]
pub fn log_error_with_context(operation: &str, error: &str, context: &str, suggestion: Option<&str>) {
    error!("❌ [ERROR] {}: {}", operation, error);
    if !context.is_empty() {
        error!("  └─ Context: {}", context);
    }
    if let Some(suggestion) = suggestion {
        error!("  └─ Suggestion: {}", suggestion);
    }
}

/// Test connection logging
pub fn log_test_connection_start(server_name: &str) {
    info!("🧪 [Test] Testing connection: {}", server_name);
}

pub fn log_test_connection_success(server_name: &str, tools: usize, resources: usize, prompts: usize) {
    info!("✅ [Test] Connection successful: {} | 🔧 {} tools | 📋 {} resources | 💬 {} prompts", 
          server_name, tools, resources, prompts);
}

pub fn log_test_connection_failed(server_name: &str, error: &str) {
    error!("❌ [Test] Connection failed: {} - {}", server_name, error);
}


/// Log conversation loading with detailed statistics
pub fn log_conversations_loaded(desk_id: &str, conversation_count: usize, conversations_with_counts: &[(i64, i64)]) {
    info!("📂 [DB] Loaded {} conversations for {}", conversation_count, desk_id);

    // Move details to DEBUG level
    for (conversation_id, message_count) in conversations_with_counts {
        debug!("  └─ Conversation {} has {} messages", conversation_id, message_count);
    }
}

/// Log desk switch with comprehensive statistics
pub fn log_desk_switch_with_stats(desk_name: &str, desk_id: &str, conversation_count: usize, total_messages: i64) {
    info!("🏢 Switched to \"{}\" ({} conversations, {} messages)", desk_name, conversation_count, total_messages);
    debug!("  └─ Desk ID: {}", desk_id);
}

/// Log interaction completion summary
pub fn log_interaction_complete(rounds: i64, tools: u32, success_count: usize, error_count: usize) {
    if error_count > 0 {
        info!("⚡ Interaction complete: {} rounds, {}/{} tools succeeded", rounds, success_count, tools);
    } else {
        info!("⚡ Interaction complete: {} rounds, {} tools executed", rounds, tools);
    }
}


