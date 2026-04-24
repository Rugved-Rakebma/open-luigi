use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    pub backend_url: String,
    pub web_app_url: String,
    pub environment: String,
}

impl AppConfig {
    pub fn load() -> Self {
        // Read environment at COMPILE-TIME and bake into binary
        // This ensures the built app always points to the correct backend
        let env = option_env!("TAURI_ENV")
            .or(option_env!("NODE_ENV"))
            .unwrap_or("dev");

        let backend_url = match env {
            "production" | "prod" => "",  // No backend in open-source edition
            "staging" | "stage" => "",    // No backend in open-source edition
            _ => "",                       // No backend in open-source edition
        };

        let web_app_url = match env {
            "production" | "prod" => "",  // No backend in open-source edition
            "staging" | "stage" => "",    // No backend in open-source edition
            _ => "",                       // No backend in open-source edition
        };

        log::info!("🔧 [CONFIG] Environment: {}", env);

        Self {
            backend_url: backend_url.to_string(),
            web_app_url: web_app_url.to_string(),
            environment: env.to_string(),
        }
    }

    #[allow(dead_code)]
    pub fn is_production(&self) -> bool {
        self.environment == "production" || self.environment == "prod"
    }

    #[allow(dead_code)]
    pub fn is_development(&self) -> bool {
        self.environment == "dev" || self.environment == "development"
    }
}