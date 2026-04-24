use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State, Manager};
use crate::commands::auth::AuthState;
use crate::models::{LLMProvider, LLMModel};
use crate::vault::VaultManager;
use crate::db;
use rusqlite::params;
use crate::config::AppConfig;

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ApiKeyStatus {
    pub is_set: bool,
    pub masked_key: Option<String>,
}

fn mask_api_key(api_key: &str) -> String {
    if api_key.len() <= 8 {
        "••••••••".to_string()
    } else {
        format!("{}••••••••{}", 
            &api_key[..4], 
            &api_key[api_key.len()-4..])
    }
}

// Consolidated API key management commands

#[tauri::command]
pub fn set_llm_api_key(
    provider: LLMProvider,
    api_key: String,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<(), String> {
    // Check authentication
    let _user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;

    // Validate API key format based on provider
    if !api_key.starts_with(provider.api_key_prefix()) {
        return Err(format!(
            "Invalid API key format. {} keys should start with '{}'",
            provider.display_name(),
            provider.api_key_prefix()
        ));
    }

    if api_key.len() < 20 {
        return Err("API key appears to be too short".to_string());
    }

    // Store in vault
    let vault = VaultManager::new(&app).map_err(|e| e.to_string())?;
    let vault_id = vault.store_value(
        &app,
        &api_key,
        provider.as_str(),
        &format!("{} API Key", provider.display_name()),
        None,
    ).map_err(|e| format!("Failed to store API key: {}", e))?;

    // Update database with vault ID reference
    let conn = db::get_connection(&app).map_err(|e| e.to_string())?;
    let vault_key = format!("{}_api_key_vault_id", provider.as_str());
    conn.execute(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?1, ?2)",
        params![&vault_key, &vault_id],
    ).map_err(|e| format!("Failed to update settings: {}", e))?;

    log::info!("✅ [Settings] Stored {} API key in vault", provider.display_name());
    Ok(())
}

