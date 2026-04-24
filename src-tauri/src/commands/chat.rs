use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State, Emitter, Manager};
use crate::db::get_connection;
use crate::commands::auth::AuthState;
use crate::logging;
use crate::models::ConversationUpdatedEvent;
use chrono::Utc;
use rusqlite::{Connection, OptionalExtension, params};
use std::fs;
use std::path::Path;
use serde_json::json;
use sha2::{Sha256, Digest};
use std::fs::File;
use std::io::Read;

/// Tauri command: Creates Help Desk for the current authenticated user (idempotent)
#[tauri::command]
pub fn create_help_desk_for_current_user(
    app: AppHandle,
    state: State<AuthState>,
) -> Result<(), String> {
    let user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    create_help_desk_for_user(&conn, &app, user_id)
}

/// Creates the Help Desk with seed conversations for a specific user
pub fn create_help_desk_for_user(conn: &Connection, app: &AppHandle, user_id: i64) -> Result<(), String> {
    // Check if Help Desk already exists for this user
    let existing_desk = conn.query_row(
        "SELECT d.id FROM desks d
         INNER JOIN conversations c ON c.desk_id = d.id
         WHERE d.name = 'Help Desk' AND c.user_id = ?1
         LIMIT 1",
        params![user_id],
        |row| row.get::<_, String>(0)
    ).optional().map_err(|e| e.to_string())?;

    if existing_desk.is_some() {
        log::info!("✅ Help Desk already exists with conversations for user {}", user_id);
        return Ok(());
    }

    // Check if Help Desk exists at all
    let desk_id = conn.query_row(
        "SELECT id FROM desks WHERE name = 'Help Desk' LIMIT 1",
        [],
        |row| row.get::<_, String>(0)
    ).optional().map_err(|e| e.to_string())?;

    let desk_id = if let Some(id) = desk_id {
        log::info!("📝 Help Desk exists, adding conversations for user {}", user_id);
        id
    } else {
        // Create the Help Desk
        log::info!("🏢 Creating Help Desk for user {}", user_id);
        let new_desk_id = format!("desk-{}", Utc::now().timestamp_millis());
        let integrations_json = serde_json::to_string(&Vec::<String>::new()).unwrap_or_else(|_| "[]".to_string());

        // Read Help Desk configuration
        let system_prompt = read_help_desk_system_prompt();
        let enriched_data = read_help_desk_enriched_data();

        conn.execute(
            "INSERT INTO desks (id, name, description, category, system_prompt, integrations, enriched_data, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                &new_desk_id,
                "Help Desk",
                "Your onboarding and help center",
                "APP HQ",
                &system_prompt,
                &integrations_json,
                &enriched_data,
                Utc::now().to_rfc3339()
            ],
        ).map_err(|e| format!("Failed to create Help Desk: {}", e))?;

        log::info!("✅ Created Help Desk with id: {}", new_desk_id);
        new_desk_id
    };

    // Create seed conversations
    seed_help_desk_conversations(conn, &desk_id, user_id)?;
    log::info!("📚 Added help conversations to Help Desk for user {}", user_id);

    // Register Help Desk documentation as resources
    register_help_desk_docs_as_resources(conn, app)?;

    Ok(())
}

/// Reads the Help Desk system prompt from file
fn read_help_desk_system_prompt() -> String {
    let path = Path::new("help-desk/config/system-prompt.txt");

    // Try to read from file, fallback to default if not found
    fs::read_to_string(path).unwrap_or_else(|_| {
        log::warn!("⚠️ Could not read Help Desk system prompt from file, using default");
        String::from("You are the Help Desk assistant for Open Luigi. Help users learn and effectively use the application.")
    })
}

/// Reads the Help Desk prompt suggestions (workflow and conversation starters) from file
fn read_help_desk_enriched_data() -> String {
    let path = Path::new("help-desk/config/prompt-suggestions.json");

    // Try to read prompt suggestions from file
    match fs::read_to_string(path) {
        Ok(content) => {
            // Parse to verify it's valid JSON
            match serde_json::from_str::<serde_json::Value>(&content) {
                Ok(json_value) => {
                    // Extract both workflowStarters and conversationStarters arrays
                    let empty_array = json!([]);
                    let workflow_starters = json_value.get("workflowStarters")
                        .unwrap_or(&empty_array);
                    let conversation_starters = json_value.get("conversationStarters")
                        .unwrap_or(&empty_array);

                    json!({
                        "workflowStarters": workflow_starters,
                        "conversationStarters": conversation_starters,
                        "contextKeys": []
                    }).to_string()
                }
                Err(e) => {
                    log::warn!("⚠️ Invalid JSON in prompt-suggestions.json: {}", e);
                    json!({
                        "workflowStarters": [],
                        "conversationStarters": [],
                        "contextKeys": []
                    }).to_string()
                }
            }
        }
        Err(_) => {
            log::warn!("⚠️ Could not read Help Desk prompt suggestions from file, using defaults");
            json!({
                "workflowStarters": [
                    "Show me all keyboard shortcuts",
                    "Help me create my first workspace",
                    "What can Open Luigi help me with?"
                ],
                "conversationStarters": [
                    "What tools do you have access to?",
                    "What can you help me with?",
                    "Show me how to use your tools"
                ],
                "contextKeys": []
            }).to_string()
        }
    }
}

