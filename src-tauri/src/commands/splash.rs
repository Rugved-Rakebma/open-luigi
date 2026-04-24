use tauri::{AppHandle, Manager};

#[tauri::command]
pub async fn close_splashscreen(app: AppHandle) -> Result<(), String> {
    // Close the splash screen window if it exists
    if let Some(splashscreen) = app.get_webview_window("splashscreen") {
        splashscreen.close().map_err(|e| e.to_string())?;
    }
    
    // Show the main window
    if let Some(main_window) = app.get_webview_window("main") {
        main_window.show().map_err(|e| e.to_string())?;
        main_window.set_focus().ok();
    }
    
    Ok(())
}