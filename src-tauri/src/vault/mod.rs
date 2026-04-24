use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use tauri::{AppHandle, Manager};
use uuid::Uuid;
use aes_gcm::{
    aead::{Aead, AeadCore, KeyInit, OsRng},
    Aes256Gcm, Nonce, Key
};
use pbkdf2::pbkdf2_hmac;
use sha2::{Sha256, Digest};
use base64::{Engine as _, engine::general_purpose};

/// Credential info for UI display
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CredentialInfo {
    pub id: String,
    pub provider: String,
    pub display_name: String,
    pub metadata: Option<serde_json::Value>,
    pub created_at: String,
    pub last_used: Option<String>,
    pub use_count: u32,
    #[serde(default)]
    pub used_in_desks: Vec<String>,
}

/// Vault manager for secure credential storage using AES-256-GCM
pub struct VaultManager {
    cipher: Aes256Gcm,
}

impl VaultManager {
    /// Create a new vault manager with encryption key derived from master password
    pub fn new(app_handle: &AppHandle) -> Result<Self> {
        // Derive encryption key from master password
        let key = Self::derive_key(app_handle)?;
        let cipher = Aes256Gcm::new(&key);

        Ok(Self { cipher })
    }

    /// Get or create a machine-specific master password
    fn get_master_password(app_handle: &AppHandle) -> Result<String> {
        // Get app data directory
        let app_dir = app_handle
            .path()
            .app_data_dir()
            .map_err(|e| anyhow::anyhow!("Failed to get app data dir: {}", e))?;
        let machine_id_file = app_dir.join("machine.id");

        // Check if we have a stored machine ID
        if machine_id_file.exists() {
            // Read existing machine ID
            let machine_id = fs::read_to_string(&machine_id_file)?;
            Ok(Self::derive_password_from_machine_id(&machine_id))
        } else {
            // Generate a new machine ID on first run
            let machine_id = Uuid::new_v4().to_string();

            // Ensure directory exists
            if let Some(parent) = machine_id_file.parent() {
                fs::create_dir_all(parent)?;
            }

            // Store for future use
            fs::write(&machine_id_file, &machine_id)?;
            Ok(Self::derive_password_from_machine_id(&machine_id))
        }
    }

    /// Derive a stable password from machine ID
    fn derive_password_from_machine_id(machine_id: &str) -> String {
        let mut hasher = Sha256::new();
        hasher.update(machine_id.as_bytes());
        hasher.update(b"open_luigi_vault_v1");
        format!("{:x}", hasher.finalize())
    }

    /// Derive a 256-bit key from the master password using PBKDF2
    fn derive_key(app_handle: &AppHandle) -> Result<Key<Aes256Gcm>> {
        let password = Self::get_master_password(app_handle)?;
        // Use app-specific salt
        let salt = b"open_luigi_vault_salt_v1";

        let mut key_bytes = [0u8; 32];
        pbkdf2_hmac::<Sha256>(password.as_bytes(), salt, 100_000, &mut key_bytes);

        Ok(*Key::<Aes256Gcm>::from_slice(&key_bytes))
    }

    /// Encrypt a value and return the encrypted bytes with nonce prepended
    fn encrypt(&self, plaintext: &[u8]) -> Result<Vec<u8>> {
        let nonce = Aes256Gcm::generate_nonce(&mut OsRng);
        let ciphertext = self.cipher
            .encrypt(&nonce, plaintext)
            .map_err(|e| anyhow::anyhow!("Encryption failed: {}", e))?;

        // Prepend nonce to ciphertext for storage
        let mut result = nonce.to_vec();
        result.extend_from_slice(&ciphertext);

        Ok(result)
    }

    /// Decrypt a value (nonce is prepended to the ciphertext)
    fn decrypt(&self, data: &[u8]) -> Result<Vec<u8>> {
        if data.len() < 12 {
            return Err(anyhow::anyhow!("Invalid encrypted data: too short"));
        }

        let (nonce_bytes, ciphertext) = data.split_at(12);
        let nonce = Nonce::from_slice(nonce_bytes);

        let plaintext = self.cipher
            .decrypt(nonce, ciphertext)
            .map_err(|e| anyhow::anyhow!("Decryption failed: {}", e))?;

        Ok(plaintext)
    }

    /// Store a value in the vault and return its ID
    pub fn store_value(
        &self,
        app_handle: &AppHandle,
        value: &str,
        provider: &str,
        display_name: &str,
        _metadata: Option<serde_json::Value>,
    ) -> Result<String> {
        let id = Uuid::new_v4().to_string();

        // Encrypt the value
        let encrypted = self.encrypt(value.as_bytes())?;
        let encoded = general_purpose::STANDARD.encode(&encrypted);

        // Store encrypted value in database
        let conn = crate::db::get_connection(app_handle)?;
        conn.execute(
            "INSERT OR REPLACE INTO credentials_vault (id, provider, display_name, metadata, encrypted_value)
             VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![
                &id,
                provider,
                display_name,
                _metadata.as_ref().map(|m| m.to_string()),
                &encoded
            ],
        )?;

        // Log for debugging (not the actual value!)
        log::info!("🔐 [Vault] Stored credential: {} ({})", display_name, id);

        Ok(id)
    }