/// Reads seed conversations from embedded JSON
fn read_seed_conversations() -> Vec<SeedConversation> {
    // Embed at compile time - works in both dev and production
    let content = include_str!("../../help-desk/config/seed-conversations.json");

    match serde_json::from_str::<SeedConversationsConfig>(content) {
        Ok(config) => {
            log::info!("📚 Loaded {} seed conversations", config.conversations.len());
            config.conversations
        }
        Err(e) => {
            log::warn!("⚠️ Invalid embedded seed-conversations: {}", e);
            Vec::new()
        }
    }
}

/// Ensures Help Desk documentation is registered (migration-safe for existing users)
pub fn ensure_help_desk_docs_registered(app: &AppHandle) -> Result<(), String> {
    let conn = get_connection(app).map_err(|e| e.to_string())?;
    register_help_desk_docs_as_resources(&conn, app)?;
    Ok(())
}

/// Register Help Desk documentation files as resources
pub(crate) fn register_help_desk_docs_as_resources(conn: &Connection, app: &AppHandle) -> Result<(), String> {
    use std::path::PathBuf;

    // Try resource directory first (production), fallback to relative (dev)
    let docs_path = app.path()
        .resource_dir()
        .ok()
        .map(|p| p.join("help-desk/docs"))
        .unwrap_or_else(|| PathBuf::from("help-desk/docs"));

    // Check if the docs directory exists
    if !docs_path.exists() {
        log::warn!("⚠️ Help Desk docs directory not found at {:?}", docs_path);
        return Ok(());
    }

    let docs = vec![
        "help-desk-knowledge.md"
    ];

    for doc_name in docs {
        let file_path = docs_path.join(doc_name);

        if file_path.exists() {
            // Get absolute path
            let absolute_path = match std::fs::canonicalize(&file_path) {
                Ok(path) => path,
                Err(e) => {
                    log::warn!("⚠️ Could not resolve path for {}: {}", doc_name, e);
                    continue;
                }
            };
            let path_str = absolute_path.to_string_lossy().to_string();

            // Check if resource already exists
            let exists: bool = conn.query_row(
                "SELECT 1 FROM resources WHERE path = ?1",
                [&path_str],
                |_| Ok(true)
            ).unwrap_or(false);

            if exists {
                log::debug!("📄 Resource already exists: {}", doc_name);
                continue;
            }

            // Read file and calculate checksum
            let mut file = match File::open(&file_path) {
                Ok(f) => f,
                Err(e) => {
                    log::warn!("⚠️ Could not open {}: {}", doc_name, e);
                    continue;
                }
            };

            let mut buffer = Vec::new();
            if let Err(e) = file.read_to_end(&mut buffer) {
                log::warn!("⚠️ Could not read {}: {}", doc_name, e);
                continue;
            }

            // Calculate SHA256 checksum for ID
            let mut hasher = Sha256::new();
            hasher.update(&buffer);
            let checksum = format!("{:x}", hasher.finalize());

            let file_size = buffer.len() as i64;
            let now = chrono::Utc::now().to_rfc3339();

            // Insert into resources table
            if let Err(e) = conn.execute(
                "INSERT INTO resources (
                    id, path, name, resource_type, file_type, mime_type,
                    size_bytes, checksum, last_verified, last_accessed,
                    access_count, is_available, created_at, updated_at,
                    description, tags
                ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
                params![
                    &checksum,
                    &path_str,
                    doc_name,
                    "file",
                    "md",
                    "text/markdown",
                    file_size,
                    &checksum,
                    &now,
                    &now,
                    0i32,
                    true,
                    &now,
                    &now,
                    Some("Help Desk documentation"),
                    Some("help-desk,documentation")
                ],
            ) {
                log::warn!("⚠️ Failed to register resource {}: {}", doc_name, e);
            } else {
                log::info!("✅ Registered Help Desk resource: {}", doc_name);
            }
        } else {
            log::warn!("⚠️ Help Desk doc not found: {}", doc_name);
        }
    }

    Ok(())
}

