use std::fs;
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct OutputStyle {
    pub name: String,
    pub description: String,
    pub content: String,
    pub filename: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct OutputStyleMetadata {
    pub name: String,
    pub description: String,
    pub filename: String,
}

/// Parse an output style markdown file with YAML frontmatter
fn parse_output_style_file(content: &str, filename: &str) -> Result<OutputStyle, String> {
    // Split the file content into frontmatter and body
    let parts: Vec<&str> = content.splitn(3, "---").collect();
    
    if parts.len() < 3 {
        return Err("Invalid output style file format: missing frontmatter".to_string());
    }
    
    // Parse the YAML frontmatter
    let frontmatter = parts[1].trim();
    let body = parts[2].trim();
    
    // Extract name and description from frontmatter
    let mut name = String::new();
    let mut description = String::new();
    
    for line in frontmatter.lines() {
        if let Some(value) = line.strip_prefix("name:") {
            name = value.trim().to_string();
        } else if let Some(value) = line.strip_prefix("description:") {
            description = value.trim().to_string();
        }
    }
    
    if name.is_empty() {
        return Err("Output style file missing 'name' field".to_string());
    }
    
    Ok(OutputStyle {
        name,
        description,
        content: body.to_string(),
        filename: filename.to_string(),
    })
}

/// Get the output styles directory path
fn get_output_styles_dir() -> Result<std::path::PathBuf, String> {
    // For development, use the hardcoded path to the project's output-styles directory
    // This ensures we always find the files regardless of where the app is run from
    if cfg!(debug_assertions) {
        // Development: use absolute path to project directory
        let project_dir = std::path::PathBuf::from(env!("CARGO_MANIFEST_DIR")).parent().unwrap().to_path_buf();
        Ok(project_dir.join("output-styles"))
    } else {
        // Production: would use bundled resources
        let cwd = std::env::current_dir()
            .map_err(|e| format!("Failed to get current directory: {}", e))?;
        Ok(cwd.join("output-styles"))
    }
}

#[tauri::command]
pub async fn list_output_styles() -> Result<Vec<OutputStyleMetadata>, String> {
    log::info!("📋 [OutputStyles] Listing available output styles");
    
    let output_styles_dir = get_output_styles_dir()?;
    
    log::info!("🔍 [OutputStyles] Looking for styles in: {:?}", output_styles_dir);
    
    if !output_styles_dir.exists() {
        log::warn!("⚠️ [OutputStyles] Output styles directory not found");
        return Ok(Vec::new());
    }
    
    let mut styles = Vec::new();
    
    let entries = fs::read_dir(&output_styles_dir)
        .map_err(|e| format!("Failed to read output styles directory: {}", e))?;
    
    for entry in entries {
        let entry = entry.map_err(|e| format!("Failed to read directory entry: {}", e))?;
        let path = entry.path();
        
        if path.extension().and_then(|s| s.to_str()) == Some("md") {
            let filename = path.file_name()
                .and_then(|s| s.to_str())
                .unwrap_or("unknown.md")
                .to_string();
                
            let content = fs::read_to_string(&path)
                .map_err(|e| format!("Failed to read file {:?}: {}", path, e))?;
            
            match parse_output_style_file(&content, &filename) {
                Ok(style) => {
                    let style_name = style.name.clone();
                    styles.push(OutputStyleMetadata {
                        name: style.name,
                        description: style.description,
                        filename: style.filename,
                    });
                    
                    log::info!("✅ [OutputStyles] Found style: {}", style_name);
                }
                Err(e) => {
                    log::warn!("⚠️ [OutputStyles] Failed to parse {:?}: {}", path, e);
                }
            }
        }
    }
    
    log::info!("✅ [OutputStyles] Found {} output styles", styles.len());
    Ok(styles)
}

#[tauri::command]
pub async fn get_output_style(filename: String) -> Result<OutputStyle, String> {
    log::info!("📖 [OutputStyles] Loading output style: {}", filename);
    
    // Validate filename to prevent path traversal
    if filename.contains("..") || filename.contains("/") || filename.contains("\\") {
        return Err("Invalid filename".to_string());
    }
    
    let output_styles_dir = get_output_styles_dir()?;
    let file_path = output_styles_dir.join(&filename);
    
    if !file_path.exists() {
        return Err(format!("Output style file not found: {}", filename));
    }
    
    let content = fs::read_to_string(&file_path)
        .map_err(|e| format!("Failed to read output style file: {}", e))?;
    
    let style = parse_output_style_file(&content, &filename)?;
    
    log::info!("✅ [OutputStyles] Loaded output style: {}", style.name);
    Ok(style)
}

/// Helper function to append output style instructions to a system prompt
#[allow(dead_code)]
pub fn append_output_style_to_prompt(base_prompt: &str, output_style: &OutputStyle) -> String {
    format!(
        "{}\n\n## Output Style Instructions\n\n{}",
        base_prompt,
        output_style.content
    )
}

