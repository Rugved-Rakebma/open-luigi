#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

mod commands;
mod config;
mod db;
mod llm;
mod mcp;
mod logging;
mod magic;
mod models;
mod vault;

use commands::auth::AuthState;
use commands::llm_interaction::InteractionState;
use config::AppConfig;
use mcp::MCPRegistry;
use std::sync::Mutex;
use tauri::Manager;

fn main() {
    // Initialize logging
    env_logger::Builder::from_default_env()
        .filter_level(log::LevelFilter::Info)
        .format_timestamp_secs()
        .init();

    log::info!("🚀 Starting Open Luigi application");

    // Load app configuration
    let app_config = AppConfig::load();
    let mcp_registry = MCPRegistry::new();

    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            log::info!("🔄 Single instance activated - bringing window to front");

            // Focus the main window when another instance tries to start
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();

                // Request user attention on macOS to bring app to front
                #[cfg(target_os = "macos")]
                {
                    let _ = window.request_user_attention(Some(tauri::UserAttentionType::Critical));
                }

                log::info!("🎯 Focused main window from single instance handler");
            }
        }))
        .setup(|app| {
            // Initialize database
            log::info!("🗄️ Initializing database");
            db::init_db(&app.handle())?;
            log::info!("✅ Database initialized successfully");

            // Ensure Help Desk documentation is registered (migration for existing users)
            log::info!("📚 Checking Help Desk documentation registration");
            if let Err(e) = commands::chat::ensure_help_desk_docs_registered(&app.handle()) {
                log::warn!("⚠️ Failed to ensure Help Desk docs registered: {}", e);
            } else {
                log::info!("✅ Help Desk documentation verified");
            }

            // Initialize npm directories for bundled Node.js
            log::info!("📦 Initializing npm directories for bundled Node.js");
            if let Err(e) = mcp::transport::initialize_npm_directories() {
                log::error!("Failed to initialize npm directories: {}", e);
                // Don't fail app startup, just log the error
                // The directories will be created on-demand when needed
            }

            Ok(())
        })
        .manage(app_config)
        .manage(AuthState {
            current_user_id: Mutex::new(None),
        })
        .manage(mcp_registry)
        .manage(InteractionState::new())
        .invoke_handler(tauri::generate_handler![
            commands::ensure_local_user,
            commands::logout,
            commands::get_current_user,
            commands::open_external_url,
            commands::get_desks,
            commands::create_desk,
            commands::update_desk,
            commands::update_desk_positions,
            commands::delete_desk,
            commands::create_help_desk_for_current_user,
            commands::get_conversations_for_desk,
            commands::create_conversation_for_desk,
            commands::get_conversation,
            commands::update_conversation_title,
            commands::delete_conversation,
            commands::debug_database_contents,
            commands::save_chat_message_item,
            commands::load_chat_message_items,
            commands::execute_llm_interaction,
            commands::cancel_llm_interaction,
            commands::set_llm_api_key,
            commands::get_llm_api_key_status,
            commands::clear_llm_api_key,
            commands::validate_llm_api_key,
            commands::get_active_model,
            commands::set_active_model,
            commands::get_model_info,
            commands::get_available_providers,
            commands::get_provider_models,
            commands::get_web_app_url,
            commands::clear_mcp_oauth_tokens,
            commands::mcp_add_server,
            commands::mcp_list_servers,
            commands::mcp_update_server,
            commands::mcp_delete_server,
            commands::mcp_connect_server,
            commands::mcp_disconnect_server,
            commands::mcp_get_status,
            commands::mcp_list_tools,
            commands::mcp_list_resources,
            commands::mcp_list_prompts,
            commands::mcp_call_tool,
            commands::mcp_call_server_tool,
            commands::mcp_get_resource,
            commands::mcp_get_server_resource,
            commands::mcp_get_prompt,
            commands::mcp_get_server_prompt,
            commands::mcp_test_connection,
            commands::mcp_get_all_server_statuses,
            commands::mcp_get_desk_capabilities,
            commands::mcp_get_server_capabilities,
            commands::mcp_auto_connect_desk_servers,
            commands::execute_mcp_tool,
            commands::log_desk_switch,
            magic::execute_magic_operation,
            magic::execute_magic_operation_advanced,
            magic::get_magic_logs_directory,
            commands::create_prompt,
            commands::get_prompts_for_desk,
            commands::delete_prompt,
            commands::update_prompt,
            commands::get_desk_tool_calls_count,
            commands::get_desk_resources_count,
            commands::get_help_desk_resource_ids,
            commands::check_prerequisites,
            commands::close_splashscreen,
            commands::list_output_styles,
            commands::get_output_style,
            // Resource pool commands
            commands::add_or_get_resource,
            commands::list_resources,
            commands::get_resource,
            commands::get_conversation_resources,
            commands::remove_resource,
            commands::verify_resources,
            commands::read_file_content,
            commands::open_file_external,
            // Vault commands
            commands::vault_store_credential,
            commands::vault_get_credential,
            commands::vault_update_credential,
            commands::vault_delete_credential,
            commands::vault_list_credentials,
            commands::vault_store_mcp_env,
            commands::vault_resolve_ids,
            commands::vault_cleanup_orphaned,
            commands::vault_search_by_provider,
            commands::vault_get_credential_metadata,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