/// Structs for deserializing seed conversations JSON
#[derive(serde::Deserialize)]
struct SeedConversationsConfig {
    conversations: Vec<SeedConversation>,
}

#[derive(serde::Deserialize)]
struct SeedConversation {
    title: String,
    messages: Vec<SeedMessage>,
}

#[derive(serde::Deserialize)]
struct SeedMessage {
    role: String,
    content: String,
}

/// Seeds the Help Desk with helpful conversations
pub(crate) fn seed_help_desk_conversations(conn: &Connection, desk_id: &str, user_id: i64) -> Result<(), String> {
    // Read seed conversations from JSON file
    let conversations = read_seed_conversations();

    // Create each conversation
    for conversation in conversations {
        let title = &conversation.title;
        let messages = &conversation.messages;
        // Create conversation - let SQLite auto-generate the ID
        let now = Utc::now().to_rfc3339();
        conn.execute(
            "INSERT INTO conversations (user_id, desk_id, title, created_at, updated_at, message_count)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                user_id,  // Use the actual user's ID
                desk_id,
                title,
                &now,
                &now,  // Set updated_at to same as created_at
                messages.len() as i64
            ],
        ).map_err(|e| format!("Failed to create conversation '{}': {}", title, e))?;
        
        // Get the auto-generated conversation ID
        let conv_id = conn.last_insert_rowid();
        
        // Insert messages
        for (sequence, message) in messages.iter().enumerate() {
            let item_id = format!("item-{}-{}", Utc::now().timestamp_millis(), sequence);
            
            conn.execute(
                "INSERT INTO chat_message_items 
                 (item_id, conversation_id, item_type, sequence, content, created_at) 
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
                params![
                    &item_id,
                    conv_id,  // Use the integer ID directly
                    &message.role,
                    sequence as i64,
                    &message.content,
                    Utc::now().to_rfc3339()
                ],
            ).map_err(|e| format!("Failed to insert message: {}", e))?;
        }
        
        log::info!("  📝 Created conversation: '{}'", title);
    }
    
    Ok(())
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Desk {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub category: String,
    pub integrations: String, // JSON string
    pub theme: Option<String>,
    #[serde(rename = "enrichedData")]
    pub enriched_data: Option<String>,
    #[serde(rename = "systemPrompt")]
    pub system_prompt: Option<String>,
    pub position: i32,
    #[serde(rename = "createdAt")]
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Conversation {
    pub id: i64,
    pub title: String,
    #[serde(rename = "deskId")]
    pub desk_id: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "messageCount")]
    pub message_count: i64,
}


#[derive(Debug, Serialize)]
pub struct NewConversation {
    pub id: i64,
}

#[tauri::command]
pub fn get_desks(
    app: AppHandle,
) -> Result<Vec<Desk>, String> {
    log::info!("📚 Getting desks from database");
    
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, name, description, category, integrations, theme, enriched_data, system_prompt, position, created_at
         FROM desks
         ORDER BY position ASC, created_at ASC"
    ).map_err(|e| e.to_string())?;

    let desks = stmt.query_map([], |row| {
        Ok(Desk {
            id: row.get(0)?,
            name: row.get(1)?,
            description: row.get(2)?,
            category: row.get(3)?,
            integrations: row.get(4)?,
            theme: row.get(5)?,
            enriched_data: row.get(6)?,
            system_prompt: row.get(7)?,
            position: row.get(8)?,
            created_at: row.get(9)?,
        })
    }).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>()
    .map_err(|e| e.to_string())?;
    
    log::info!("📚 Found {} desks", desks.len());
    Ok(desks)
}

// Helper function to get a desk by ID
pub fn get_desk_by_id(desk_id: &str, app: &AppHandle) -> Result<Option<Desk>, String> {
    let conn = get_connection(app).map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, name, description, category, integrations, theme, enriched_data, system_prompt, position, created_at
         FROM desks
         WHERE id = ?1"
    ).map_err(|e| e.to_string())?;

    let desk = stmt.query_row([desk_id], |row| {
        Ok(Desk {
            id: row.get(0)?,
            name: row.get(1)?,
            description: row.get(2)?,
            category: row.get(3)?,
            integrations: row.get(4)?,
            theme: row.get(5)?,
            enriched_data: row.get(6)?,
            system_prompt: row.get(7)?,
            position: row.get(8)?,
            created_at: row.get(9)?,
        })
    }).optional().map_err(|e| e.to_string())?;
    
    Ok(desk)
}

