use crate::mcp::types::{MCPServerConfig, TransportType};
use crate::mcp::security;
use crate::vault::VaultManager;
use anyhow::Result;
use std::process::Command;
use std::path::PathBuf;
use std::fs;
use std::collections::HashMap;
use tauri::AppHandle;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

/// Initialize npm directories for bundled Node.js
/// This ensures all required directories exist before npm tries to use them
pub fn initialize_npm_directories() -> Result<()> {
    #[cfg(target_os = "macos")]
    {
        if let Ok(home) = std::env::var("HOME") {
            let app_data = format!("{}/Library/Application Support/Open Luigi", home);
            let dirs = vec![
                format!("{}/npm-cache", app_data),
                format!("{}/npm-global", app_data),
                format!("{}/npm-global/lib", app_data), // npm requires this to exist
            ];

            for dir in dirs {
                if let Err(e) = fs::create_dir_all(&dir) {
                    log::error!("Failed to create npm directory {}: {}", dir, e);
                    return Err(anyhow::anyhow!("Failed to initialize npm directories: {}", e));
                }
            }
            log::info!("✅ NPM directories initialized successfully");
        }
    }

    #[cfg(target_os = "windows")]
    {
        if let Ok(appdata) = std::env::var("APPDATA") {
            let app_data = format!("{}\\Open Luigi", appdata);
            let dirs = vec![
                format!("{}\\npm-cache", app_data),
                format!("{}\\npm-global", app_data),
                format!("{}\\npm-global\\lib", app_data), // npm requires this to exist
            ];

            for dir in dirs {
                if let Err(e) = fs::create_dir_all(&dir) {
                    log::error!("Failed to create npm directory {}: {}", dir, e);
                    return Err(anyhow::anyhow!("Failed to initialize npm directories: {}", e));
                }
            }
            log::info!("✅ NPM directories initialized successfully");
        }
    }

    // Linux support
    #[cfg(all(not(target_os = "macos"), not(target_os = "windows")))]
    {
        log::warn!("NPM directory initialization not implemented for this platform");
    }

    Ok(())
}

/// Check if bundled Node.js exists
fn get_bundled_node_path(binary: &str) -> Option<PathBuf> {
    if let Ok(exe_path) = std::env::current_exe() {
        // macOS app bundle structure
        #[cfg(target_os = "macos")]
        {
            let mut resource_path = exe_path.clone();
            resource_path.pop(); // Remove executable name

            // Check if we're in an app bundle
            if resource_path.ends_with("MacOS") {
                resource_path.pop(); // Remove MacOS
                resource_path.push("Resources");
                resource_path.push("resources");
                resource_path.push("nodejs");
                resource_path.push("bin");
                resource_path.push(binary);

                if resource_path.exists() {
                    return Some(resource_path);
                }
            }

            // Dev build fallback - check relative to target
            resource_path = exe_path.clone();
            resource_path.pop(); // Remove executable

            let is_debug_or_release = resource_path.to_str()
                .map(|s| s.ends_with("/debug") || s.ends_with("/release") || s.ends_with("\\debug") || s.ends_with("\\release"))
                .unwrap_or(false);

            if is_debug_or_release {
                resource_path.pop(); // Remove debug/release
                resource_path.pop(); // Remove target
                resource_path.push("resources");
                resource_path.push("nodejs");
                resource_path.push("bin");
                resource_path.push(binary);

                if resource_path.exists() {
                    return Some(resource_path);
                }
            }
        }

        // Windows bundle structure
        #[cfg(target_os = "windows")]
        {
            // Windows binaries need .exe or .cmd extensions
            let binary_with_ext = match binary {
                "node" => "node.exe",
                "npm" => "npm.cmd",
                "npx" => "npx.cmd",
                _ => binary,
            };

            let mut resource_path = exe_path.clone();
            resource_path.pop(); // Remove executable name

            // Production build - check in installed location
            // Windows installer puts resources in: <install_dir>/resources/
            resource_path.push("resources");
            resource_path.push("nodejs-windows");
            resource_path.push(binary_with_ext);

            if resource_path.exists() {
                return Some(resource_path);
            }

            // Dev build fallback - check relative to target
            resource_path = exe_path.clone();
            resource_path.pop(); // Remove executable

            let is_debug_or_release = resource_path.to_str()
                .map(|s| s.ends_with("\\debug") || s.ends_with("\\release"))
                .unwrap_or(false);

            if is_debug_or_release {
                resource_path.pop(); // Remove debug/release
                resource_path.pop(); // Remove target
                resource_path.push("resources");
                resource_path.push("nodejs-windows");
                resource_path.push(binary_with_ext);

                if resource_path.exists() {
                    return Some(resource_path);
                }
            }
        }

        // Linux paths would go here
        #[cfg(all(not(target_os = "macos"), not(target_os = "windows")))]
        {
            log::warn!("Bundled Node.js not implemented for this platform");
        }
    }

    None
}

