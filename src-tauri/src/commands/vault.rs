use crate::db;
use crate::vault::{CredentialInfo, VaultManager};
use rusqlite::params;
use std::collections::HashMap;

/// Store a credential in the vault
#[tauri::command]
pub async fn vault_store_credential(
    app_handle: tauri::AppHandle,
    value: String,
    provider: String,
    display_name: String,
    metadata: Option<serde_json::Value>,
) -> Result<String, String> {
    let vault = VaultManager::new(&app_handle).map_err(|e| e.to_string())?;

    // Store in vault (encrypted) - this also stores metadata in database
    let vault_id = vault
        .store_value(&app_handle, &value, &provider, &display_name, metadata)
        .map_err(|e| e.to_string())?;

    log::info!("✅ [Vault] Stored credential: {} ({})", display_name, provider);

    Ok(vault_id)
}

/// Get a credential value from vault
#[tauri::command]
pub async fn vault_get_credential(
    app_handle: tauri::AppHandle,
    vault_id: String,
) -> Result<String, String> {
    let vault = VaultManager::new(&app_handle).map_err(|e| e.to_string())?;

    // Update usage stats
    let conn = db::get_connection(&app_handle).map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE credentials_vault
         SET last_used = CURRENT_TIMESTAMP, use_count = use_count + 1
         WHERE id = ?1",
        params![&vault_id],
    )
    .map_err(|e| format!("Failed to update usage stats: {}", e))?;

    // Get from vault
    vault
        .get_value(&app_handle, &vault_id)
        .map_err(|e| format!("Failed to retrieve credential: {}", e))
}

/// Update a credential value
#[tauri::command]
pub async fn vault_update_credential(
    app_handle: tauri::AppHandle,
    vault_id: String,
    value: String,
) -> Result<(), String> {
    let vault = VaultManager::new(&app_handle).map_err(|e| e.to_string())?;

    // Update in vault
    vault
        .update_value(&app_handle, &vault_id, &value)
        .map_err(|e| format!("Failed to update credential: {}", e))?;

    // Update timestamp in database
    let conn = db::get_connection(&app_handle).map_err(|e| e.to_string())?;
    conn.execute(
        "UPDATE credentials_vault SET updated_at = CURRENT_TIMESTAMP WHERE id = ?1",
        params![&vault_id],
    )
    .map_err(|e| format!("Failed to update metadata: {}", e))?;

    Ok(())
}

/// Delete a credential
#[tauri::command]
pub async fn vault_delete_credential(
    app_handle: tauri::AppHandle,
    vault_id: String,
) -> Result<(), String> {
    let vault = VaultManager::new(&app_handle).map_err(|e| e.to_string())?;

    // Delete from vault
    vault
        .delete_value(&app_handle, &vault_id)
        .map_err(|e| format!("Failed to delete credential: {}", e))?;

    // Delete from database
    let conn = db::get_connection(&app_handle).map_err(|e| e.to_string())?;
    conn.execute(
        "DELETE FROM credentials_vault WHERE id = ?1",
        params![&vault_id],
    )
    .map_err(|e| format!("Failed to delete metadata: {}", e))?;

    log::info!("🗑️ [Vault] Deleted credential: {}", vault_id);
    Ok(())
}