#[tauri::command]
pub fn create_desk(
    name: String,
    description: Option<String>,
    category: String,
    system_prompt: Option<String>,
    enriched_data: Option<String>,
    app: AppHandle,
) -> Result<Desk, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Generate unique desk ID using timestamp
    let desk_id = format!("desk-{}", Utc::now().timestamp_millis());
    
    // Category is now flexible - any string is valid
    // Users can create custom categories as needed
    
    // Set default integrations as empty array
    let integrations = "[]".to_string();
    
    // Get the next position value
    let next_position: i32 = conn.query_row(
        "SELECT COALESCE(MAX(position), -1) + 1 FROM desks",
        [],
        |row| row.get(0)
    ).map_err(|e| e.to_string())?;
    
    // Insert new desk into database
    conn.execute(
        "INSERT INTO desks (id, name, description, category, integrations, theme, system_prompt, enriched_data, position)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            desk_id.clone(),
            name.clone(),
            description.clone().unwrap_or_default(),
            category.clone(),
            integrations.clone(),
            "default".to_string(), // Default theme
            system_prompt.clone().unwrap_or_default(),
            enriched_data.clone().unwrap_or_default(),
            next_position,
        ],
    ).map_err(|e| e.to_string())?;
    
    // Get the current timestamp for created_at
    let created_at = Utc::now().format("%Y-%m-%d %H:%M:%S").to_string();
    
    // Log desk creation
    logging::log_server_added(&name, &desk_id);
    
    // Return the created desk
    Ok(Desk {
        id: desk_id,
        name,
        description,
        category,
        integrations,
        theme: Some("default".to_string()),
        enriched_data,
        system_prompt,
        position: next_position,
        created_at,
    })
}

#[tauri::command]
pub fn update_desk(
    desk_id: String,
    name: String,
    category: String,
    description: Option<String>,
    system_prompt: Option<String>,
    auth_state: State<AuthState>,
    app: AppHandle,
) -> Result<Desk, String> {
    // Check authentication
    let current_user_id = auth_state.current_user_id.lock().unwrap();
    if current_user_id.is_none() {
        return Err("Not authenticated".to_string());
    }
    
    // Update desk in database
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    conn.execute(
        "UPDATE desks SET name = ?1, category = ?2, description = ?3, system_prompt = ?4 
         WHERE id = ?5",
        params![name, category, description, system_prompt, desk_id],
    ).map_err(|e| e.to_string())?;
    
    // Log desk update
    log::info!("📝 Updated desk: {} ({})", name, desk_id);
    
    // Get the updated desk
    let updated_desk = get_desk_by_id(&desk_id, &app)?
        .ok_or_else(|| "Desk not found".to_string())?;
    
    // Emit desk-updated event
    app.emit("desk-updated", &updated_desk)
        .map_err(|e| format!("Failed to emit desk-updated event: {}", e))?;
    
    Ok(updated_desk)
}

// Note: If we add a delete_desk command in the future, add this protection:
// if desk_name == "Help Desk" {
//     return Err("Cannot delete the Help Desk".to_string());
// }

#[derive(Debug, Serialize, Deserialize)]
pub struct DeskPosition {
    pub id: String,
    pub position: i32,
}

#[tauri::command]
pub fn update_desk_positions(
    positions: Vec<DeskPosition>,
    app: AppHandle,
) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Use a transaction to ensure all updates succeed or none do
    let tx = conn.unchecked_transaction().map_err(|e| e.to_string())?;
    
    let positions_count = positions.len();
    
    for desk_pos in positions {
        tx.execute(
            "UPDATE desks SET position = ?1 WHERE id = ?2",
            params![desk_pos.position, desk_pos.id],
        ).map_err(|e| format!("Failed to update position for desk {}: {}", desk_pos.id, e))?;
    }
    
    tx.commit().map_err(|e| format!("Failed to commit position updates: {}", e))?;

    log::info!("✅ Updated positions for {} desks", positions_count);

    Ok(())
}

