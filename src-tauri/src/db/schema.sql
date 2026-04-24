-- Users table (dummy data)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  display_name TEXT,  -- User's preferred display name from onboarding
  avatar_url TEXT,
  onboarding_completed BOOLEAN DEFAULT 0,  -- Track if onboarding is complete
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login DATETIME
);

-- Desks table (workstations backed by MCP servers)
CREATE TABLE IF NOT EXISTS desks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT, -- Optional desk description
  category TEXT NOT NULL,
  integrations TEXT NOT NULL, -- JSON array of integration names
  theme TEXT,
  enriched_data TEXT, -- JSON field for workspace-specific enrichment data (workflow starters, etc.)
  system_prompt TEXT, -- Optional AI system prompt
  position INTEGER DEFAULT 0, -- Position for ordering desks
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create conversations table with desk_id column
CREATE TABLE IF NOT EXISTS conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  desk_id TEXT NOT NULL,
  title TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  message_count INTEGER DEFAULT 0,
  FOREIGN KEY (desk_id) REFERENCES desks(id) ON DELETE CASCADE
);

-- Note: The old messages table is deprecated and replaced by chat_message_items

-- Create new chat_message_items table
CREATE TABLE IF NOT EXISTS chat_message_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id TEXT NOT NULL UNIQUE,           -- Frontend ID (e.g., "user_123", "assistant_456", "tool_exec_789")
  conversation_id INTEGER NOT NULL,
  item_type TEXT CHECK (item_type IN ('user', 'assistant', 'tool_execution', 'system')) NOT NULL,
  sequence INTEGER NOT NULL,               -- Order within conversation
  round_number INTEGER,                    -- Optional round for multi-step flows
  
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  -- User/Assistant content
  content TEXT,                            -- For user/assistant/system messages
  thoughts TEXT,                           -- For assistant thoughts (separate from content)
  
  -- Tool execution specific fields
  tool_name TEXT,
  tool_use_id TEXT,                        -- Claude's tool_use_id
  execution_id TEXT,                       -- Frontend-friendly ID
  parameters TEXT,                         -- JSON string
  result TEXT,                             -- JSON string (null if error)
  error TEXT,                              -- Error message if failed
  execution_time_ms INTEGER,
  
  -- System message specific
  level TEXT,                              -- 'info', 'warning', or 'error'

  -- File resources
  file_resource_ids TEXT,                  -- JSON array of resource IDs

  -- Extensibility
  metadata TEXT,                           -- JSON for future fields
  
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- User sessions for persistent authentication
CREATE TABLE IF NOT EXISTS user_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  session_token TEXT UNIQUE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_accessed DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- App settings
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Insert default settings (with vault ID fields for API keys)
INSERT OR IGNORE INTO app_settings (key, value) VALUES ('anthropic_api_key', '');  -- Legacy
INSERT OR IGNORE INTO app_settings (key, value) VALUES ('anthropic_api_key_vault_id', '');
INSERT OR IGNORE INTO app_settings (key, value) VALUES ('gemini_api_key', '');  -- Legacy
INSERT OR IGNORE INTO app_settings (key, value) VALUES ('gemini_api_key_vault_id', '');
INSERT OR IGNORE INTO app_settings (key, value) VALUES ('llm_provider', 'anthropic');

-- MCP Servers table
CREATE TABLE IF NOT EXISTS mcp_servers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  desk_id TEXT NOT NULL,
  name TEXT NOT NULL,
  transport_type TEXT CHECK (transport_type IN ('stdio', 'http-streamable')) NOT NULL,
  
  -- stdio-specific fields
  command TEXT,
  args TEXT,          -- JSON array
  env TEXT,           -- JSON object (legacy - to be migrated)
  credential_vault_ids TEXT,  -- JSON object mapping env var names to vault IDs
  working_dir TEXT,

  -- HTTP-Streamable specific fields
  url TEXT,
  headers TEXT,       -- JSON object (legacy - to be migrated)
  headers_vault_ids TEXT,  -- JSON object mapping header names to vault IDs
  
  -- Common fields
  is_active BOOLEAN DEFAULT true,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (desk_id) REFERENCES desks(id) ON DELETE CASCADE
);

