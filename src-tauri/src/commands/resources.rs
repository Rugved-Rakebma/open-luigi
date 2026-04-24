use crate::db::get_connection;
use rusqlite::params;
use serde::{Deserialize, Serialize};
use sha2::{Sha256, Digest};
use std::fs::File;
use std::io::Read;
use std::path::Path;
use tauri::AppHandle;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Resource {
    pub id: String,
    pub path: String,
    pub name: String,
    pub resource_type: String,
    
    // File metadata
    pub file_type: Option<String>,
    pub mime_type: Option<String>,
    pub size_bytes: Option<i64>,
    pub checksum: Option<String>,
    
    // Status tracking
    pub last_verified: Option<String>,
    pub last_accessed: Option<String>,
    pub access_count: i32,
    pub is_available: bool,
    
    // Metadata
    pub tags: Option<String>,
    pub description: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub enum ResourceFilter {
    Recent { limit: u32 },
    Popular { limit: u32 },
    Type { resource_type: String },
}

/// Generate deterministic ID from file path
fn generate_resource_id(file_path: &Path) -> String {
    // Use canonical path to handle .. and symlinks
    let canonical = file_path.canonicalize()
        .unwrap_or_else(|_| file_path.to_path_buf());
    
    let mut hasher = Sha256::new();
    hasher.update(canonical.to_string_lossy().as_bytes());
    format!("{:x}", hasher.finalize())
}

/// Calculate SHA256 checksum of file content
fn calculate_file_checksum(path: &Path) -> Result<String, std::io::Error> {
    let mut file = File::open(path)?;
    let mut buffer = Vec::new();
    file.read_to_end(&mut buffer)?;
    
    let mut hasher = Sha256::new();
    hasher.update(&buffer);
    Ok(format!("{:x}", hasher.finalize()))
}

/// Analyze file and extract metadata
fn analyze_file(path: &Path) -> Result<FileMetadata, String> {
    let metadata = std::fs::metadata(path)
        .map_err(|e| format!("Failed to read file metadata: {}", e))?;
    
    let extension = path.extension()
        .and_then(|s| s.to_str())
        .map(|s| s.to_lowercase())
        .unwrap_or_default();
    
    let (file_type, mime_type) = match extension.as_str() {
        // Images
        "png" => ("image", Some("image/png")),
        "jpg" | "jpeg" => ("image", Some("image/jpeg")),
        "gif" => ("image", Some("image/gif")),
        "webp" => ("image", Some("image/webp")),
        "svg" => ("image", Some("image/svg+xml")),
        
        // PDF - Supported by Claude Vision API
        "pdf" => ("pdf", Some("application/pdf")),
        
        // Data files  
        "csv" => ("data", Some("text/csv")),
        "tsv" => ("data", Some("text/tab-separated-values")),
        
        // Text/Code files
        "txt" | "md" | "markdown" => ("text", Some("text/plain")),
        "json" => ("data", Some("application/json")),
        "xml" => ("text", Some("application/xml")),
        "yaml" | "yml" => ("text", Some("text/yaml")),
        "toml" => ("text", Some("text/toml")),
        "rs" | "js" | "ts" | "jsx" | "tsx" | "py" | "go" | "java" | "c" | "cpp" |
        "h" | "hpp" | "cs" | "php" | "rb" | "swift" | "kt" | "scala" | "r" |
        "sql" | "sh" | "bash" | "css" | "scss" | "sass" | "less" | "html" |
        "htm" | "vue" | "svelte" => ("text", Some("text/plain")),
        
        // Binary Documents (not directly supported)
        "doc" | "docx" => ("binary", Some("application/msword")),
        "xls" | "xlsx" => ("binary", Some("application/vnd.ms-excel")),
        "ppt" | "pptx" => ("binary", Some("application/vnd.ms-powerpoint")),
        
        // Default - sample file to detect
        _ => {
            // Read first 8KB to check if text
            let mut file = std::fs::File::open(path)
                .map_err(|e| format!("Failed to open file: {}", e))?;
            let mut buffer = vec![0u8; 8192];
            let bytes_read = file.read(&mut buffer)
                .map_err(|e| format!("Failed to read file: {}", e))?;
            buffer.truncate(bytes_read);
            
            // Check if it's likely text
            let is_text = buffer.iter()
                .all(|&b| b.is_ascii() || b == b'\n' || b == b'\r' || b == b'\t');
            
            if is_text {
                ("text", None)
            } else {
                ("binary", None)
            }
        }
    };
    
    Ok(FileMetadata {
        file_type: file_type.to_string(),
        mime_type: mime_type.map(|s| s.to_string()),
        size_bytes: metadata.len() as i64,
    })
}

struct FileMetadata {
    file_type: String,
    mime_type: Option<String>,
    size_bytes: i64,
}

/// Get existing resource by ID
fn get_existing_resource(conn: &rusqlite::Connection, resource_id: &str) -> Result<Resource, rusqlite::Error> {
    conn.query_row(
        "SELECT id, path, name, resource_type, file_type, mime_type, size_bytes,
                checksum, last_verified, last_accessed, access_count, is_available,
                tags, description, created_at, updated_at
         FROM resources WHERE id = ?1",
        params![resource_id],
        |row| {
            Ok(Resource {
                id: row.get(0)?,
                path: row.get(1)?,
                name: row.get(2)?,
                resource_type: row.get(3)?,
                file_type: row.get(4)?,
                mime_type: row.get(5)?,
                size_bytes: row.get(6)?,
                checksum: row.get(7)?,
                last_verified: row.get(8)?,
                last_accessed: row.get(9)?,
                access_count: row.get(10)?,
                is_available: row.get(11)?,
                tags: row.get(12)?,
                description: row.get(13)?,
                created_at: row.get(14)?,
                updated_at: row.get(15)?,
            })
        }
    )
}

/// Add a file to the resource pool or get existing
#[tauri::command]
pub async fn add_or_get_resource(
    app: AppHandle,
    file_path: String,
) -> Result<Resource, String> {
    log::debug!("Processing resource: {}", file_path);
    
    let path = Path::new(&file_path);
    
    // Verify file exists
    if !path.exists() {
        return Err(format!("File not found: {}", file_path));
    }
    
    // Get canonical path
    let canonical_path = path.canonicalize()
        .map_err(|e| format!("Failed to resolve path: {}", e))?;
    
    let resource_id = generate_resource_id(&canonical_path);
    let conn = get_connection(&app).map_err(|e| format!("Failed to connect to database: {}", e))?;
    
    // Try to get existing resource
    if let Ok(mut resource) = get_existing_resource(&conn, &resource_id) {
        // Update access tracking
        let now = chrono::Local::now().to_rfc3339();
        conn.execute(
            "UPDATE resources 
             SET last_accessed = ?1, 
                 access_count = access_count + 1,
                 last_verified = ?2,
                 is_available = 1,
                 updated_at = ?3
             WHERE id = ?4",
            params![&now, &now, &now, &resource_id],
        ).map_err(|e| format!("Failed to update resource: {}", e))?;
        
        resource.last_accessed = Some(now.clone());
        resource.access_count += 1;
        resource.last_verified = Some(now.clone());
        resource.updated_at = now;
        
        log::debug!("Reusing existing resource: {} (accessed {} times)", 
            resource.name, resource.access_count);
        return Ok(resource);
    }
    
    // New resource - create it
    let metadata = analyze_file(&path)?;
    let checksum = calculate_file_checksum(&path).ok();
    let now = chrono::Local::now().to_rfc3339();
    
    let resource = Resource {
        id: resource_id.clone(),
        path: canonical_path.to_string_lossy().to_string(),
        name: path.file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string(),
        resource_type: "file_path".to_string(),
        file_type: Some(metadata.file_type),
        mime_type: metadata.mime_type,
        size_bytes: Some(metadata.size_bytes),
        checksum,
        last_verified: Some(now.clone()),
        last_accessed: Some(now.clone()),
        access_count: 1,
        is_available: true,
        tags: None,
        description: None,
        created_at: now.clone(),
        updated_at: now.clone(),
    };
    
    conn.execute(
        "INSERT INTO resources (
            id, path, name, resource_type, file_type, mime_type, 
            size_bytes, checksum, last_verified, last_accessed, 
            access_count, is_available, tags, description, 
            created_at, updated_at
        ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16)",
        params![
            &resource.id, &resource.path, &resource.name,
            &resource.resource_type, &resource.file_type, &resource.mime_type,
            &resource.size_bytes, &resource.checksum, &resource.last_verified,
            &resource.last_accessed, &resource.access_count, &resource.is_available,
            &resource.tags, &resource.description,
            &resource.created_at, &resource.updated_at
        ],
    ).map_err(|e| format!("Failed to insert resource: {}", e))?;

    log::debug!("New resource added: {} ({})", resource.name, resource.id);

    Ok(resource)
}

