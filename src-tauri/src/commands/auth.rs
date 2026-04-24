use serde::{Deserialize, Serialize};
use tauri::{AppHandle, State};
use crate::db::get_connection;
use crate::logging; // Used by log_desk_switch command
use std::sync::Mutex;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct User {
    pub id: i64,
    pub email: String,
    pub name: String,
    #[serde(rename = "displayName")]
    pub display_name: Option<String>,
    #[serde(rename = "avatarUrl")]
    pub avatar_url: Option<String>,
    #[serde(rename = "onboardingCompleted")]
    pub onboarding_completed: bool,
}

pub struct AuthState {
    pub current_user_id: Mutex<Option<i64>>,
}

/// Default local user email for open source single-user mode
const LOCAL_USER_EMAIL: &str = "local@openluigi.local";
const LOCAL_USER_NAME: &str = "Local User";

/// Ensure a local user exists, creating one if necessary.
/// This is the primary auth command for the open source version.
/// Returns the local user, auto-creating on first launch.
#[tauri::command]
pub fn ensure_local_user(app: AppHandle, state: State<AuthState>) -> Result<User, String> {
    log::info!("🔐 [AUTH] Ensuring local user exists");

    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    // Try to find existing local user
    let user_result = conn.query_row(
        "SELECT id, email, name, display_name, onboarding_completed FROM users WHERE email = ?1",
        [LOCAL_USER_EMAIL],
        |row| Ok((
            row.get::<_, i64>(0)?,
            row.get::<_, String>(1)?,
            row.get::<_, String>(2)?,
            row.get::<_, Option<String>>(3)?,
            row.get::<_, bool>(4)?
        )),
    );

    let (user_id, user_email, user_name, display_name, onboarding_completed) = match user_result {
        Ok(data) => {
            log::info!("✅ [AUTH] Found existing local user");
            data
        }
        Err(rusqlite::Error::QueryReturnedNoRows) => {
            log::info!("📝 [AUTH] Creating new local user");

            // Create the default local user
            conn.execute(
                "INSERT INTO users (email, name, display_name, onboarding_completed) VALUES (?1, ?2, ?3, 1)",
                [LOCAL_USER_EMAIL, LOCAL_USER_NAME, LOCAL_USER_NAME],
            ).map_err(|e| format!("Failed to create local user: {}", e))?;

            let id = conn.last_insert_rowid();

            // Create an active session
            let session_token = uuid::Uuid::new_v4().to_string();
            conn.execute(
                "INSERT INTO user_sessions (user_id, session_token, is_active) VALUES (?1, ?2, true)",
                (&id, &session_token),
            ).map_err(|e| format!("Failed to create session: {}", e))?;

            log::info!("✅ [AUTH] Created local user with id {}", id);

            (id, LOCAL_USER_EMAIL.to_string(), LOCAL_USER_NAME.to_string(), Some(LOCAL_USER_NAME.to_string()), true)
        }
        Err(e) => {
            log::error!("❌ [AUTH] Database error: {}", e);
            return Err(format!("Database error: {}", e));
        }
    };

    // Set current user in memory
    *state.current_user_id.lock().unwrap() = Some(user_id);

    Ok(User {
        id: user_id,
        email: user_email.clone(),
        name: user_name,
        display_name,
        avatar_url: Some(format!("https://api.dicebear.com/7.x/avataaars/svg?seed={}", user_email)),
        onboarding_completed,
    })
}

/// Logout - no-op stub for interface compatibility
#[tauri::command]
pub fn logout(_app: AppHandle, state: State<AuthState>) -> Result<(), String> {
    log::info!("🔐 [AUTH] Logout called (no-op in open source mode)");
    // Clear memory state for consistency
    *state.current_user_id.lock().unwrap() = None;
    Ok(())
}

/// Get current user - calls ensure_local_user internally
#[tauri::command]
pub fn get_current_user(app: AppHandle, state: State<AuthState>) -> Result<Option<User>, String> {
    // In open source mode, we always have a local user
    let user = ensure_local_user(app, state)?;
    Ok(Some(user))
}

/// Log desk switch with divider and comprehensive statistics
#[tauri::command]
pub async fn log_desk_switch(desk_name: String, desk_id: String, app: AppHandle, state: State<'_, AuthState>) -> Result<(), String> {
    let user_id = state.current_user_id.lock().unwrap()
        .ok_or_else(|| "Not authenticated".to_string())?;

    let conn = get_connection(&app).map_err(|e| e.to_string())?;

    // Get conversation count for this desk
    let conversation_count: i64 = conn.query_row(
        "SELECT COUNT(*) FROM conversations WHERE user_id = ?1 AND desk_id = ?2",
        [user_id.to_string(), desk_id.clone()],
        |row| row.get(0)
    ).map_err(|e| e.to_string())?;

    // Get total message count for this desk
    let total_messages: i64 = conn.query_row(
        "SELECT COUNT(*) FROM chat_message_items m
         JOIN conversations c ON m.conversation_id = c.id
         WHERE c.user_id = ?1 AND c.desk_id = ?2",
        [user_id.to_string(), desk_id.clone()],
        |row| row.get(0)
    ).map_err(|e| e.to_string())?;

    // Use the enhanced logging function
    logging::log_desk_switch_with_stats(&desk_name, &desk_id, conversation_count as usize, total_messages);

    Ok(())
}

/// Open external URL in the default browser
#[tauri::command]
pub async fn open_external_url(url: String, app: AppHandle) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;
    log::info!("🌐 [AUTH] Opening external URL: {}", url);

    app.opener()
        .open_url(&url, None::<&str>)
        .map_err(|e| format!("Failed to open URL: {}", e))?;

    Ok(())
}
