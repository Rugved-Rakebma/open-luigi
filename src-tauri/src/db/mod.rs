mod migrations;

use rusqlite::{Connection, Result};
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

// Current schema version - increment when schema changes
const SCHEMA_VERSION: i32 = 2;

pub fn get_db_path(app: &AppHandle) -> PathBuf {
    app.path()
        .app_data_dir()
        .expect("Failed to get app data dir")
        .join("open-luigi.db")
}

fn get_schema_version(conn: &Connection) -> Result<i32> {
    // First check if app_settings table exists
    let table_exists: bool = conn
        .query_row(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='app_settings'",
            [],
            |row| row.get(0),
        )
        .map(|count: i32| count > 0)
        .unwrap_or(false);

    if !table_exists {
        return Ok(0); // New database
    }

    // Try to get version from app_settings
    conn.query_row(
        "SELECT value FROM app_settings WHERE key = 'schema_version'",
        [],
        |row| row.get::<_, String>(0),
    )
    .ok()
    .and_then(|v| v.parse::<i32>().ok())
    .map_or(Ok(0), Ok)
}

fn set_schema_version(conn: &Connection, version: i32) -> Result<()> {
    conn.execute(
        "INSERT OR REPLACE INTO app_settings (key, value) VALUES ('schema_version', ?1)",
        [version.to_string()],
    )?;
    Ok(())
}

pub fn init_db(app: &AppHandle) -> Result<Connection> {
    let db_path = get_db_path(app);

    // Ensure parent directory exists
    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent).ok();
    }

    let conn = Connection::open(db_path)?;

    // Check if schema needs initialization
    let current_version = get_schema_version(&conn).unwrap_or(0);

    if current_version < SCHEMA_VERSION {
        log::info!("📊 Initializing database schema (version {} -> {})", current_version, SCHEMA_VERSION);

        // Load and execute schema
        let schema = include_str!("schema.sql");
        conn.execute_batch(schema)?;

        // Update schema version
        set_schema_version(&conn, SCHEMA_VERSION)?;

        log::info!("✅ Database schema initialized successfully");
    } else {
        log::debug!("📊 Database schema up to date (version {})", SCHEMA_VERSION);
    }

    // Run migrations (currently empty, will be used after v1.0)
    migrations::run_migrations(&conn, app)?;

    Ok(conn)
}

pub fn get_connection(app: &AppHandle) -> Result<Connection> {
    let db_path = get_db_path(app);
    Connection::open(db_path)
}