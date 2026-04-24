use std::fs;
use std::path::Path;
use tauri::AppHandle;

/// Read the content of a text file
#[tauri::command]
pub async fn read_file_content(file_path: String) -> Result<String, String> {
    let path = Path::new(&file_path);
    
    // Check if file exists
    if !path.exists() {
        return Err(format!("File not found: {}", file_path));
    }
    
    // Check if it's a file (not a directory)
    if !path.is_file() {
        return Err(format!("Path is not a file: {}", file_path));
    }
    
    // Read the file content
    fs::read_to_string(path)
        .map_err(|e| format!("Failed to read file: {}", e))
}

/// Open a file in the system default application
#[tauri::command]
pub async fn open_file_external(_app: AppHandle, file_path: String) -> Result<(), String> {
    let path = Path::new(&file_path);
    
    // Check if file exists
    if !path.exists() {
        return Err(format!("File not found: {}", file_path));
    }
    
    // Use Tauri's shell API to open the file
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(path)
            .spawn()
            .map_err(|e| format!("Failed to open file: {}", e))?;
    }
    
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("cmd")
            .args(&["/C", "start", "", path.to_str().unwrap()])
            .spawn()
            .map_err(|e| format!("Failed to open file: {}", e))?;
    }
    
    #[cfg(target_os = "linux")]
    {
        std::process::Command::new("xdg-open")
            .arg(path)
            .spawn()
            .map_err(|e| format!("Failed to open file: {}", e))?;
    }
    
    Ok(())
}