/// List all resources with optional filtering
#[tauri::command]
pub async fn list_resources(
    app: AppHandle,
    filter: Option<ResourceFilter>,
) -> Result<Vec<Resource>, String> {
    log::debug!("Listing resources with filter: {:?}", filter);
    
    let conn = get_connection(&app).map_err(|e| format!("Failed to connect to database: {}", e))?;
    
    let query = match filter {
        Some(ResourceFilter::Recent { limit }) => {
            format!(
                "SELECT id, path, name, resource_type, file_type, mime_type, size_bytes,
                        checksum, last_verified, last_accessed, access_count, is_available,
                        tags, description, created_at, updated_at
                 FROM resources 
                 WHERE is_available = 1
                 ORDER BY COALESCE(last_accessed, created_at) DESC 
                 LIMIT {}", limit
            )
        },
        Some(ResourceFilter::Popular { limit }) => {
            format!(
                "SELECT id, path, name, resource_type, file_type, mime_type, size_bytes,
                        checksum, last_verified, last_accessed, access_count, is_available,
                        tags, description, created_at, updated_at
                 FROM resources 
                 WHERE access_count > 0 AND is_available = 1
                 ORDER BY access_count DESC 
                 LIMIT {}", limit
            )
        },
        Some(ResourceFilter::Type { resource_type }) => {
            format!(
                "SELECT id, path, name, resource_type, file_type, mime_type, size_bytes,
                        checksum, last_verified, last_accessed, access_count, is_available,
                        tags, description, created_at, updated_at
                 FROM resources 
                 WHERE resource_type = '{}' AND is_available = 1
                 ORDER BY COALESCE(last_accessed, created_at) DESC", resource_type
            )
        },
        None => {
            "SELECT id, path, name, resource_type, file_type, mime_type, size_bytes,
                    checksum, last_verified, last_accessed, access_count, is_available,
                    tags, description, created_at, updated_at
             FROM resources 
             WHERE is_available = 1
             ORDER BY COALESCE(last_accessed, created_at) DESC".to_string()
        }
    };
    
    let mut stmt = conn.prepare(&query).map_err(|e| e.to_string())?;
    
    let resources = stmt.query_map([], |row| {
        Ok(Resource {
            id: row.get(0)?,
            path: row.get(1)?,
            name: row.get(2)?,
            resource_type: row.get(3)?,
            file_type: row.get(4)?,
            mime_type: row.get(5)?,
            size_bytes: row.get(6)?,
            checksum: row.get(7)?,
            last_verified: row.get(8)?,
            last_accessed: row.get(9)?,
            access_count: row.get(10)?,
            is_available: row.get(11)?,
            tags: row.get(12)?,
            description: row.get(13)?,
            created_at: row.get(14)?,
            updated_at: row.get(15)?,
        })
    }).map_err(|e| format!("Failed to process query results: {}", e))?;
    
    let result: Result<Vec<Resource>, _> = resources.collect();
    let resource_list = result.map_err(|e| e.to_string())?;
    
    log::debug!("Found {} resources", resource_list.len());
    Ok(resource_list)
}