#[tauri::command]
pub fn delete_desk(
    desk_id: String,
    auth_state: State<AuthState>,
    app: AppHandle,
) -> Result<(), String> {
    // Check authentication
    let current_user_id = auth_state.current_user_id.lock().unwrap();
    if current_user_id.is_none() {
        return Err("Not authenticated".to_string());
    }

    // Get desk details to check name
    let desk = get_desk_by_id(&desk_id, &app)?
        .ok_or_else(|| "Desk not found".to_string())?;

    // Protect Help Desk from deletion
    if desk.name == "Help Desk" {
        return Err("Cannot delete the Help Desk".to_string());
    }

    // Delete desk from database (CASCADE will handle conversations, mcp_servers, prompts, etc.)
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let rows_affected = conn.execute(
        "DELETE FROM desks WHERE id = ?1",
        params![desk_id],
    ).map_err(|e| e.to_string())?;

    if rows_affected == 0 {
        return Err("Desk not found".to_string());
    }

    log::info!("🗑️ Deleted desk: {} ({})", desk.name, desk_id);

    Ok(())
}

#[tauri::command]
pub fn get_conversations_for_desk(
    desk_id: String,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<Vec<Conversation>, String> {
    let user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;
    
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, title, desk_id, created_at, message_count FROM conversations WHERE user_id = ?1 AND desk_id = ?2 ORDER BY updated_at DESC"
    ).map_err(|e| e.to_string())?;
    
    let conversations = stmt.query_map([user_id.to_string(), desk_id.clone()], |row| {
        Ok(Conversation {
            id: row.get(0)?,
            title: row.get(1)?,
            desk_id: row.get(2)?,
            created_at: row.get(3)?,
            message_count: row.get(4)?,
        })
    }).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>()
    .map_err(|e| e.to_string())?;
    
    // Create conversation count data for logging
    let conversation_counts: Vec<(i64, i64)> = conversations
        .iter()
        .map(|c| (c.id, c.message_count))
        .collect();
    
    // Log conversation loading with detailed statistics
    logging::log_conversations_loaded(&desk_id, conversations.len(), &conversation_counts);
    
    Ok(conversations)
}

#[tauri::command]
pub fn debug_database_contents(app: AppHandle) -> Result<String, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let mut debug_info = String::new();
    
    // Check conversations table
    debug_info.push_str("=== CONVERSATIONS TABLE ===\n");
    let mut stmt = conn.prepare("SELECT id, user_id, desk_id, title, created_at, updated_at, message_count FROM conversations ORDER BY created_at DESC").map_err(|e| e.to_string())?;
    let conversations = stmt.query_map([], |row| {
        Ok(format!("ID: {}, user_id: {}, desk_id: '{}', title: '{}', created_at: '{}', updated_at: '{}', message_count: {}",
            row.get::<_, i64>(0)?, 
            row.get::<_, i64>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, String>(3)?,
            row.get::<_, String>(4)?,
            row.get::<_, String>(5)?,
            row.get::<_, i64>(6)?
        ))
    }).map_err(|e| e.to_string())?;
    
    for conv in conversations {
        match conv {
            Ok(conv_str) => {
                debug_info.push_str(&format!("  {}\n", conv_str));
            },
            Err(e) => {
                debug_info.push_str(&format!("  ERROR: {}\n", e));
            }
        }
    }
    
    // Check user_sessions table
    debug_info.push_str("\n=== USER_SESSIONS TABLE ===\n");
    let mut stmt = conn.prepare("SELECT id, user_id, session_token, is_active, created_at, last_accessed FROM user_sessions ORDER BY last_accessed DESC").map_err(|e| e.to_string())?;
    let sessions = stmt.query_map([], |row| {
        Ok(format!("ID: {}, user_id: {}, session_token: '{}', is_active: {}, created_at: '{}', last_accessed: '{}'",
            row.get::<_, i64>(0)?,
            row.get::<_, i64>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, bool>(3)?,
            row.get::<_, String>(4)?,
            row.get::<_, String>(5)?
        ))
    }).map_err(|e| e.to_string())?;
    
    for session in sessions {
        match session {
            Ok(session_str) => {
                debug_info.push_str(&format!("  {}\n", session_str));
            },
            Err(e) => {
                debug_info.push_str(&format!("  ERROR: {}\n", e));
            }
        }
    }
    
    Ok(debug_info)
}

#[tauri::command]
pub fn create_conversation_for_desk(
    desk_id: String,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<NewConversation, String> {
    let user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO conversations (user_id, desk_id, title, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![user_id.to_string(), desk_id, "New Chat".to_string(), &now, &now],
    ).map_err(|e| e.to_string())?;

    let id = conn.last_insert_rowid();

    Ok(NewConversation { id })
}

#[tauri::command]
pub fn get_conversation(
    id: i64,
    app: AppHandle,
) -> Result<Conversation, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, title, desk_id, created_at, message_count 
         FROM conversations 
         WHERE id = ?1"
    ).map_err(|e| e.to_string())?;
    
    let conversation = stmt.query_row([id], |row| {
        Ok(Conversation {
            id: row.get(0)?,
            title: row.get(1)?,
            desk_id: row.get(2)?,
            created_at: row.get(3)?,
            message_count: row.get(4)?,
        })
    }).map_err(|e| match e {
        rusqlite::Error::QueryReturnedNoRows => "Conversation not found".to_string(),
        _ => e.to_string(),
    })?;
    
    Ok(conversation)
}