#[tauri::command]
pub fn get_llm_api_key_status(
    provider: LLMProvider,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<ApiKeyStatus, String> {
    // Check authentication
    let _user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;

    // Get vault ID from database
    let conn = db::get_connection(&app).map_err(|e| e.to_string())?;
    let vault_key = format!("{}_api_key_vault_id", provider.as_str());

    let vault_id: Option<String> = conn
        .query_row(
            "SELECT value FROM app_settings WHERE key = ?1",
            params![&vault_key],
            |row| row.get(0),
        )
        .ok();

    match vault_id {
        Some(id) if !id.is_empty() => {
            // Get value from vault to show masked version
            let vault = VaultManager::new(&app).map_err(|e| e.to_string())?;
            match vault.get_value(&app, &id) {
                Ok(api_key) => Ok(ApiKeyStatus {
                    is_set: true,
                    masked_key: Some(mask_api_key(&api_key)),
                }),
                Err(_) => Ok(ApiKeyStatus {
                    is_set: false,
                    masked_key: None,
                })
            }
        }
        _ => Ok(ApiKeyStatus {
            is_set: false,
            masked_key: None,
        })
    }
}

#[tauri::command]
pub fn clear_llm_api_key(
    provider: LLMProvider,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<(), String> {
    // Check authentication
    let _user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;

    // Get vault ID from database
    let conn = db::get_connection(&app).map_err(|e| e.to_string())?;
    let vault_key = format!("{}_api_key_vault_id", provider.as_str());

    let vault_id: Option<String> = conn
        .query_row(
            "SELECT value FROM app_settings WHERE key = ?1",
            params![&vault_key],
            |row| row.get(0),
        )
        .ok();

    // Delete from vault if exists
    if let Some(id) = vault_id {
        if !id.is_empty() {
            let vault = VaultManager::new(&app).map_err(|e| e.to_string())?;
            let _ = vault.delete_value(&app, &id);
        }
    }

    // Clear vault ID from database
    conn.execute(
        "UPDATE app_settings SET value = '' WHERE key = ?1",
        params![&vault_key],
    ).map_err(|e| format!("Failed to clear settings: {}", e))?;

    log::info!("🗑️ [Settings] Cleared {} API key", provider.display_name());
    Ok(())
}

#[tauri::command]
pub async fn validate_llm_api_key(
    provider: LLMProvider,
    api_key: String,
) -> Result<bool, String> {
    // Basic format validation
    if !api_key.starts_with(provider.api_key_prefix()) {
        return Err(format!("Invalid API key format for {}", provider.display_name()));
    }

    // Make a simple test request based on provider
    let client = reqwest::Client::new();
    
    match provider {
        LLMProvider::Anthropic => validate_anthropic_key(&client, &api_key).await,
        LLMProvider::Gemini => validate_gemini_key(&client, &api_key).await,
        LLMProvider::OpenAI => validate_openai_key(&client, &api_key).await,
    }
}

// Provider-specific validation helpers

async fn validate_anthropic_key(client: &reqwest::Client, api_key: &str) -> Result<bool, String> {
    let test_request = serde_json::json!({
        "model": "claude-3-7-sonnet-latest",
        "max_tokens": 1,
        "messages": [{
            "role": "user",
            "content": "Hi"
        }]
    });

    let response = client
        .post(LLMProvider::Anthropic.api_base_url())
        .header("x-api-key", api_key)
        .header("Content-Type", "application/json")
        .header("anthropic-version", "2023-06-01")
        .json(&test_request)
        .send()
        .await
        .map_err(|e| format!("Failed to validate API key: {}", e))?;

    if response.status().is_success() {
        Ok(true)
    } else {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_default();
        
        match status.as_u16() {
            401 => Err("Invalid API key".to_string()),
            403 => Err("API key does not have sufficient permissions".to_string()),
            429 => Err("Rate limit exceeded. Please try again later.".to_string()),
            _ => Err(format!("API validation failed: {} - {}", status, error_text)),
        }
    }
}

async fn validate_gemini_key(client: &reqwest::Client, api_key: &str) -> Result<bool, String> {
    let test_request = serde_json::json!({
        "contents": [{
            "role": "USER",
            "parts": [{
                "text": "Hi"
            }]
        }],
        "generationConfig": {
            "maxOutputTokens": 1
        }
    });

    let response = client
        .post(format!("{}/models/gemini-2.5-flash:generateContent?key={}", LLMProvider::Gemini.api_base_url(), api_key))
        .header("Content-Type", "application/json")
        .json(&test_request)
        .send()
        .await
        .map_err(|e| format!("Failed to validate API key: {}", e))?;

    if response.status().is_success() {
        Ok(true)
    } else {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_default();

        match status.as_u16() {
            400 => {
                if error_text.contains("API_KEY_INVALID") {
                    Err("Invalid API key".to_string())
                } else {
                    Err(format!("Bad request: {}", error_text))
                }
            }
            403 => Err("API key does not have sufficient permissions".to_string()),
            429 => Err("Rate limit exceeded. Please try again later.".to_string()),
            _ => Err(format!("API validation failed: {} - {}", status, error_text)),
        }
    }
}

async fn validate_openai_key(client: &reqwest::Client, api_key: &str) -> Result<bool, String> {
    let test_request = serde_json::json!({
        "model": "gpt-4o",
        "messages": [{
            "role": "user",
            "content": "Hi"
        }],
        "max_tokens": 1
    });

    let response = client
        .post(format!("{}/chat/completions", LLMProvider::OpenAI.api_base_url()))
        .header("Authorization", format!("Bearer {}", api_key))
        .header("Content-Type", "application/json")
        .json(&test_request)
        .send()
        .await
        .map_err(|e| format!("Failed to validate API key: {}", e))?;

    if response.status().is_success() {
        Ok(true)
    } else {
        let status = response.status();
        let error_text = response.text().await.unwrap_or_default();

        match status.as_u16() {
            401 => Err("Invalid API key".to_string()),
            403 => Err("API key does not have sufficient permissions".to_string()),
            429 => Err("Rate limit exceeded. Please try again later.".to_string()),
            _ => Err(format!("API validation failed: {} - {}", status, error_text)),
        }
    }
}

// Helper function to check if a provider has an API key configured
fn check_provider_has_api_key(app: &AppHandle, provider: LLMProvider) -> bool {
    let Ok(conn) = db::get_connection(&app) else { return false };
    let vault_key = format!("{}_api_key_vault_id", provider.as_str());

    let vault_id: Option<String> = conn
        .query_row(
            "SELECT value FROM app_settings WHERE key = ?1",
            params![&vault_key],
            |row| row.get(0),
        )
        .ok();

    matches!(vault_id, Some(id) if !id.is_empty())
}

// Get/set active model commands

#[tauri::command]
pub fn get_active_model(app: AppHandle) -> Result<LLMModel, String> {
    // Try to get from database first
    let conn = db::get_connection(&app).map_err(|e| e.to_string())?;

    let model_json: Option<String> = conn
        .query_row(
            "SELECT value FROM app_settings WHERE key = 'active_model'",
            params![],
            |row| row.get(0),
        )
        .ok();

    // Helper closure to select a valid default model based on available API keys
    let select_valid_default = || -> LLMModel {
        let available_providers = [
            LLMProvider::Anthropic,
            LLMProvider::Gemini,
            LLMProvider::OpenAI,
        ];

        for provider in available_providers {
            if check_provider_has_api_key(&app, provider) {
                log::info!("✨ [Settings] Selecting default for {}: {}",
                    provider.display_name(),
                    provider.default_model().display_name()
                );
                return provider.default_model();
            }
        }

        // No API keys configured - return hardcoded default
        log::warn!("⚠️ [Settings] No API keys configured - using hardcoded default");
        crate::models::DEFAULT_MODEL
    };

    match model_json {
        Some(json) => {
            // Deserialize stored model
            let stored_model: LLMModel = serde_json::from_str(&json)
                .map_err(|e| format!("Failed to parse active model: {}", e))?;

            // CRITICAL: Validate that the stored model's provider has an API key
            let provider = stored_model.provider();
            if !check_provider_has_api_key(&app, provider) {
                log::warn!("⚠️ [Settings] Stored model {} has no API key - reselecting valid default",
                    stored_model.display_name()
                );

                // Provider has no API key - select a valid default
                let valid_model = select_valid_default();

                // Update database with new valid model
                let new_model_json = serde_json::to_string(&valid_model).map_err(|e| e.to_string())?;
                conn.execute(
                    "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?1, ?2)",
                    params!["active_model", &new_model_json],
                ).map_err(|e| format!("Failed to save active model: {}", e))?;

                log::info!("✅ [Settings] Updated active model to {}", valid_model.display_name());
                return Ok(valid_model);
            }

            // Stored model is valid - return it
            Ok(stored_model)
        }
        None => {
            // No model stored - select default from first available provider
            let default_model = select_valid_default();

            // Save it to database for next time
            let model_json = serde_json::to_string(&default_model).map_err(|e| e.to_string())?;
            conn.execute(
                "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?1, ?2)",
                params!["active_model", &model_json],
            ).map_err(|e| format!("Failed to save active model: {}", e))?;

            Ok(default_model)
        }
    }
}

#[tauri::command]
pub fn set_active_model(
    model: LLMModel,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<(), String> {
    // Check authentication
    let _user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;

    // Store in database for persistence
    let conn = db::get_connection(&app).map_err(|e| e.to_string())?;
    let model_json = serde_json::to_string(&model).map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?1, ?2)",
        params!["active_model", &model_json],
    ).map_err(|e| format!("Failed to save active model: {}", e))?;

    Ok(())
}

// Internal functions for LLM module to get API keys

pub fn get_api_key_for_provider(app: &AppHandle, provider: LLMProvider) -> Result<String, String> {
    // Try to get from vault first
    let conn = db::get_connection(&app).map_err(|e| e.to_string())?;
    let vault_key = format!("{}_api_key_vault_id", provider.as_str());

    let vault_id: Option<String> = conn
        .query_row(
            "SELECT value FROM app_settings WHERE key = ?1",
            params![&vault_key],
            |row| row.get(0),
        )
        .ok();

    if let Some(id) = vault_id {
        if !id.is_empty() {
            let vault = VaultManager::new(app).map_err(|e| e.to_string())?;
            return vault.get_value(app, &id)
                .map_err(|_| format!(
                    "{} API key not configured. Please add your API key in Settings.",
                    provider.display_name()
                ));
        }
    }

    Err(format!(
        "{} API key not configured. Please add your API key in Settings.",
        provider.display_name()
    ))
}


// Get info about a specific model
#[tauri::command]
pub fn get_model_info(model: LLMModel) -> crate::models::ModelInfo {
    model.into()
}

// Get all available providers
#[tauri::command]
pub fn get_available_providers() -> Vec<LLMProvider> {
    vec![LLMProvider::Anthropic, LLMProvider::Gemini, LLMProvider::OpenAI]
}

// Get all available models for a provider
#[tauri::command]
pub fn get_provider_models(provider: LLMProvider) -> Vec<LLMModel> {
    provider.available_models()
}

// Get web app URL based on environment
#[tauri::command]
pub fn get_web_app_url(_app: AppHandle) -> Result<String, String> {
    Ok(String::new())  // No web app in open-source edition
}

// Clear all MCP OAuth tokens and restart servers
#[tauri::command]
pub async fn clear_mcp_oauth_tokens(
    app: AppHandle,
    mcp_registry: State<'_, crate::mcp::registry::MCPRegistry>,
) -> Result<String, String> {
    use std::fs;

    // Step 1: Clear OAuth tokens using cross-platform Rust code
    let mcp_dir = dirs::home_dir()
        .ok_or_else(|| "Could not find home directory".to_string())?
        .join(".mcp");

    if mcp_dir.exists() {
        log::info!("🔍 Found .mcp directory at {}", mcp_dir.display());

        // Recursively delete only .json files, preserve directory structure
        let mut deleted_count = 0;
        let mut deleted_files = Vec::new();

        // Recursive function to walk directories and delete .json files
        fn delete_json_files_recursive(dir: &std::path::Path, deleted_files: &mut Vec<String>, deleted_count: &mut usize) -> Result<(), String> {
            let entries = fs::read_dir(dir)
                .map_err(|e| format!("Failed to read directory {}: {}", dir.display(), e))?;

            for entry in entries {
                if let Ok(entry) = entry {
                    let path = entry.path();

                    if path.is_dir() {
                        // Recursively process subdirectories
                        delete_json_files_recursive(&path, deleted_files, deleted_count)?;
                    } else if path.is_file() {
                        // Only delete .json files
                        if let Some(ext) = path.extension() {
                            if ext == "json" {
                                let relative_path = path.strip_prefix(dir)
                                    .unwrap_or(&path)
                                    .display()
                                    .to_string();

                                log::info!("📄 Deleting token file: {}", relative_path);
                                fs::remove_file(&path)
                                    .map_err(|e| format!("Failed to delete file {}: {}", path.display(), e))?;

                                deleted_files.push(relative_path);
                                *deleted_count += 1;
                            }
                        }
                    }
                }
            }
            Ok(())
        }

        delete_json_files_recursive(&mcp_dir, &mut deleted_files, &mut deleted_count)?;

        if deleted_count > 0 {
            log::info!("🗑️  Deleted {} token files: {}", deleted_count, deleted_files.join(", "));
        } else {
            log::info!("ℹ️  No token files found to delete");
        }

        // Verify .mcp directory still exists
        if mcp_dir.exists() {
            log::info!("✅ .mcp directory and subdirectories PRESERVED at {}", mcp_dir.display());
        } else {
            log::error!("❌ .mcp directory WAS DELETED! Recreating it now...");
            fs::create_dir_all(&mcp_dir)
                .map_err(|e| format!("Failed to recreate .mcp directory: {}", e))?;
            log::info!("✅ .mcp directory recreated at {}", mcp_dir.display());
        }
    } else {
        log::info!("ℹ️ No .mcp directory found at {}, creating it", mcp_dir.display());
        // Create .mcp directory so it's ready for OAuth tokens
        fs::create_dir_all(&mcp_dir)
            .map_err(|e| format!("Failed to create .mcp directory: {}", e))?;
        log::info!("📁 Created .mcp directory at {}", mcp_dir.display());
    }
    
    // Step 2: Reconnect all active MCP servers for all desks
    let desks = crate::commands::get_desks(app.clone())?;
    let mut reconnected_count = 0;
    
    for desk in desks {
        // Use the existing auto-connect command for each desk
        if let Ok(connected) = crate::commands::mcp_auto_connect_desk_servers(
            desk.id.to_string(), 
            app.clone(), 
            mcp_registry.clone()
        ).await {
            reconnected_count += connected.len();
        }
    }
    
    Ok(format!(
        "MCP OAuth tokens cleared and {} servers restarted. Servers will need to re-authenticate on next tool use.",
        reconnected_count
    ))
}