/// Get a single resource by ID
#[tauri::command]
pub async fn get_resource(
    app: AppHandle,
    resource_id: String,
) -> Result<Resource, String> {
    log::debug!("Loading resource metadata: {}", resource_id);
    
    let conn = get_connection(&app).map_err(|e| format!("Failed to connect to database: {}", e))?;
    
    let mut resource = get_existing_resource(&conn, &resource_id)
        .map_err(|e| format!("Resource not found: {}", e))?;
    
    // Verify file still exists
    let path = Path::new(&resource.path);
    let file_exists = path.exists();
    
    if file_exists != resource.is_available {
        let now = chrono::Local::now().to_rfc3339();
        resource.is_available = file_exists;
        resource.last_verified = Some(now.clone());
        
        conn.execute(
            "UPDATE resources SET is_available = ?1, last_verified = ?2 WHERE id = ?3",
            params![file_exists, &now, &resource_id],
        ).map_err(|e| format!("Failed to update resource: {}", e))?;
    }
    
    Ok(resource)
}

/// Get all resources used in a conversation
#[tauri::command]
pub async fn get_conversation_resources(
    app: AppHandle,
    conversation_id: i64,
) -> Result<Vec<Resource>, String> {
    log::debug!("Loading resources for conversation: {}", conversation_id);
    
    let conn = get_connection(&app).map_err(|e| format!("Failed to connect to database: {}", e))?;
    
    // Get all unique resource IDs from user messages in this conversation
    let mut stmt = conn.prepare(
        "SELECT DISTINCT file_resource_ids 
         FROM chat_message_items 
         WHERE conversation_id = ?1 
         AND item_type = 'user' 
         AND file_resource_ids IS NOT NULL"
    ).map_err(|e| format!("Database query failed: {}", e))?;
    
    let resource_ids_results = stmt.query_map([conversation_id], |row| {
        row.get::<_, String>(0)
    }).map_err(|e| format!("Failed to process query results: {}", e))?;
    
    // Collect all unique resource IDs
    let mut all_resource_ids = std::collections::HashSet::new();
    for result in resource_ids_results {
        if let Ok(json_str) = result {
            if let Ok(ids) = serde_json::from_str::<Vec<String>>(&json_str) {
                for id in ids {
                    all_resource_ids.insert(id);
                }
            }
        }
    }
    
    // Load each resource
    let mut resources = Vec::new();
    for resource_id in all_resource_ids {
        if let Ok(resource) = get_existing_resource(&conn, &resource_id) {
            resources.push(resource);
        }
    }
    
    log::debug!("Loaded {} resources for conversation", resources.len());
    Ok(resources)
}