#[tauri::command]
pub fn update_conversation_title(
    id: i64,
    title: String,
    app: AppHandle,
) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    conn.execute(
        "UPDATE conversations SET title = ?1 WHERE id = ?2",
        params![&title, id],
    ).map_err(|e| e.to_string())?;
    
    // Get the current message count
    let message_count: i32 = conn.query_row(
        "SELECT message_count FROM conversations WHERE id = ?1",
        [id],
        |row| row.get(0)
    ).map_err(|e| e.to_string())?;
    
    // Emit the conversation updated event
    app.emit("conversation-updated", ConversationUpdatedEvent {
        conversation_id: id,
        title: title.clone(),
        message_count,
    }).map_err(|e| e.to_string())?;
    
    Ok(())
}

#[tauri::command]
pub fn delete_conversation(
    id: i64,
    app: AppHandle,
) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Delete the conversation - CASCADE will handle chat_message_items
    conn.execute(
        "DELETE FROM conversations WHERE id = ?1",
        [id],
    ).map_err(|e| e.to_string())?;
    
    Ok(())
}

// Chat message items persistence

#[derive(Debug, Serialize, Deserialize)]
pub struct ChatMessageItem {
    pub item_id: String,
    pub conversation_id: i64,
    pub item_type: String,
    pub sequence: i64,
    pub round_number: Option<i64>,
    pub content: Option<String>,
    pub thoughts: Option<String>,
    pub tool_name: Option<String>,
    pub tool_use_id: Option<String>,
    pub execution_id: Option<String>,
    pub parameters: Option<String>,
    pub result: Option<String>,
    pub error: Option<String>,
    pub execution_time_ms: Option<i64>,
    pub level: Option<String>,
    pub file_resource_ids: Option<String>,  // JSON array of resource IDs
    pub created_at: String,
}

// Helper to get next sequence number
pub fn get_next_sequence(conn: &Connection, conversation_id: i64) -> Result<i64, rusqlite::Error> {
    let max_seq: Option<i64> = conn.query_row(
        "SELECT MAX(sequence) FROM chat_message_items WHERE conversation_id = ?1",
        [conversation_id],
        |row| row.get(0)
    ).unwrap_or(None);
    
    Ok(max_seq.unwrap_or(0) + 1)
}

#[tauri::command]
pub fn save_chat_message_item(
    item: ChatMessageItem,
    app: AppHandle,
) -> Result<(), String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    conn.execute(
        "INSERT INTO chat_message_items (
            item_id, conversation_id, item_type, sequence, round_number,
            content, thoughts, tool_name, tool_use_id, execution_id,
            parameters, result, error, execution_time_ms, level, file_resource_ids
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
        rusqlite::params![
            item.item_id,
            item.conversation_id,
            item.item_type,
            item.sequence,
            item.round_number,
            item.content,
            item.thoughts,
            item.tool_name,
            item.tool_use_id,
            item.execution_id,
            item.parameters,
            item.result,
            item.error,
            item.execution_time_ms,
            item.level,
            item.file_resource_ids
        ],
    ).map_err(|e| e.to_string())?;
    
    // Update conversation timestamp and message count
    conn.execute(
        "UPDATE conversations SET updated_at = CURRENT_TIMESTAMP, message_count = message_count + 1 WHERE id = ?1",
        [item.conversation_id],
    ).map_err(|e| e.to_string())?;
    
    // Get the updated title and message count
    let (title, message_count): (String, i32) = conn.query_row(
        "SELECT title, message_count FROM conversations WHERE id = ?1",
        [item.conversation_id],
        |row| Ok((row.get(0)?, row.get(1)?))
    ).map_err(|e| e.to_string())?;
    
    // Emit the conversation updated event
    app.emit("conversation-updated", ConversationUpdatedEvent {
        conversation_id: item.conversation_id,
        title,
        message_count,
    }).map_err(|e| e.to_string())?;
    
    Ok(())
}