/// List all credentials with metadata
#[tauri::command]
pub async fn vault_list_credentials(
    app_handle: tauri::AppHandle,
) -> Result<Vec<CredentialInfo>, String> {
    let conn = db::get_connection(&app_handle).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT id, provider, display_name, metadata,
             datetime(created_at, 'localtime'),
             datetime(last_used, 'localtime'),
             use_count
             FROM credentials_vault
             ORDER BY last_used DESC, created_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let mut credentials = stmt
        .query_map([], |row| {
            Ok(CredentialInfo {
                id: row.get(0)?,
                provider: row.get(1)?,
                display_name: row.get(2)?,
                metadata: row
                    .get::<_, Option<String>>(3)?
                    .and_then(|s| serde_json::from_str(&s).ok()),
                created_at: row.get(4)?,
                last_used: row.get(5)?,
                use_count: row.get(6)?,
                used_in_desks: Vec::new(), // Will populate below
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    // For each credential, find which desks are using it
    for credential in &mut credentials {
        let mut desk_stmt = conn
            .prepare(
                "SELECT DISTINCT d.name
                 FROM desks d
                 JOIN mcp_servers m ON m.desk_id = d.id
                 WHERE m.credential_vault_ids LIKE ?1",
            )
            .map_err(|e| e.to_string())?;

        let desks: Vec<String> = desk_stmt
            .query_map(
                params![format!("%{}%", &credential.id)],
                |row| row.get(0),
            )
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        credential.used_in_desks = desks;
    }

    Ok(credentials)
}

/// Search vault for credentials by provider
#[tauri::command]
pub async fn vault_search_by_provider(
    app_handle: tauri::AppHandle,
    provider: String,
) -> Result<Vec<CredentialInfo>, String> {
    // Validate provider parameter to prevent SQL injection
    if !provider.chars().all(|c| c.is_alphanumeric() || c == ' ' || c == '_' || c == '-') {
        return Err("Provider parameter contains invalid characters. Only alphanumeric characters, spaces, dashes, and underscores are allowed.".to_string());
    }

    // Check for dangerous SQL keywords
    let provider_lower = provider.to_lowercase();
    let dangerous_keywords = ["select", "insert", "update", "delete", "drop", "union", "exec", "execute", ";", "'", "\"", "--"];
    for keyword in dangerous_keywords {
        if provider_lower.contains(keyword) {
            return Err("Provider parameter contains potentially dangerous content.".to_string());
        }
    }

    let conn = db::get_connection(&app_handle).map_err(|e| e.to_string())?;

    // Normalize the provider name for comparison
    let provider_normalized = provider.to_lowercase().replace(" ", "_").replace("-", "_");

    let mut stmt = conn
        .prepare(
            "SELECT id, provider, display_name, metadata,
             datetime(created_at, 'localtime'),
             datetime(last_used, 'localtime'),
             use_count
             FROM credentials_vault
             WHERE LOWER(provider) = ?1
                OR LOWER(provider) LIKE ?2
                OR LOWER(display_name) LIKE ?2
                OR metadata LIKE ?3
                OR (provider = 'mcp_server' AND LOWER(display_name) LIKE ?2)
                OR (provider = 'mcp_server' AND metadata LIKE ?4)
             ORDER BY last_used DESC, created_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let mut credentials = stmt
        .query_map(
            params![
                &provider_normalized,
                format!("%{}%", &provider_normalized),
                format!("%\"{}%", &provider_normalized),
                format!("%\"server_name\":\"{}\"%", &provider)  // Look for exact server_name in metadata
            ],
            |row| {
                Ok(CredentialInfo {
                    id: row.get(0)?,
                    provider: row.get(1)?,
                    display_name: row.get(2)?,
                    metadata: row
                        .get::<_, Option<String>>(3)?
                        .and_then(|s| serde_json::from_str(&s).ok()),
                    created_at: row.get(4)?,
                    last_used: row.get(5)?,
                    use_count: row.get(6)?,
                    used_in_desks: Vec::new(), // Will populate below
                })
            },
        )
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    // For each credential, find which desks are using it
    for credential in &mut credentials {
        log::info!("🔍 [Vault] Looking for desk associations for credential: {} ({})",
                  credential.id, credential.display_name);


        // Now do the actual query
        let mut desk_stmt = conn
            .prepare(
                "SELECT DISTINCT d.name, d.id, m.name as server_name
                 FROM desks d
                 JOIN mcp_servers m ON m.desk_id = d.id
                 WHERE m.credential_vault_ids LIKE ?1",
            )
            .map_err(|e| e.to_string())?;

        let pattern = format!("%{}%", &credential.id);
        log::info!("🔍 [Vault] Searching with pattern: {}", pattern);

        let desks: Vec<String> = desk_stmt
            .query_map(
                params![pattern],
                |row| {
                    let desk_name: String = row.get(0)?;
                    let desk_id: String = row.get(1)?;
                    let server_name: String = row.get(2)?;
                    log::info!("🔍 [Vault] Found desk: {} (id: {}) via server: {}",
                             desk_name, desk_id, server_name);
                    Ok(desk_name)
                },
            )
            .map_err(|e| e.to_string())?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| e.to_string())?;

        credential.used_in_desks = desks.clone();
        log::info!("🔍 [Vault] Credential {} has {} desk associations: {:?}",
                  credential.id, desks.len(), desks);
    }

    log::info!("🔍 [Vault] Searched for provider '{}', found {} credentials", provider, credentials.len());
    Ok(credentials)
}

/// Get credential metadata without the encrypted value
#[tauri::command]
pub async fn vault_get_credential_metadata(
    app_handle: tauri::AppHandle,
    vault_id: String,
) -> Result<CredentialInfo, String> {
    let conn = db::get_connection(&app_handle).map_err(|e| e.to_string())?;

    let mut credential = conn.query_row(
        "SELECT id, provider, display_name, metadata,
         datetime(created_at, 'localtime'),
         datetime(last_used, 'localtime'),
         use_count
         FROM credentials_vault
         WHERE id = ?1",
        params![&vault_id],
        |row| {
            Ok(CredentialInfo {
                id: row.get(0)?,
                provider: row.get(1)?,
                display_name: row.get(2)?,
                metadata: row
                    .get::<_, Option<String>>(3)?
                    .and_then(|s| serde_json::from_str(&s).ok()),
                created_at: row.get(4)?,
                last_used: row.get(5)?,
                use_count: row.get(6)?,
                used_in_desks: Vec::new(), // Will populate below
            })
        },
    )
    .map_err(|_| format!("Credential not found: {}", vault_id))?;

    // Find which desks are using this credential
    let mut desk_stmt = conn
        .prepare(
            "SELECT DISTINCT d.name
             FROM desks d
             JOIN mcp_servers m ON m.desk_id = d.id
             WHERE m.credential_vault_ids LIKE ?1",
        )
        .map_err(|e| e.to_string())?;

    let desks: Vec<String> = desk_stmt
        .query_map(
            params![format!("%{}%", &vault_id)],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    credential.used_in_desks = desks;

    Ok(credential)
}

/// Store environment variables for an MCP server
#[tauri::command]
pub async fn vault_store_mcp_env(
    app_handle: tauri::AppHandle,
    env_vars: HashMap<String, String>,
    desk_id: String,
    server_name: String,
) -> Result<HashMap<String, String>, String> {
    let vault = VaultManager::new(&app_handle).map_err(|e| e.to_string())?;

    vault
        .store_env_vars(&app_handle, env_vars, &desk_id, &server_name)
        .map_err(|e| format!("Failed to store env vars: {}", e))
}

/// Resolve vault IDs to actual values (for runtime use)
#[tauri::command]
pub async fn vault_resolve_ids(
    app_handle: tauri::AppHandle,
    vault_ids: HashMap<String, String>,
) -> Result<HashMap<String, String>, String> {
    let vault = VaultManager::new(&app_handle).map_err(|e| e.to_string())?;

    vault
        .resolve_vault_ids(&app_handle, &vault_ids)
        .map_err(|e| format!("Failed to resolve vault IDs: {}", e))
}

/// Clean up orphaned vault entries
#[tauri::command]
pub async fn vault_cleanup_orphaned(app_handle: tauri::AppHandle) -> Result<u32, String> {
    let vault = VaultManager::new(&app_handle).map_err(|e| e.to_string())?;

    // Get all active vault IDs from database
    let conn = db::get_connection(&app_handle).map_err(|e| e.to_string())?;

    // Get IDs from credentials_vault table
    let mut stmt = conn
        .prepare("SELECT id FROM credentials_vault")
        .map_err(|e| e.to_string())?;

    let mut active_ids: Vec<String> = stmt
        .query_map([], |row| row.get(0))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    // Get IDs from mcp_servers credential_vault_ids
    let mut stmt = conn
        .prepare("SELECT credential_vault_ids FROM mcp_servers WHERE credential_vault_ids IS NOT NULL")
        .map_err(|e| e.to_string())?;

    let mcp_ids = stmt
        .query_map([], |row| {
            let json_str: String = row.get(0)?;
            Ok(json_str)
        })
        .map_err(|e| e.to_string())?;

    for json_result in mcp_ids {
        if let Ok(json_str) = json_result {
            if let Ok(ids_map) = serde_json::from_str::<HashMap<String, String>>(&json_str) {
                active_ids.extend(ids_map.values().cloned());
            }
        }
    }

    // Get IDs from app_settings
    let mut stmt = conn
        .prepare("SELECT value FROM app_settings WHERE key LIKE '%_vault_id' AND value != ''")
        .map_err(|e| e.to_string())?;

    let setting_ids: Vec<String> = stmt
        .query_map([], |row| row.get(0))
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    active_ids.extend(setting_ids);

    // Clean up orphaned entries
    vault
        .cleanup_orphaned_entries(&app_handle, &active_ids)
        .map_err(|e| format!("Failed to cleanup: {}", e))
}