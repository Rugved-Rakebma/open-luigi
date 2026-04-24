use serde::Serialize;
use tauri::command;

#[derive(Serialize)]
pub struct HealthStatus {
    pub node_installed: bool,
    pub node_version: Option<String>,
}

#[command]
pub async fn check_prerequisites() -> Result<HealthStatus, String> {
    // Node.js is always available since we bundle it
    Ok(HealthStatus {
        node_installed: true,
        node_version: Some("v20.18.1 (bundled)".to_string()),
    })
}