#[tauri::command]
pub fn load_chat_message_items(
    conversation_id: i64,
    app: AppHandle,
) -> Result<Vec<ChatMessageItem>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT item_id, conversation_id, item_type, sequence, round_number,
                content, thoughts, tool_name, tool_use_id, execution_id,
                parameters, result, error, execution_time_ms, level, file_resource_ids, created_at
         FROM chat_message_items
         WHERE conversation_id = ?1
         ORDER BY sequence ASC"
    ).map_err(|e| e.to_string())?;
    
    let items = stmt.query_map([conversation_id], |row| {
        Ok(ChatMessageItem {
            item_id: row.get(0)?,
            conversation_id: row.get(1)?,
            item_type: row.get(2)?,
            sequence: row.get(3)?,
            round_number: row.get(4)?,
            content: row.get(5)?,
            thoughts: row.get(6)?,
            tool_name: row.get(7)?,
            tool_use_id: row.get(8)?,
            execution_id: row.get(9)?,
            parameters: row.get(10)?,
            result: row.get(11)?,
            error: row.get(12)?,
            execution_time_ms: row.get(13)?,
            level: row.get(14)?,
            file_resource_ids: row.get(15)?,
            created_at: row.get(16)?,
        })
    }).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>()
    .map_err(|e| e.to_string())?;
    
    Ok(items)
}

