# Settings Components

## Overview
Provider-specific API key configuration components supporting multi-LLM provider architecture with secure storage and validation.

## Component Architecture

### ProviderApiKeySettings (`ProviderApiKeySettings.tsx`)

**Purpose**: Unified API key configuration component supporting all LLM providers (Anthropic, Gemini, OpenAI) with provider-specific validation and secure storage.

**Architecture**:
- **Single Generic Component**: Eliminates code duplication across providers
- **Configuration-Driven**: Provider differences isolated in `PROVIDER_CONFIGS` object
- **Type-Safe Provider Selection**: Accepts 'anthropic' | 'gemini' | 'openai' as provider prop

**Provider Configurations**:
```typescript
PROVIDER_CONFIGS = {
  anthropic: { displayName: 'Anthropic Claude', keyPrefix: 'sk-ant-', ... },
  gemini: { displayName: 'Google Gemini', keyPrefix: 'AIza', ... },
  openai: { displayName: 'OpenAI', keyPrefix: 'sk-', ... }
}
```

**Key Features**:
- **Provider-Specific Validation**: Each provider has unique key prefix requirements
  - Anthropic: `sk-ant-`
  - Gemini: `AIza`
  - OpenAI: `sk-`
- **Secure Storage**: Uses Tauri secure store with vault backend
- **Masked Display**: Shows partial API key for security (e.g., sk-ant-••••••••••RVhZ)
- **Real-time Validation**: Tests API key against provider API before saving
- **Error Handling**: Clear feedback for invalid or expired keys
- **Visual Status Indicators**: Green/red dot indicators for API key configuration status
- **Dialog Integration**: Supports compact mode, onStatusChange, and onSaveComplete props for dialog-based editing
- **Provider Documentation Links**: Direct links to each provider's API key page

**Integration Points**:
- Uses `set_llm_api_key` command with provider parameter
- Retrieves status via `get_llm_api_key_status` command
- Validates with `validate_llm_api_key` command
- Consistent error handling across all providers

**Benefits**:
- Zero code duplication - one component handles all providers
- Easy to add new providers - just add configuration object
- Maintainable - UI changes affect all providers uniformly
- Type-safe - provider prop validated at compile time

### ApiKeySettings (`ApiKeySettings.tsx`)

**Purpose**: Master API key management interface with inline status display and dialog-based editing.

**Architecture**:
- Inline status rows with green/red indicators showing configuration state for all providers
- Dialog-based editing opens ProviderApiKeySettings in modal for configuration
- Automatic status synchronization after changes via callback system

**Key Features**:
- Loads all provider statuses on mount via `get_llm_api_key_status`
- Displays provider name, status indicator (green/red dot), status text, and action button
- Opens editing dialog when user clicks "Add Key" or "Change" button
- Passes onStatusChange callback to update local state immediately
- Passes onSaveComplete callback to close dialog after successful save
- Uses compact mode for ProviderApiKeySettings in dialog

**UI Pattern**: Inline action rows with dotted separators between label, status indicator, and action button

**Integration**: Used in Settings.tsx, manages state for all three providers (Anthropic, Gemini, OpenAI)

## Shared Patterns

### UI Components
- Consistent form layout with label/input/button structure
- Loading states during validation
- Success/error toast notifications
- Masked key display with reveal option
- Semantic color utilities for status indicators (text-success, text-warning, text-info, text-error)
- Simplified inline status messages without colored backgrounds
- Visual status indicators (green/red dots) for immediate configuration feedback
- Optional parent notification callbacks for status synchronization

### Security Considerations
- API keys never logged or exposed in frontend
- Validation happens in backend only
- Secure store provides OS-level encryption
- Clear separation between providers

### Error States
- Invalid key format
- API validation failure
- Network errors during validation
- Storage errors

### CredentialsVault (`CredentialsVault.tsx`)

**Purpose**: Manages secure credential storage interface with AES-256-GCM encrypted vault backend.

**Key Features**:
- **Credential Listing**: Displays all stored credentials in compact inline layout
- **Visibility Toggle**: Show/hide credential values with eye icon
- **Usage Tracking**: Shows last used time and usage count
- **Secure Retrieval**: Fetches decrypted values only when explicitly requested
- **Credential Deletion**: Remove credentials with confirmation dialog
- **Orphan Cleanup**: Maintenance operation to clean database inconsistencies
- **Expandable Details**: Inline action pattern with expandable credential information

**UI Components**:
- Compact inline layout with dotted separators
- Eye/EyeOff toggle for value visibility
- Trash icon for deletion action
- RefreshCw icon for cleanup operations

**Integration Points**:
- Uses vault commands for all operations
- Integrates with MCPServerConfigPrefilled for credential discovery
- Updates usage statistics on credential access
- Maintains security by never storing decrypted values in state

**Security Features**:
- Values only fetched when user explicitly requests
- Confirmation required for deletion operations
- No persistent storage of decrypted values
- Masked display by default

## Future Enhancements
- API key rotation reminders
- Usage statistics per provider
- Multiple API keys per provider
- Team API key sharing (enterprise)
- Credential import/export capabilities
- Biometric authentication for vault access