pub fn create_transport_command(config: &MCPServerConfig) -> Result<Command> {
    // Ensure .mcp directory exists for OAuth token storage
    // Many MCP servers (like Google Drive) fail to create parent directories when saving tokens
    // Using create_dir_all is idempotent - safe to call even if directory exists
    if let Some(home_dir) = dirs::home_dir() {
        let mcp_dir = home_dir.join(".mcp");
        if let Err(e) = fs::create_dir_all(&mcp_dir) {
            log::warn!("⚠️ Failed to ensure .mcp directory exists: {}", e);
        } else {
            log::info!("✅ .mcp directory ensured at {}", mcp_dir.display());
        }
    }

    match config.transport_type {
        TransportType::Stdio => {
            let command_str = config.command.as_ref()
                .ok_or_else(|| anyhow::anyhow!("Stdio transport requires command"))?;
            
            match command_str.as_str() {
                "npx" | "npm" | "node" => {
                    // Security validation for NPM packages
                    // Since the UI only allows npx commands with package names, we validate those
                    if command_str == "npx" && !config.args.is_empty() {
                        // Skip the -y flag if present to get the actual package name
                        let package_idx = if config.args.get(0).map_or(false, |a| a == "-y") { 1 } else { 0 };

                        if let Some(package_name) = config.args.get(package_idx) {
                            // Validate the package name for security issues
                            security::validate_npm_package(package_name)
                                .map_err(|e| anyhow::anyhow!("Security validation failed: {}", e))?;

                            log::info!("✅ Package '{}' passed security validation", package_name);
                        }
                    }

                    // Validate environment variables for security issues
                    // This applies to all Node.js-based commands
                    security::validate_env_vars(&config.env)
                        .map_err(|e| anyhow::anyhow!("Environment validation failed: {}", e))?;

                    // Require bundled Node.js for these commands
                    let bundled_path = get_bundled_node_path(command_str)
                        .ok_or_else(|| anyhow::anyhow!(
                            "Bundled Node.js not found. This application requires bundled Node.js to run MCP servers."
                        ))?;

                    log::info!("🚀 Using bundled Node.js for {}", command_str);
                    
                    // For npm/npx, we need to run node with the CLI script
                    let mut cmd = if command_str == "npx" || command_str == "npm" {
                        // Platform-specific paths for node executable and CLI script
                        #[cfg(target_os = "windows")]
                        let node_path = bundled_path.parent().unwrap().join("node.exe");

                        #[cfg(target_os = "macos")]
                        let node_path = bundled_path.parent().unwrap().join("node");

                        // Platform-specific CLI script paths
                        // Windows: bundled_path is nodejs-windows/npx.cmd -> ../node_modules/npm/bin/npx-cli.js
                        // macOS: bundled_path is nodejs/bin/npx -> ../../lib/node_modules/npm/bin/npx-cli.js
                        #[cfg(target_os = "windows")]
                        let cli_script = bundled_path
                            .parent().unwrap()  // nodejs-windows/
                            .join("node_modules")
                            .join("npm")
                            .join("bin")
                            .join(format!("{}-cli.js", command_str));

                        #[cfg(target_os = "macos")]
                        let cli_script = bundled_path
                            .parent().unwrap()  // bin/
                            .parent().unwrap()  // nodejs/
                            .join("lib")
                            .join("node_modules")
                            .join("npm")
                            .join("bin")
                            .join(format!("{}-cli.js", command_str));

                        let mut cmd = Command::new(node_path);
                        cmd.arg(cli_script);
                        cmd
                    } else {
                        Command::new(&bundled_path)
                    };
                    
                    // Add arguments
                    for arg in &config.args {
                        cmd.arg(arg);
                    }
                    
                    // Set up isolated npm environment
                    #[cfg(target_os = "macos")]
                    {
                        if let Ok(home) = std::env::var("HOME") {
                            let app_data = format!("{}/Library/Application Support/Open Luigi", home);

                            // These directories should already exist from initialize_npm_directories()
                            let npm_cache = format!("{}/npm-cache", app_data);
                            let npm_global = format!("{}/npm-global", app_data);


                            cmd.env("npm_config_cache", npm_cache);
                            cmd.env("npm_config_prefix", npm_global);
                            cmd.env("npm_config_userconfig", format!("{}/npmrc", app_data));
                            cmd.env("npm_config_globalconfig", "/dev/null");
                            cmd.env("npm_config_yes", "true");
                            cmd.env("npm_config_update_notifier", "false");
                            cmd.env("npm_config_progress", "false");
                            cmd.env("npm_config_loglevel", "warn");
                            cmd.env("NODE_ENV", "production");
                        }
                    }

                    #[cfg(target_os = "windows")]
                    {
                        if let Ok(appdata) = std::env::var("APPDATA") {
                            let app_data = format!("{}\\Open Luigi", appdata);

                            // These directories should already exist from initialize_npm_directories()
                            let npm_cache = format!("{}\\npm-cache", app_data);
                            let npm_global = format!("{}\\npm-global", app_data);


                            cmd.env("npm_config_cache", npm_cache);
                            cmd.env("npm_config_prefix", npm_global);
                            cmd.env("npm_config_userconfig", format!("{}\\npmrc", app_data));
                            cmd.env("npm_config_globalconfig", "nul");
                            cmd.env("npm_config_yes", "true");
                            cmd.env("npm_config_update_notifier", "false");
                            cmd.env("npm_config_progress", "false");
                            cmd.env("npm_config_loglevel", "warn");
                            cmd.env("NODE_ENV", "production");
                        }
                    }

                    // Add PATH and other essential env vars
                    #[cfg(target_os = "windows")]
                    let path_separator = ";";
                    #[cfg(not(target_os = "windows"))]
                    let path_separator = ":";

                    #[cfg(target_os = "windows")]
                    let default_path = "C:\\Windows\\System32;C:\\Windows";
                    #[cfg(not(target_os = "windows"))]
                    let default_path = "/usr/bin:/bin:/usr/sbin:/sbin";

                    let mut path_var = std::env::var("PATH").unwrap_or_else(|_| {
                        default_path.to_string()
                    });

                    // Add bundled node bin directory to PATH so child processes can find node
                    if let Some(node_bin_dir) = bundled_path.parent() {
                        path_var = format!("{}{}{}", node_bin_dir.display(), path_separator, path_var);
                    }
                    cmd.env("PATH", path_var);

                    // Set HOME/USERPROFILE and USER/USERNAME
                    #[cfg(target_os = "windows")]
                    {
                        let home_var = std::env::var("USERPROFILE").unwrap_or_else(|_| {
                            "C:\\Users\\Default".to_string()
                        });
                        cmd.env("USERPROFILE", &home_var);
                        cmd.env("HOME", home_var); // Some npm packages expect HOME
                        cmd.env("USERNAME", std::env::var("USERNAME").unwrap_or_else(|_| "user".to_string()));
                    }

                    #[cfg(not(target_os = "windows"))]
                    {
                        let home_var = std::env::var("HOME").unwrap_or_else(|_| {
                            "/tmp".to_string()
                        });
                        cmd.env("HOME", home_var);
                        cmd.env("USER", std::env::var("USER").unwrap_or_else(|_| "user".to_string()));
                    }
                    
                    // Add config environment variables
                    for (key, value) in &config.env {
                        cmd.env(key, value);
                    }
                    
                    // Set working directory if specified and not empty
                    if let Some(working_dir) = &config.working_dir {
                        if !working_dir.is_empty() {
                            cmd.current_dir(working_dir);
                        }
                    } else {
                        // Default to HOME/USERPROFILE directory if no working dir specified
                        #[cfg(target_os = "windows")]
                        let home_env = "USERPROFILE";
                        #[cfg(not(target_os = "windows"))]
                        let home_env = "HOME";

                        if let Ok(home) = std::env::var(home_env) {
                            cmd.current_dir(&home);
                        }
                    }

                    // Hide console window on Windows
                    #[cfg(target_os = "windows")]
                    {
                        const CREATE_NO_WINDOW: u32 = 0x08000000;
                        cmd.creation_flags(CREATE_NO_WINDOW);
                    }

                    // Configure for stdio communication
                    cmd.stdin(std::process::Stdio::piped());
                    cmd.stdout(std::process::Stdio::piped());
                    cmd.stderr(std::process::Stdio::piped());

                    Ok(cmd)
                }
                _ => {
                    // Block non-Node.js commands for security
                    // The UI only supports NPM packages through npx, so anything else is unexpected
                    return Err(anyhow::anyhow!(
                        "Command '{}' is not supported. Only NPM packages can be used as MCP servers. \
                        Please use 'npx' to run NPM-based MCP servers.",
                        command_str
                    ));
                }
            }
        }
        TransportType::HttpStreamable => {
            // For HTTP-Streamable, we just need to validate the URL exists
            // No Command creation is needed as HTTP connections don't spawn processes
            config.url.as_ref()
                .ok_or_else(|| anyhow::anyhow!("HTTP-Streamable transport requires a URL"))?;

            // Return a dummy command since the function signature requires it
            // This won't be used for HTTP connections
            let mut cmd = Command::new("echo");
            cmd.arg("HTTP-Streamable transport does not use Command");
            Ok(cmd)
        }
    }
}

/// Create transport command with vault resolution for env vars and headers
pub fn create_transport_command_with_vault(
    app_handle: &AppHandle,
    config: &MCPServerConfig,
    credential_vault_ids: Option<HashMap<String, String>>,
    headers_vault_ids: Option<HashMap<String, String>>,
) -> Result<Command> {
    // Resolve vault IDs to actual values if present
    let mut resolved_config = config.clone();

    // Resolve environment variables from vault
    if let Some(vault_ids) = credential_vault_ids {
        if !vault_ids.is_empty() {
            let vault = VaultManager::new(app_handle)?;
            let resolved_env = vault.resolve_vault_ids(app_handle, &vault_ids)?;
            resolved_config.env = resolved_env;
        }
    }

    // Resolve headers from vault
    if let Some(vault_ids) = headers_vault_ids {
        if !vault_ids.is_empty() {
            let vault = VaultManager::new(app_handle)?;
            let resolved_headers = vault.resolve_vault_ids(app_handle, &vault_ids)?;
            resolved_config.headers = resolved_headers;
        }
    }

    // Create the command with resolved values
    create_transport_command(&resolved_config)
}

