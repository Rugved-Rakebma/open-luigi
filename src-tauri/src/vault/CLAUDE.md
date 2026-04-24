# Vault Module

## Purpose
Provides secure credential storage using AES-256-GCM encryption with PBKDF2 key derivation, enabling safe storage of API keys and other sensitive credentials within Open Luigi.

## Architecture Overview

The vault module implements a secure credential storage system using industry-standard encryption algorithms, providing defense-in-depth security for user credentials while maintaining ease of use.

## Module Components

```
vault/
├── mod.rs              # VaultManager implementation and encryption logic
└── CLAUDE.md           # This documentation
```

## Core Components

### VaultManager (`mod.rs`)

**Purpose**: Central manager for encrypted credential storage operations.

**Key Features**:
- **AES-256-GCM Encryption**: Military-grade symmetric encryption
- **PBKDF2 Key Derivation**: 100,000 iterations with SHA-256
- **Nonce Management**: Unique nonce per encryption operation
- **Database Integration**: Metadata stored in SQLite, encrypted values in secure store

**Core Methods**:
- **new**: Creates vault manager instance with derived encryption key
- **store_value**: Encrypts and stores credential with metadata
- **get_value**: Retrieves and decrypts credential by ID
- **update_value**: Updates existing encrypted credential
- **delete_value**: Removes credential from vault and database
- **list_all**: Lists credential metadata without decrypting values
- **search_by_provider**: Finds credentials by provider name
- **cleanup_orphaned**: Removes database entries without vault data

### Encryption Architecture

**Key Derivation**:
- Master password: Machine-specific, generated from unique machine ID
- Machine ID: UUID generated on first run, stored in app data directory
- Salt: Fixed application salt for PBKDF2
- PBKDF2: 100,000 iterations for key stretching
- Output: 256-bit AES key

**Encryption Process**:
1. Generate random 96-bit nonce using OsRng
2. Encrypt plaintext with AES-256-GCM
3. Prepend nonce to ciphertext
4. Store in secure application data directory

**Decryption Process**:
1. Extract nonce from first 12 bytes
2. Decrypt remaining ciphertext with AES-256-GCM
3. Return plaintext value

### Data Types

**CredentialInfo**:
- **id**: Unique vault identifier (UUID)
- **provider**: Service provider name
- **display_name**: User-friendly credential name
- **metadata**: Optional JSON metadata
- **created_at**: Creation timestamp
- **last_used**: Last access timestamp
- **use_count**: Usage counter
- **used_in_desks**: List of desks using this credential

### Storage Strategy

**Dual Storage Model**:
- **Vault Storage**: Encrypted credential values in application data directory
- **Database Storage**: Credential metadata in credentials_vault table
- **Separation of Concerns**: Database never stores plaintext values

**File Organization**:
- Vault path: `~/Library/Application Support/Open Luigi/vault/`
- File naming: `{uuid}.enc` for encrypted credential files
- Automatic directory creation on first use

## Security Considerations

### Current Implementation
- **Machine-Specific Password**: Unique per installation, derived from machine ID
- **Fixed Salt**: Application-wide salt for PBKDF2
- **Local Storage**: Encrypted values stored in database, machine ID in app directory
- **No Key Rotation**: Single key per installation

### Security Properties
- **Installation-Unique**: Each installation has its own encryption key
- **Deterministic**: Same key derived after app reinstalls on same machine
- **No User Password**: Zero friction for users, no passwords to remember
- **Sufficient for MVP**: Protects against database leaks and shared hardcoded keys

### Future Enhancements (Post-Launch)
- OS keychain integration for enhanced security
- Key rotation and re-encryption capabilities
- Secure memory handling for sensitive data
- Optional biometric authentication
- Hardware security module integration for enterprises

## Integration Points

### Command Layer
- Vault commands in `src/commands/vault.rs`
- Full CRUD operations exposed via Tauri IPC
- Usage tracking and metadata management

### Database Schema
- `credentials_vault` table for metadata
- Foreign key relationships with desks
- Automatic orphan cleanup

### Frontend Components
- CredentialsVault component for UI
- MCPServerConfigPrefilled vault discovery
- Automatic credential suggestion

## Error Handling

### Encryption Errors
- Invalid master password
- Corrupted encrypted data
- Missing vault files
- Decryption failures

### Storage Errors
- Insufficient disk space
- Permission issues
- Database synchronization failures

## Future Enhancements

### Security Improvements
- Biometric authentication support
- Hardware token integration
- Cloud backup with additional encryption layer
- Credential sharing between team members
- Audit logging for credential access

### Functionality Extensions
- Credential expiration and rotation
- Import/export capabilities
- Credential templates
- API for third-party integrations

## Dependencies

### Core Dependencies
- **aes-gcm**: AES-256-GCM encryption implementation
- **pbkdf2**: Key derivation function
- **sha2**: SHA-256 hashing
- **base64**: Encoding for storage
- **uuid**: Unique identifier generation

### Integration Dependencies
- **rusqlite**: Database metadata storage
- **serde**: Serialization for metadata
- **anyhow**: Error handling