/// Remove a resource from the pool
#[tauri::command]
pub async fn remove_resource(
    app: AppHandle,
    resource_id: String,
) -> Result<(), String> {
    log::debug!("Removing resource: {}", resource_id);
    
    let conn = get_connection(&app).map_err(|e| format!("Failed to connect to database: {}", e))?;
    conn.execute(
        "DELETE FROM resources WHERE id = ?1",
        params![resource_id],
    ).map_err(|e| format!("Failed to remove resource: {}", e))?;
    
    log::debug!("Resource removed");
    Ok(())
}

/// Verify recent resources and update availability (last 7 days only)
#[tauri::command]
pub async fn verify_resources(app: AppHandle) -> Result<u32, String> {
    log::debug!("Verifying recent resources...");
    
    let conn = get_connection(&app).map_err(|e| format!("Failed to connect to database: {}", e))?;
    
    // Only verify resources accessed in the last 7 days to avoid performance issues
    let seven_days_ago = chrono::Local::now()
        .checked_sub_signed(chrono::Duration::days(7))
        .unwrap_or_else(chrono::Local::now)
        .to_rfc3339();
    
    let mut stmt = conn.prepare(
        "SELECT id, path FROM resources 
         WHERE last_accessed > ?1 OR last_accessed IS NULL
         LIMIT 100"
    ).map_err(|e| format!("Database query failed: {}", e))?;
    
    let resources = stmt.query_map([&seven_days_ago], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    }).map_err(|e| format!("Failed to process query results: {}", e))?;
    
    let mut updated_count = 0;
    let now = chrono::Local::now().to_rfc3339();
    
    for resource_result in resources {
        if let Ok((id, path)) = resource_result {
            let exists = Path::new(&path).exists();
            
            conn.execute(
                "UPDATE resources 
                 SET is_available = ?1, last_verified = ?2 
                 WHERE id = ?3",
                params![exists, &now, &id],
            ).map_err(|e| format!("Failed to update resource: {}", e))?;
            
            updated_count += 1;
        }
    }
    
    log::debug!("Verified {} recent resources", updated_count);
    Ok(updated_count)
}