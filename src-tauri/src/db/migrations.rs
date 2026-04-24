use rusqlite::Connection;
use tauri::AppHandle;
use crate::commands::chat;

/// Database migrations will be implemented when we release v1.0
///
/// For now, during development:
/// - Modify schema.sql directly
/// - Delete your local database to get fresh schema
///
/// After v1.0 release:
/// - Keep schema.sql as the "ideal" schema for new installs
/// - Add migrations here to upgrade existing user databases
pub fn run_migrations(conn: &Connection, app: &AppHandle) -> Result<(), rusqlite::Error> {
    // Migration v1 → v2: Seed Help Desk for users with empty workspaces (0.7.0 → 0.7.1)
    migrate_empty_help_desks(conn, app)?;

    Ok(())
}

/// Migrates Help Desks that were created in 0.7.0 without seed conversations
fn migrate_empty_help_desks(conn: &Connection, app: &AppHandle) -> Result<(), rusqlite::Error> {
    // Find all Help Desks (desks don't have user_id, they're shared)
    let mut desk_stmt = conn.prepare(
        "SELECT id FROM desks WHERE name = 'Help Desk'"
    )?;

    let help_desk_ids: Vec<String> = desk_stmt
        .query_map([], |row| row.get(0))?
        .collect::<Result<Vec<_>, _>>()?;

    if help_desk_ids.is_empty() {
        log::debug!("📊 No Help Desk found - migration not needed");
        return Ok(());
    }

    // Seed conversation titles we're looking for
    let seed_titles = vec![
        "What are workspaces?",
        "What are MCP servers?",
        "What are prompts?",
        "What are resources?",
        "Getting started guide"
    ];

    // Find all users who don't have the seed conversations
    // Check if ANY of the seed conversation titles exist for each user
    let mut user_stmt = conn.prepare(
        "SELECT DISTINCT id FROM users
         WHERE NOT EXISTS (
             SELECT 1 FROM conversations
             WHERE user_id = users.id
             AND desk_id IN (SELECT id FROM desks WHERE name = 'Help Desk')
             AND title IN ('What are workspaces?', 'What are MCP servers?', 'What are prompts?', 'What are resources?', 'Getting started guide')
         )"
    )?;

    let users_to_migrate: Vec<i64> = user_stmt
        .query_map([], |row| row.get(0))?
        .collect::<Result<Vec<_>, _>>()?;

    if users_to_migrate.is_empty() {
        log::debug!("📊 All users already have seed conversations - migration not needed");
        return Ok(());
    }

    log::info!("🔄 Migrating {} user(s) - adding seed conversations to Help Desk", users_to_migrate.len());

    for user_id in users_to_migrate {
        // Use the first Help Desk (should only be one per installation)
        let desk_id = &help_desk_ids[0];

        // Seed conversations
        if let Err(e) = chat::seed_help_desk_conversations(conn, desk_id, user_id) {
            log::warn!("⚠️ Failed to seed conversations for user {}: {}", user_id, e);
            continue;
        }

        // Register documentation (only needs to happen once, not per user)
        if let Err(e) = chat::register_help_desk_docs_as_resources(conn, app) {
            log::warn!("⚠️ Failed to register docs: {}", e);
        }

        log::info!("  ✅ Migrated Help Desk for user {}", user_id);
    }

    Ok(())
}