// Prompt library types and commands

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PromptVariable {
    pub name: String,
    pub description: Option<String>,
    #[serde(rename = "defaultValue")]
    pub default_value: Option<String>,
    pub required: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct Prompt {
    pub id: i64,
    #[serde(rename = "deskId")]
    pub desk_id: String,
    pub title: String,
    pub content: String,
    pub variables: Vec<PromptVariable>,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

#[derive(Debug, Deserialize)]
pub struct CreatePromptRequest {
    #[serde(rename = "deskId")]
    pub desk_id: String,
    pub title: String,
    pub content: String,
    pub variables: Vec<PromptVariable>,
}

#[tauri::command]
pub fn create_prompt(
    request: CreatePromptRequest,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<Prompt, String> {
    // Check authentication
    let user_id = state.current_user_id.lock().unwrap();
    if user_id.is_none() {
        return Err("Not authenticated".to_string());
    }
    
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Serialize variables to JSON
    let variables_json = serde_json::to_string(&request.variables)
        .map_err(|e| e.to_string())?;
    
    // Insert the prompt
    conn.execute(
        "INSERT INTO prompts (desk_id, title, content, variables) VALUES (?1, ?2, ?3, ?4)",
        rusqlite::params![
            request.desk_id,
            request.title,
            request.content,
            variables_json
        ],
    ).map_err(|e| e.to_string())?;
    
    let prompt_id = conn.last_insert_rowid();
    
    // Retrieve the created prompt
    let prompt = conn.query_row(
        "SELECT id, desk_id, title, content, variables, created_at, updated_at 
         FROM prompts WHERE id = ?1",
        [prompt_id],
        |row| {
            let variables_json: String = row.get(4)?;
            let variables: Vec<PromptVariable> = serde_json::from_str(&variables_json)
                .unwrap_or_else(|_| Vec::new());
            
            Ok(Prompt {
                id: row.get(0)?,
                desk_id: row.get(1)?,
                title: row.get(2)?,
                content: row.get(3)?,
                variables,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        }
    ).map_err(|e| e.to_string())?;

    log::info!("📝 Created prompt '{}' for desk {}", prompt.title, prompt.desk_id);

    Ok(prompt)
}

#[tauri::command]
pub fn get_prompts_for_desk(
    desk_id: String,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<Vec<Prompt>, String> {
    // Check authentication
    let user_id = state.current_user_id.lock().unwrap();
    if user_id.is_none() {
        return Err("Not authenticated".to_string());
    }
    
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    let mut stmt = conn.prepare(
        "SELECT id, desk_id, title, content, variables, created_at, updated_at 
         FROM prompts 
         WHERE desk_id = ?1
         ORDER BY created_at DESC"
    ).map_err(|e| e.to_string())?;
    
    let prompts = stmt.query_map([desk_id], |row| {
        let variables_json: String = row.get(4)?;
        let variables: Vec<PromptVariable> = serde_json::from_str(&variables_json)
            .unwrap_or_else(|_| Vec::new());
        
        Ok(Prompt {
            id: row.get(0)?,
            desk_id: row.get(1)?,
            title: row.get(2)?,
            content: row.get(3)?,
            variables,
            created_at: row.get(5)?,
            updated_at: row.get(6)?,
        })
    }).map_err(|e| e.to_string())?
    .collect::<Result<Vec<_>, _>>()
    .map_err(|e| e.to_string())?;
    
    Ok(prompts)
}

#[tauri::command]
pub fn delete_prompt(
    prompt_id: i64,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<(), String> {
    // Check authentication
    let user_id = state.current_user_id.lock().unwrap();
    if user_id.is_none() {
        return Err("Not authenticated".to_string());
    }
    
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Get prompt title for logging
    let title: String = conn.query_row(
        "SELECT title FROM prompts WHERE id = ?1",
        [prompt_id],
        |row| row.get(0)
    ).unwrap_or_else(|_| "Unknown".to_string());
    
    // Delete the prompt
    conn.execute(
        "DELETE FROM prompts WHERE id = ?1",
        [prompt_id],
    ).map_err(|e| e.to_string())?;
    
    log::info!("🗑️ Deleted prompt '{}'", title);
    Ok(())
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct UpdatePromptRequest {
    pub id: i64,
    pub title: String,
    pub content: String,
    pub variables: Vec<PromptVariable>,
}

#[tauri::command]
pub fn update_prompt(
    request: UpdatePromptRequest,
    app: AppHandle,
    state: State<AuthState>,
) -> Result<Prompt, String> {
    // Check authentication
    let user_id = state.current_user_id.lock().unwrap();
    if user_id.is_none() {
        return Err("Not authenticated".to_string());
    }
    
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Serialize variables to JSON
    let variables_json = serde_json::to_string(&request.variables)
        .map_err(|e| e.to_string())?;
    
    // Update the prompt
    conn.execute(
        "UPDATE prompts SET title = ?1, content = ?2, variables = ?3, updated_at = datetime('now')
         WHERE id = ?4",
        rusqlite::params![
            request.title,
            request.content,
            variables_json,
            request.id
        ],
    ).map_err(|e| e.to_string())?;
    
    // Retrieve the updated prompt
    let prompt = conn.query_row(
        "SELECT id, desk_id, title, content, variables, created_at, updated_at 
         FROM prompts WHERE id = ?1",
        [request.id],
        |row| {
            let variables_json: String = row.get(4)?;
            let variables: Vec<PromptVariable> = serde_json::from_str(&variables_json)
                .unwrap_or_else(|_| Vec::new());
            
            Ok(Prompt {
                id: row.get(0)?,
                desk_id: row.get(1)?,
                title: row.get(2)?,
                content: row.get(3)?,
                variables,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        }
    ).map_err(|e| e.to_string())?;
    
    log::info!("✏️ Updated prompt '{}'", request.title);
    Ok(prompt)
}

#[tauri::command]
pub fn get_desk_tool_calls_count(
    desk_id: String,
    app: AppHandle,
) -> Result<i64, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;
    
    // Count tool executions for all conversations in this desk
    let count: i64 = conn.query_row(
        "SELECT COUNT(*) 
         FROM chat_message_items cmi
         INNER JOIN conversations c ON cmi.conversation_id = c.id
         WHERE c.desk_id = ?1 AND cmi.item_type = 'tool_execution'",
        [desk_id],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    Ok(count)
}

#[tauri::command]
pub fn get_help_desk_resource_ids(
    app: AppHandle,
) -> Result<Vec<String>, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    // Get the resource IDs for the Help Desk documentation files
    let doc_names = vec![
        "help-desk-knowledge.md"
    ];

    let mut resource_ids = Vec::new();

    for doc_name in doc_names {
        // Query for resources that end with the doc name (to handle different path prefixes)
        let id_result: Result<String, rusqlite::Error> = conn.query_row(
            "SELECT id FROM resources WHERE path LIKE ? AND is_available = 1",
            [format!("%{}", doc_name)],
            |row| row.get(0)
        );

        match id_result {
            Ok(id) => {
                log::info!("📚 Found Help Desk resource: {} -> {}", doc_name, id);
                resource_ids.push(id);
            }
            Err(e) => {
                log::warn!("⚠️ Help Desk resource not found: {} - {}", doc_name, e);
            }
        }
    }

    log::info!("📚 Returning {} Help Desk resource IDs", resource_ids.len());
    Ok(resource_ids)
}

#[tauri::command]
pub fn get_desk_resources_count(
    _desk_id: String,
    app: AppHandle,
) -> Result<i64, String> {
    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    // Count unique resources referenced in conversations for this desk
    // Resources are stored in metadata field of chat_message_items
    // For now, we'll count from the global resources table that are recently accessed
    let count: i64 = conn.query_row(
        "SELECT COUNT(DISTINCT r.id)
         FROM resources r
         WHERE r.last_accessed >= datetime('now', '-30 days')",
        [],
        |row| row.get(0),
    ).map_err(|e| e.to_string())?;
    
    Ok(count)
}