    /// Retrieve a value from the vault
    pub fn get_value(&self, app_handle: &AppHandle, id: &str) -> Result<String> {
        // Get encrypted value from database
        let conn = crate::db::get_connection(app_handle)?;
        let encoded: String = conn.query_row(
            "SELECT encrypted_value FROM credentials_vault WHERE id = ?1",
            rusqlite::params![id],
            |row| row.get(0),
        ).map_err(|_| anyhow::anyhow!("Credential not found: {}", id))?;

        // Decrypt the value
        let encrypted = general_purpose::STANDARD.decode(&encoded)?;
        let decrypted = self.decrypt(&encrypted)?;
        let value = String::from_utf8(decrypted)?;

        log::debug!("🔓 [Vault] Retrieved credential: {}", id);
        Ok(value)
    }

    /// Update a value in the vault
    pub fn update_value(&self, app_handle: &AppHandle, id: &str, value: &str) -> Result<()> {
        // Encrypt the new value
        let encrypted = self.encrypt(value.as_bytes())?;
        let encoded = general_purpose::STANDARD.encode(&encrypted);

        // Update in database
        let conn = crate::db::get_connection(app_handle)?;
        let rows = conn.execute(
            "UPDATE credentials_vault SET encrypted_value = ?1, updated_at = CURRENT_TIMESTAMP
             WHERE id = ?2",
            rusqlite::params![&encoded, id],
        )?;

        if rows == 0 {
            return Err(anyhow::anyhow!("Credential not found: {}", id));
        }

        log::info!("🔄 [Vault] Updated credential: {}", id);
        Ok(())
    }

    /// Delete a value from the vault
    pub fn delete_value(&self, app_handle: &AppHandle, id: &str) -> Result<()> {
        // Delete from database
        let conn = crate::db::get_connection(app_handle)?;
        let rows = conn.execute(
            "DELETE FROM credentials_vault WHERE id = ?1",
            rusqlite::params![id],
        )?;

        if rows == 0 {
            return Err(anyhow::anyhow!("Credential not found: {}", id));
        }

        log::info!("🗑️ [Vault] Deleted credential: {}", id);
        Ok(())
    }

    /// Check if a value exists
    #[allow(dead_code)]
    pub fn has_value(&self, app_handle: &AppHandle, id: &str) -> bool {
        self.get_value(app_handle, id).is_ok()
    }

    /// Store multiple env vars and return mapping of names to IDs
    pub fn store_env_vars(
        &self,
        app_handle: &AppHandle,
        env_vars: HashMap<String, String>,
        desk_id: &str,
        server_name: &str,
    ) -> Result<HashMap<String, String>> {
        let mut vault_ids = HashMap::new();

        for (key, value) in env_vars {
            let display_name = format!("{} - {} ({})", server_name, key, desk_id);
            let metadata = serde_json::json!({
                "env_var_name": key,
                "desk_id": desk_id,
                "server_name": server_name,
            });

            let id = self.store_value(
                app_handle,
                &value,
                server_name,  // Use server name as provider instead of generic "mcp_server"
                &display_name,
                Some(metadata),
            )?;

            vault_ids.insert(key, id);
        }

        Ok(vault_ids)
    }

    /// Resolve vault IDs to actual values
    pub fn resolve_vault_ids(
        &self,
        app_handle: &AppHandle,
        vault_ids: &HashMap<String, String>,
    ) -> Result<HashMap<String, String>> {
        let mut resolved = HashMap::new();

        for (key, vault_id) in vault_ids {
            let value = self.get_value(app_handle, vault_id)?;
            resolved.insert(key.clone(), value);
        }

        Ok(resolved)
    }

    /// Clean up orphaned vault entries (not referenced in database)
    pub fn cleanup_orphaned_entries(
        &self,
        app_handle: &AppHandle,
        active_ids: &[String],
    ) -> Result<u32> {
        let conn = crate::db::get_connection(app_handle)?;

        // Get all vault IDs from database
        let mut stmt = conn.prepare("SELECT id FROM credentials_vault")?;
        let all_ids: Vec<String> = stmt
            .query_map([], |row| row.get(0))?
            .collect::<Result<Vec<_>, _>>()?;

        let mut deleted_count = 0;
        for id in all_ids {
            if !active_ids.contains(&id) {
                if let Ok(_) = self.delete_value(app_handle, &id) {
                    deleted_count += 1;
                    log::info!("🧹 [Vault] Cleaned up orphaned entry: {}", id);
                }
            }
        }

        Ok(deleted_count)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_vault_operations() {
        // Test would require mock AppHandle
        // Implement integration tests in commands module
    }
}