-- MCP Capabilities table (cache discovered capabilities)
CREATE TABLE IF NOT EXISTS mcp_server_capabilities (
  server_id INTEGER NOT NULL,
  capability_type TEXT CHECK(capability_type IN ('tool', 'resource', 'prompt')),
  name TEXT NOT NULL,
  namespaced_name TEXT NOT NULL, -- e.g., "filesystem.read_file"
  description TEXT,
  metadata TEXT, -- JSON for additional info
  discovered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (server_id, capability_type, name),
  FOREIGN KEY (server_id) REFERENCES mcp_servers(id) ON DELETE CASCADE
);

-- MCP Errors table for error history
CREATE TABLE IF NOT EXISTS mcp_errors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  desk_id TEXT NOT NULL,
  server_id INTEGER,
  error_type TEXT,
  error_message TEXT,
  stack_trace TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (desk_id) REFERENCES desks(id) ON DELETE CASCADE,
  FOREIGN KEY (server_id) REFERENCES mcp_servers(id) ON DELETE CASCADE
);

-- Prompts table for prompt library
CREATE TABLE IF NOT EXISTS prompts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  desk_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  variables TEXT,  -- JSON array of variable definitions
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  
  FOREIGN KEY (desk_id) REFERENCES desks(id) ON DELETE CASCADE
);

-- Credentials vault table - Secure credential storage with AES-256-GCM encryption
CREATE TABLE IF NOT EXISTS credentials_vault (
  id TEXT PRIMARY KEY,              -- UUID
  provider TEXT NOT NULL,           -- 'anthropic', 'notion', 'mcp_server', etc.
  display_name TEXT NOT NULL,       -- Human-readable name for UI
  encrypted_value TEXT NOT NULL,    -- Base64-encoded AES-256-GCM encrypted value
  metadata TEXT,                    -- JSON: env_var_name, desk_id, etc.
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_used DATETIME,
  use_count INTEGER DEFAULT 0
);

-- Resources table - Global resource pool for the entire app
CREATE TABLE IF NOT EXISTS resources (
  id TEXT PRIMARY KEY,              -- SHA256 hash of file path
  path TEXT NOT NULL UNIQUE,        -- Absolute file path (unique constraint!)
  name TEXT NOT NULL,               -- Display name
  resource_type TEXT NOT NULL,      -- 'file', 'tool_result', etc
  
  -- File metadata
  file_type TEXT,                   -- 'text', 'image', 'binary'
  mime_type TEXT,                   -- MIME type
  size_bytes INTEGER,              -- File size
  checksum TEXT,                    -- SHA256 of file content (for change detection)
  
  -- Status tracking
  last_verified DATETIME,          -- When we last checked it exists
  last_accessed DATETIME,          -- When last used in any conversation
  access_count INTEGER DEFAULT 0,  -- How many times used
  is_available BOOLEAN DEFAULT 1,  -- File still exists
  
  -- Metadata
  tags TEXT,                       -- JSON array of tags
  description TEXT,                -- User notes
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_desk_id ON conversations(desk_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_desk_updated ON conversations(desk_id, updated_at DESC);

-- Indexes for chat_message_items table
CREATE INDEX IF NOT EXISTS idx_chat_message_items_conversation ON chat_message_items(conversation_id, sequence);
CREATE INDEX IF NOT EXISTS idx_chat_message_items_item_id ON chat_message_items(item_id);

-- MCP indexes for performance
CREATE INDEX IF NOT EXISTS idx_mcp_servers_desk_id ON mcp_servers(desk_id);
CREATE INDEX IF NOT EXISTS idx_mcp_server_capabilities_server_id ON mcp_server_capabilities(server_id);
CREATE INDEX IF NOT EXISTS idx_mcp_server_capabilities_type ON mcp_server_capabilities(server_id, capability_type);
CREATE INDEX IF NOT EXISTS idx_mcp_errors_desk_id ON mcp_errors(desk_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_active ON user_sessions(user_id, is_active);
CREATE INDEX IF NOT EXISTS idx_prompts_desk_id ON prompts(desk_id);
CREATE INDEX IF NOT EXISTS idx_prompts_created_at ON prompts(desk_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resources_path ON resources(path);
CREATE INDEX IF NOT EXISTS idx_resources_type ON resources(resource_type);
CREATE INDEX IF NOT EXISTS idx_resources_accessed ON resources(last_accessed DESC);
CREATE INDEX IF NOT EXISTS idx_resources_created ON resources(created_at DESC);

-- No dummy data - clean start for proper onboarding experience

-- Note: No sample chat_message_items are inserted as they will be created through the application