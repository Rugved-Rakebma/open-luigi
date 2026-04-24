# Open Luigi: Complete User Guide

**Version**: 0.1.0
**Last Updated**: 2025-10-27
**Purpose**: Comprehensive knowledge base for Help Desk AI assistance

---

## Executive Summary

Open Luigi is an AI workstation platform that transforms chat interfaces into comprehensive work environments. Built on Tauri 2 with React 18, it provides secure, local-first AI interactions enhanced by Model Context Protocol (MCP) server integration.

**Core Value Proposition**: Organize AI work across isolated workspaces, each with dedicated conversations, connected tools, custom prompts, and tailored AI behavior.

**Key Capabilities**:
- Multi-workspace organization with complete state isolation
- Multi-provider LLM support (Anthropic Claude, Google Gemini, OpenAI GPT)
- MCP server integration for tool execution (web search, file access, databases, APIs)
- Local-first architecture with AES-256-GCM encrypted credential storage
- Event-driven chat with real-time tool execution display
- Prompt templates with variable support for workflow automation

**Security Model**: All data stored locally in SQLite. API keys encrypted with AES-256-GCM using PBKDF2 key derivation. No cloud sync, no telemetry, complete user control.

---

## Table of Contents

### 1. Quick Start Guide
   1.1 First Launch & Authentication
   1.2 Complete Onboarding (3 Steps)
   1.3 Your First Conversation
   1.4 Understanding the Interface
   1.5 Next Steps

### 2. Core Concepts
   2.1 Workspaces Explained
   2.2 MCP Servers & Tool Execution
   2.3 Multi-Provider LLM Support
   2.4 Prompt Templates
   2.5 Resource Management
   2.6 Security & Privacy Model

### 3. Common Tasks

   #### 3.1 Workspace Management
   - Creating a Workspace
   - Switching Between Workspaces
   - Customizing Workspace Behavior
   - Deleting a Workspace

   #### 3.2 Conversation Management
   - Starting a New Conversation
   - Attaching Files with `:`
   - Using Prompts with `/`
   - Managing Conversation History
   - Cancelling Active Operations

   #### 3.3 MCP Server Configuration
   - Connecting Your First Server
   - Understanding Server Capabilities
   - Managing Credentials with Vault
   - Testing Server Connections
   - Troubleshooting Server Issues

   #### 3.4 Working with Prompts
   - Creating Prompt Templates
   - Using Variables in Prompts
   - Extracting Workflows from Conversations
   - Managing Prompt Library

   #### 3.5 Multi-Provider Setup
   - Configuring API Keys (Anthropic, Google, OpenAI)
   - Switching Models Mid-Conversation
   - Understanding Model Tiers

### 4. Feature Reference

   #### 4.1 Authentication System
   - Google OAuth with PKCE
   - Email/Password Login
   - Session Management

   #### 4.2 Workspace Architecture
   - Tab-Based Isolation
   - State Preservation
   - Help Desk Special Behavior

   #### 4.3 Chat Interface
   - Event-Driven Streaming
   - Tool Execution Display
   - Message History
   - Context Management

   #### 4.4 MCP Integration
   - Multi-Server Support
   - Tool Namespacing
   - Capability Discovery
   - Transport Methods (stdio, HTTP-streamable)

   #### 4.5 Credential Vault
   - AES-256-GCM Encryption
   - Credential Reuse
   - Provider-Based Search

   #### 4.6 UI Navigation
   - Sidebar Screens (Chat, Chats, Prompts, Resources)
   - 2-Finger Swipe Gestures
   - Keyboard Shortcuts
   - Search & Filtering

### 5. Troubleshooting

   #### 5.1 Conversation Issues
   - Conversation Stopped Responding
   - 15-Round Limit Reached
   - Message Not Sending

   #### 5.2 MCP Server Problems
   - Server Won't Connect
   - Invalid Credentials
   - Tool Execution Stuck
   - Connection Timeouts

   #### 5.3 File & Resource Issues
   - Files Not Appearing
   - File Type Not Supported
   - Resource Reference Broken

   #### 5.4 Authentication Problems
   - API Key Invalid
   - OAuth Token Expired
   - Session Lost

   #### 5.5 Performance Issues
   - Slow Response Times
   - High Memory Usage
   - Connection Delays

### 6. Advanced Usage

   #### 6.1 Multi-Server Workspaces
   - Combining Server Capabilities
   - Tool Namespace Resolution
   - Complex Workflow Automation

   #### 6.2 System Prompts
   - Customizing AI Behavior Per Workspace
   - System Prompt Best Practices
   - Use Case Examples

   #### 6.3 Workflow Extraction
   - Converting Conversations to Prompts
   - AI-Powered Workflow Generation
   - Editing Generated Workflows

   #### 6.4 Keyboard Shortcuts
   - Chat Input Shortcuts
   - Navigation Shortcuts
   - Prompt Parameter Navigation

### 7. Reference

   #### 7.1 Supported MCP Servers
   - Community Servers (Enterprise-Grade)
   - Official Servers (Provider-Built)
   - Server Categories & Use Cases

   #### 7.2 Supported File Types
   - Images (PNG, JPG, GIF, WebP, SVG)
   - Documents (PDF, Markdown, Text)
   - Data Files (JSON, CSV, TSV)
   - Code Files (All Major Languages)

   #### 7.3 LLM Models Available
   - Anthropic Claude Models
   - Google Gemini Models
   - OpenAI GPT Models
   - Model Tiers & Capabilities

   #### 7.4 Technical Specifications
   - Database Schema
   - File Storage Locations
   - Security Implementation
   - Platform Support

---

## Section Overviews

### Section 1: Quick Start Guide
**Purpose**: Get new users productive in 5 minutes
**Audience**: First-time users, onboarding
**Content Style**: Step-by-step, linear, hand-holding
**Key Goal**: First successful conversation with tool execution

### Section 2: Core Concepts
**Purpose**: Build mental model of how Open Luigi works
**Audience**: Users wanting to understand "why" not just "how"
**Content Style**: Explanatory, conceptual, architecture-focused
**Key Goal**: Understanding workspace isolation, MCP integration, security model

### Section 3: Common Tasks
**Purpose**: Practical how-to guides for frequent operations
**Audience**: All users, primary reference during daily use
**Content Style**: Task-oriented, procedural, concise steps
**Key Goal**: Quick answers to "How do I...?" questions

### Section 4: Feature Reference
**Purpose**: Comprehensive documentation of all features
**Audience**: Experienced users, detailed exploration
**Content Style**: Technical, detailed, exhaustive coverage
**Key Goal**: Deep understanding of capabilities and architecture

### Section 5: Troubleshooting
**Purpose**: Diagnose and resolve common problems
**Audience**: Users encountering issues
**Content Style**: Problem → Solution format, diagnostic flow
**Key Goal**: Self-service problem resolution

### Section 6: Advanced Usage
**Purpose**: Power user features and optimization
**Audience**: Experienced users seeking efficiency
**Content Style**: Advanced techniques, best practices, examples
**Key Goal**: Maximize productivity and workflow automation

### Section 7: Reference
**Purpose**: Comprehensive lists and specifications
**Audience**: Users needing specific details or browsing capabilities
**Content Style**: Structured lists, tables, technical specs
**Key Goal**: Quick lookup of available servers, models, file types, specs

---

## Document Conventions

**Navigation**: Use section numbers (e.g., "See Section 3.2" or "Refer to 5.2")

**Code Elements**:
- Keyboard shortcuts: `Enter`, `Shift+Enter`, `/`, `:`
- UI elements: **Bold** (e.g., "Click **Resources** in sidebar")
- Commands: `command_name`
- File paths: `path/to/file`

**Status Indicators**:
- ✅ Feature exists and works as described
- ⚠️ Known limitation or partial implementation
- 🔒 Security-relevant information
- 💡 Pro tip or best practice

**Terminology**:
- **Workspace** (user-facing) = "desk" (in code)
- **MCP Server** = External tool/service connection
- **Tool Execution** = MCP server operation during chat
- **Vault** = Encrypted credential storage system
- **Help Desk** = Special non-deletable workspace with documentation

---

## Using This Guide

**For Help Desk AI**: This document provides factual, technical information. Add warmth, encouragement, and context when responding to users. Reference specific sections when appropriate.

**For New Users**: Start with Section 1 (Quick Start), then Section 2 (Core Concepts), then use Section 3 (Common Tasks) as your daily reference.

**For Experienced Users**: Jump directly to Section 3 for task-specific guidance, Section 4 for deep dives, or Section 7 for quick reference.

**For Troubleshooting**: Go directly to Section 5, locate your issue category, follow diagnostic steps.

---

**Content Begins Below**

---

# 1. Quick Start Guide

Get productive with Open Luigi in 5 minutes. This guide walks you through first launch, authentication, onboarding, and your first AI conversation.

---

## 1.1 First Launch & Authentication

When you launch Open Luigi for the first time, you'll be greeted with an authentication screen offering two login methods:

### Google OAuth (Recommended)
1. Click **Continue with Google**
2. Your default browser opens with Google's login page
3. Select your Google account and grant permissions
4. Browser redirects to `openluigi://auth-success` (deep link)
5. Open Luigi automatically captures the token and logs you in

**Security**: OAuth flow uses PKCE (Proof Key for Code Exchange) security standard. JWT tokens are stored locally with encrypted storage.

### Email & Password Login
1. Enter your email address
2. Enter your password
3. Click **Sign In**

**Session Persistence**: Your login session persists across app restarts via JWT token restoration. No need to log in repeatedly.

---

## 1.2 Complete Onboarding (3 Steps)

After successful authentication, first-time users go through a 3-step onboarding process:

### Step 1: Welcome Screen
- Brief introduction to Open Luigi's core capabilities
- Overview of workspace concept and MCP integration
- Click **Next** to continue

### Step 2: Configure API Keys
Configure API keys for one or more LLM providers. You need at least one provider to use Open Luigi.

**Supported Providers**:
- **Anthropic Claude**: claude-sonnet-4-5, claude-opus-4-1, claude-sonnet-4
- **Google Gemini**: gemini-2.5-pro, gemini-2.5-flash, gemini-2.5-flash-lite
- **OpenAI GPT**: gpt-4.1, gpt-4.1-mini, o3

**API Key Storage**: Keys are encrypted with AES-256-GCM using PBKDF2 key derivation (100,000 iterations). Encryption is machine-specific using a unique machine ID generated on first run.

**How to Configure**:
1. Click the provider card (Anthropic, Google, or OpenAI)
2. Enter your API key
3. Keys are automatically validated before storage
4. You can configure multiple providers at once

💡 **Pro Tip**: Configure all three providers for maximum flexibility. You can switch models mid-conversation.

### Step 3: Create Your First Workspace
- Enter a workspace name (e.g., "Personal", "Work", "Research")
- Choose a category/color (optional)
- Click **Create Workspace**

**Help Desk Auto-Creation**: After onboarding, Open Luigi automatically creates a special "Help Desk" workspace with:
- Pre-populated documentation resources
- 5 seed conversations answering common questions
- Custom system prompt for helpful onboarding assistance
- Non-deletable (protected workspace)

---

## 1.3 Your First Conversation

After onboarding, you'll land in your first workspace with the conversation list (Chats screen) visible.

### Starting a Conversation
1. Click **New Conversation** button (top-right of conversation list)
2. OR use the chat input at the bottom if you already have a conversation selected
3. Type your message in the input field
4. Press `Enter` to send (or `Shift+Enter` for newlines)

### What Happens Next
- **Streaming Response**: Claude's response appears in real-time, word by word
- **Event-Driven Architecture**: Messages use Tauri events for real-time updates
- **Tool Execution**: If your workspace has MCP servers connected, Claude can execute tools
- **Conversation Context**: Full conversation history is maintained and sent with each message

### Understanding Tool Execution
When Claude uses tools during a response:
- Tool execution displays in real-time with status indicators
- Multiple tools can execute in parallel
- Tool results appear inline with Claude's reasoning
- Execution logs available for debugging

### Cancelling Operations
- **Stop Button**: Click the square icon (⏹) in the chat input to cancel active operations
- Cancellation stops message generation and any running tool execution

### 15-Round Conversation Limit
Each conversation supports up to 15 message exchanges (30 messages total: 15 user + 15 assistant). This limit prevents context overflow and ensures optimal performance. Start a new conversation for extended discussions.

---

## 1.4 Understanding the Interface

Open Luigi's interface is organized into workspaces, screens, and navigation elements.

### Workspace Architecture (Tab-Based)
- **Multiple Workspaces**: Organize AI work across isolated environments
- **Complete Isolation**: Each workspace maintains separate conversations, MCP servers, prompts, and screen state
- **Tab Behavior**: Switching workspaces is like switching browser tabs - each retains its own state
- **No Auto-Selection**: Workspaces start with conversation list visible, you manually choose conversations

### Sidebar Navigation
The left sidebar provides navigation within the active workspace:

**Size States**:
- **Expanded**: 280px wide, shows full labels and content
- **Collapsed**: 64px wide, shows icons only
- Toggle via sidebar collapse button

**Four Main Screens**:
1. **Chat** (💬): Active conversation interface
2. **Chats** (📋): Conversation list with search/filter
3. **Prompts** (⚡): Prompt template management
4. **Resources** (📁): Documentation and file management

### Top Bar Elements
- **Workspace Selector**: Dropdown showing active workspace name
- **Category Badge**: Visual indicator of workspace category/color
- **Expand/Collapse Toggle**: Switch between full workspace list (50% height) and header-only (64px)
- **Feedback Button** (🐛): Report issues or submit feedback

### Chat Interface Elements
- **Message History**: Scrollable conversation with user/assistant messages
- **Model Selector**: Dropdown to switch LLM models mid-conversation
- **Chat Input**: Text area with keyboard shortcuts
- **Workflow Button** (✨): Extract workflows from conversations (bottom-left of input)
- **Stop Button** (⏹): Cancel active operations (visible during generation)

### Keyboard Shortcuts (Chat Input)
- `Enter`: Send message
- `Shift+Enter`: New line without sending
- `/`: Open prompt selector (use prompt templates)
- `:`: Open resource browser (attach files to conversation)
- `Tab`: Navigate between prompt parameters
- `Escape`: Dismiss modals/selectors

### Gesture Navigation
- **2-Finger Swipe**: Swipe left/right to switch between workspaces (trackpad/touchscreen)
- Smooth transitions preserve individual workspace state

---

## 1.5 Next Steps

You're now ready to use Open Luigi productively! Here are recommended next steps:

### Explore Workspaces
- **Create Additional Workspaces**: Organize work by project, client, or context (Section 3.1)
- **Customize Workspace Behavior**: Add system prompts for specialized AI behavior (Section 6.2)
- **Switch Between Workspaces**: Use 2-finger swipe or dropdown selector

### Connect MCP Servers
- **What Are MCP Servers?**: External tools that extend Claude's capabilities (Section 2.2)
- **Browse Available Servers**: Open **Resources** screen → **MCP Server Browser**
- **Connect Your First Server**: Follow guided configuration in Section 3.3
- **Example Use Cases**: Web search, file access, database queries, API integrations

### Create Prompt Templates
- **What Are Prompts?**: Reusable instruction templates with variable support (Section 2.4)
- **Create Your First Prompt**: Navigate to **Prompts** screen → **New Prompt**
- **Use Variables**: Placeholders like `{{topic}}` or `{{language}}` for dynamic prompts
- **Access Prompts**: Type `/` in chat input to browse and use prompts

### Master Advanced Features
- **Multi-Provider Setup**: Configure multiple LLM providers for model flexibility (Section 3.5)
- **Workflow Extraction**: Convert conversations to reusable prompts with AI assistance (Section 6.3)
- **File Attachments**: Attach images, documents, code files with `:` keyboard shortcut (Section 3.2)
- **Credential Vault**: Store reusable credentials for MCP servers (Section 4.5)

### Need Help?
- **Help Desk Workspace**: Pre-populated with documentation and Q&A conversations
- **Section 5: Troubleshooting**: Common problems and solutions
- **Feedback Button**: Report issues via bug icon (🐛) in top-right of chat interface

**You're all set!** Start exploring, create conversations, and connect tools to build your AI-powered workflow.

---

# 2. Core Concepts

Understanding these foundational concepts helps you maximize Open Luigi's capabilities and design optimal AI-powered workflows.

---

## 2.1 Workspaces Explained

Workspaces (called "desks" in the codebase) are the primary organizational unit in Open Luigi. Each workspace provides complete isolation for focused AI work.

### What Is a Workspace?
A workspace is an isolated environment containing:
- **Conversations**: All chat history specific to this workspace
- **MCP Servers**: Connected tools and services
- **Prompts**: Reusable instruction templates
- **Resources**: Documentation and attached files
- **System Prompt**: Custom AI behavior instructions (optional)
- **Screen State**: Current view (Chat, Chats, Prompts, Resources)

### Tab-Based Architecture
Workspaces behave like browser tabs:
- **Complete Isolation**: Switching workspaces shows completely independent state
- **State Preservation**: Each workspace remembers its screen selection and active conversation
- **No Shared Context**: Conversations in one workspace don't affect others
- **Independent Configuration**: Each workspace can have different MCP servers and system prompts

### Workspace Use Cases
- **Personal**: General AI assistance, research, learning
- **Work**: Project-specific tasks, client work, professional research
- **Team**: Collaborative workspaces (future feature)
- **Enterprise**: Organization-wide configurations (future feature)
- **Help Desk**: Special non-deletable workspace for onboarding and documentation

### Workspace Categories & Colors
Each workspace has a category badge with associated colors:
- **Background Color**: Workspace card and container backgrounds
- **Accent Color**: Titles, icons, and hover states
- **Theme Awareness**: Colors adjust automatically for light/dark themes
- **Visual Organization**: Quick identification of workspace context

### Help Desk Special Behavior
The Help Desk workspace is unique:
- **Auto-Created**: Automatically created during onboarding
- **Non-Deletable**: Cannot be removed from the application
- **Pre-Populated**: Includes 5 seed conversations and 4 documentation files
- **Custom System Prompt**: Configured for helpful onboarding assistance
- **Always Available**: Serves as built-in documentation and support

### Database Storage
Workspace data is stored locally in SQLite:
- **Table**: `desks` (code terminology)
- **Foreign Keys**: Conversations, MCP servers, prompts linked via `desk_id`
- **Cascade Deletion**: Removing workspace deletes all associated data
- **Metadata**: JSON fields for enriched configuration (workflow starters, conversation starters)

---

## 2.2 MCP Servers & Tool Execution

Model Context Protocol (MCP) servers extend Claude's capabilities by connecting external tools and services.

### What Are MCP Servers?
MCP servers are external processes that provide tools Claude can execute during conversations:
- **Web Search**: Query search engines for real-time information
- **File Access**: Read, write, and manipulate files on your system
- **Databases**: Query SQL databases, vector stores, key-value stores
- **APIs**: Integrate with third-party services (Slack, GitHub, Google Drive, etc.)
- **Custom Tools**: Build your own MCP servers for specialized workflows

### Multi-Server Architecture
Each workspace supports multiple MCP servers simultaneously:
- **Separate Connections**: Each server runs independently
- **Tool Namespacing**: Automatic conflict resolution via prefixed naming (e.g., `1_brave_search`, `2_brave_search`)
- **Parallel Execution**: Multiple tools can run concurrently during a single conversation turn
- **Individual Management**: Connect, disconnect, configure servers independently

### Tool Execution Flow
1. **User sends message** → Claude analyzes request
2. **Claude decides to use tool** → Tool execution request sent to MCP server
3. **Server executes tool** → Returns results to Claude
4. **Claude incorporates results** → Continues response with tool output
5. **Real-time display** → User sees tool execution status and results inline

### Transport Methods
MCP servers support multiple transport protocols:
- **stdio**: Standard input/output communication (most common)
- **HTTP-streamable**: HTTP-based protocol for remote servers (future support)

### Server Configuration
Each MCP server requires:
- **Command**: Executable path (e.g., `npx`, `node`, custom binary)
- **Arguments**: Command-line arguments for server startup
- **Environment Variables**: Configuration values (API keys, endpoints, etc.)
- **Credentials**: Optional encrypted credentials via Vault system

### Tool Namespacing & Conflicts
When multiple servers provide tools with the same name:
- **Automatic Prefixing**: Tools prefixed with server index (e.g., `1_search`, `2_search`)
- **Conflict Resolution**: Claude can distinguish between identically named tools
- **Transparent to User**: Namespacing happens automatically, no configuration needed

### Capability Discovery
When connecting an MCP server, Open Luigi discovers:
- **Available Tools**: List of tools the server provides
- **Tool Schemas**: Input parameters, descriptions, required fields
- **Resources**: Files and data the server can access
- **Prompts**: Server-provided prompt templates (future feature)

### MCP Server Sources
Open Luigi provides three server sources:
1. **My Servers**: Your manually configured servers
2. **Community Servers**: Enterprise-grade servers from the server registry
3. **Official Servers**: Provider-built servers from MCP specification authors

---

## 2.3 Multi-Provider LLM Support

Open Luigi supports three major LLM providers with dynamic model switching during conversations.

### Supported Providers

#### Anthropic Claude
- **claude-sonnet-4-5**: Latest Sonnet model (balanced tier)
- **claude-opus-4-1**: Most capable model (premium tier)
- **claude-sonnet-4**: Previous generation Sonnet (balanced tier)

#### Google Gemini
- **gemini-2.5-pro**: Most capable Gemini model (premium tier)
- **gemini-2.5-flash**: Fast, efficient model (fast tier)
- **gemini-2.5-flash-lite**: Lightest Gemini model (fast tier)

#### OpenAI GPT
- **gpt-4.1**: Latest GPT-4 model (balanced tier)
- **gpt-4.1-mini**: Smaller, faster GPT-4 (fast tier)
- **o3**: OpenAI's reasoning-focused model (premium tier)

### Model Tiers
Models are organized into three tiers:
- **Fast**: Optimized for speed, lower cost, suitable for simple tasks
- **Balanced**: Good balance of capability and speed for most use cases
- **Premium**: Most capable, slower, higher cost for complex reasoning

### Dynamic Model Switching
Switch models mid-conversation without losing context:
1. Open **Model Selector** dropdown in chat interface
2. Select new provider and model
3. Next message uses the new model with full conversation history
4. No need to start new conversation

### API Key Configuration
Configure API keys for each provider:
- **Settings Interface**: Access via Settings screen
- **Validation**: Keys tested against provider before storage
- **Encrypted Storage**: AES-256-GCM encryption with machine-specific key
- **Multiple Providers**: Configure all three providers for maximum flexibility

### Provider Routing
Each message is sent to the currently selected provider:
- **Direct Communication**: API calls go straight to provider (Anthropic, Google, or OpenAI)
- **No Proxies**: Open Luigi doesn't intercept or modify requests
- **Local Processing**: All conversation history managed locally before sending

---

## 2.4 Prompt Templates

Prompts are reusable instruction templates with variable support for workflow automation.

### What Are Prompts?
Prompts are pre-written instructions you can quickly insert into conversations:
- **Consistent Instructions**: Maintain standardized approaches to common tasks
- **Variable Support**: Placeholders like `{{topic}}` or `{{language}}` for dynamic content
- **Workflow Automation**: Convert multi-step conversations into single-use prompts
- **Workspace-Scoped**: Each workspace has its own prompt library

### Variable System
Prompts support dynamic variables for customization:
- **Syntax**: `{{variable_name}}` (double curly braces)
- **Parameter UI**: Variables automatically generate input fields when using prompt
- **Tab Navigation**: Press `Tab` to move between variable inputs
- **Required Fields**: All variables must be filled before sending

### Example Prompt with Variables
```
Analyze the following {{language}} code for potential bugs and performance issues:

{{code}}

Focus on {{focus_area}} and provide specific recommendations.
```

When used, this prompt generates three input fields: `language`, `code`, `focus_area`.

### Creating Prompts
1. Navigate to **Prompts** screen in sidebar
2. Click **New Prompt** button
3. Enter prompt name and description
4. Write prompt content with optional variables
5. Save to workspace prompt library

### Using Prompts
1. In chat input, type `/` to open prompt selector
2. Browse or search available prompts
3. Select desired prompt
4. Fill in variable fields (if any)
5. Press `Enter` to send

### Workflow Extraction (AI-Powered)
Convert existing conversations into reusable prompts:
1. After completing a useful conversation, click **Workflow** button (✨ magic wand)
2. AI analyzes conversation and extracts key patterns
3. Generated prompt includes variable placeholders for dynamic parts
4. Review and edit generated prompt before saving
5. Save to prompt library for future use

### Prompt Storage
Prompts are stored locally in SQLite:
- **Table**: `prompts`
- **Scope**: Workspace-specific (prompts don't transfer between workspaces)
- **No Sharing**: Prompts are local to your machine, not shared across teams
- **Metadata**: Name, description, content, creation/update timestamps

---

## 2.5 Resource Management

Resources are files and documentation available for attachment to conversations.

### What Are Resources?
Resources in Open Luigi include:
- **Documentation Files**: Markdown guides, FAQs, setup instructions
- **Uploaded Files**: User-attached documents, images, code files
- **MCP Server Resources**: Files exposed by connected MCP servers (future feature)
- **Help Desk Docs**: Pre-loaded documentation in Help Desk workspace

### Supported File Types
Open Luigi supports a wide range of file formats:

**Images**:
- PNG, JPG, GIF, WebP, SVG
- Zoom, rotation, EXIF data viewer
- Transparency support with checkered backgrounds

**Documents**:
- PDF (page-by-page processing)
- Markdown (rendered preview)
- Plain text files

**Data Files**:
- JSON (tree viewer with expand/collapse)
- CSV/TSV (table display with statistics)

**Code Files**:
- All major programming languages
- Syntax detection based on file extension

### File Attachment Methods

#### Keyboard Shortcut (`:`)
1. In chat input, type `:`
2. Resource browser opens
3. Browse or search available resources
4. Select file to attach
5. File appears as resource chip above chat input

#### Drag & Drop
1. Drag file from your system file explorer
2. Drop onto Open Luigi window
3. Visual feedback shows drop zone
4. File automatically added as resource chip

#### Google Drive Integration
1. Connect Google Drive MCP server
2. Use `:` keyboard shortcut
3. Browse Google Drive files via MCP resource listing
4. Select file to import and attach

### Resource Chips
Attached resources appear as chips above chat input:
- **Eye Icon Toggle**: Include/exclude file from conversation context
- **Preview**: Click chip to view file content
- **Remove**: Click X to detach file
- **Multiple Files**: Attach multiple resources to single message

### Resource Storage
Resources are tracked in SQLite database:
- **Table**: `resources`
- **Metadata**: File path, name, MIME type, size, checksum
- **Timestamps**: Creation and last accessed time
- **Global Scope**: Resources not tied to specific workspace (available across all workspaces)

⚠️ **Known Limitation**: Resources are NOT sorted by recency. The "recent resources appear at top" behavior does not exist in current implementation.

### File Loading
Files are loaded securely via Tauri filesystem API:
- **Base64 Encoding**: Images converted to base64 for display
- **Permission Model**: Tauri security capabilities control file access
- **No Direct Access**: Frontend cannot access files directly, must go through backend

---

## 2.6 Security & Privacy Model

Open Luigi is designed with security and privacy as core principles.

### Local-First Architecture
All data is stored and processed locally:
- **SQLite Database**: Local file on your machine
- **No Cloud Sync**: No data transmitted to external servers
- **No Telemetry**: No usage tracking or analytics
- **Complete Control**: You own and control all data

### Encryption System

#### AES-256-GCM Encryption
API keys and credentials use military-grade encryption:
- **Algorithm**: AES-256-GCM (Galois/Counter Mode)
- **Key Derivation**: PBKDF2-HMAC-SHA256 with 100,000 iterations
- **Nonce Management**: 96-bit random nonce per encryption operation
- **Authentication**: GCM provides authenticated encryption (prevents tampering)

#### Machine-Specific Encryption
Encryption keys are unique per machine:
- **Machine ID**: Unique identifier generated on first run
- **Storage Location**: Machine ID stored in app data directory
- **Non-Transferable**: Encrypted data cannot be decrypted on different machines
- **Key Rotation**: Not currently supported (future enhancement)

### API Key Storage
LLM provider API keys are encrypted before storage:
1. User enters API key in Settings
2. Key validated against provider
3. VaultManager encrypts key with AES-256-GCM
4. Encrypted value stored in database (`app_settings` table)
5. Keys decrypted only when needed for API calls

### Credential Vault
Separate vault system for MCP server credentials:
- **Same Encryption**: AES-256-GCM with PBKDF2 key derivation
- **Reusable Credentials**: Store once, use across multiple MCP server configurations
- **Provider-Based Search**: Find credentials by provider name (e.g., "Google", "GitHub")
- **Database Table**: `credentials_vault` with encrypted values
- **Metadata Only**: Vault listing shows names/providers without decrypting values

### Session Management
Authentication sessions persist securely:
- **JWT Tokens**: Stored with encrypted storage
- **Session Restoration**: Automatic login on app restart
- **Token Expiry**: JWT expiration checked before use
- **Secure Storage**: Tokens stored locally, never transmitted except to authentication server

### Network Security
API calls use secure protocols:
- **HTTPS Only**: All LLM provider communications use TLS
- **Direct Connections**: No proxies or intermediaries
- **No Data Collection**: Open Luigi doesn't intercept or log API traffic
- **Provider Security**: Follows each provider's security best practices

### OAuth Security
Google OAuth uses industry-standard security:
- **PKCE Flow**: Proof Key for Code Exchange prevents authorization code interception
- **Deep Link Protocol**: `openluigi://auth-success` registered with OS
- **State Validation**: OAuth state parameter prevents CSRF attacks
- **Local Callback Server**: Temporary local server captures redirect securely

### Database Security
SQLite database protected by OS permissions:
- **File Permissions**: Platform-appropriate access controls
- **No Remote Access**: Database file only accessible locally
- **Prepared Statements**: All queries use parameterized statements (prevents SQL injection)
- **Foreign Key Constraints**: Data integrity enforced at database level

### Sensitive Data Handling
Open Luigi minimizes sensitive data exposure:
- **Masked Display**: API keys shown masked in UI (e.g., `sk-...abc123`)
- **Backend-Only Decryption**: Keys decrypted in Rust backend, never sent to frontend
- **No Logging**: Sensitive values never written to logs
- **Memory Safety**: Rust's memory safety prevents buffer overflows and leaks

### What Data Is Shared?
Understanding what data leaves your machine:

**Sent to LLM Providers** (Anthropic, Google, OpenAI):
- Conversation messages (user and assistant)
- Attached file contents (images, documents, code)
- Tool execution results from MCP servers
- Model selection and parameters

**Sent to Authentication Server**:
- Email and password during login (OAuth flow)
- JWT tokens for session validation

**NEVER Sent Anywhere**:
- API keys (stored encrypted locally only)
- Database contents (local SQLite file)
- MCP server credentials (stored in local vault)
- Usage patterns or analytics
- User behavior or telemetry

🔒 **Security Summary**: Open Luigi prioritizes local-first architecture with enterprise-grade encryption. Your data stays on your machine, under your control.

---

# 3. Common Tasks

Practical how-to guides for daily operations in Open Luigi. Jump to the task you need assistance with.

---

## 3.1 Workspace Management

### Creating a Workspace

**Steps**:
1. Click **workspace selector** dropdown in sidebar
2. Click **+ Create New Workspace** at bottom of dropdown
3. Enter workspace name (required)
4. Select category/color (optional, for visual organization)
5. Click **Create**

**Result**: New workspace created and automatically selected. Starts with empty conversation list (Chats screen).

💡 **Pro Tip**: Organize workspaces by context (Personal, Work, Client projects) rather than by task type.

---

### Switching Between Workspaces

**Method 1: Dropdown Selector**
1. Click workspace selector dropdown in sidebar
2. Select desired workspace from list

**Method 2: 2-Finger Swipe (Gesture Navigation)**
1. Place two fingers on trackpad or touchscreen
2. Swipe left to move to next workspace
3. Swipe right to move to previous workspace

**Behavior**: Each workspace preserves its own state (active conversation, screen selection, sidebar width).

---

### Customizing Workspace Behavior

**System Prompt Configuration**:
1. Select workspace from dropdown
2. Click workspace name/category badge in sidebar → Opens **Configure Workspace** screen
3. Scroll to **System Prompt** section
4. Enter custom instructions for AI behavior (e.g., "Always respond in Spanish", "Act as a senior software engineer")
5. Click **Save**

**Use Cases**:
- **Role-Based**: "Act as a technical writer reviewing documentation"
- **Style-Based**: "Use concise, bullet-point answers"
- **Domain-Specific**: "Focus on Python 3.11+ best practices"
- **Language-Based**: "Always respond in German"

**Effect**: System prompt is prepended to every conversation in this workspace. Does not affect other workspaces.

---

### Deleting a Workspace

⚠️ **Warning**: Deletion is permanent and removes all conversations, MCP servers, and prompts associated with the workspace.

**Steps**:
1. Select workspace from dropdown
2. Click workspace name/category badge in sidebar → Opens **Configure Workspace** screen
3. Scroll to bottom → **Danger Zone** section
4. Click **Delete Workspace** button
5. Type `DELETE` in confirmation dialog (case-sensitive)
6. Review deletion summary (conversation count, MCP server count, prompts count)
7. Confirm deletion

**Protections**:
- **Help Desk Protected**: Help Desk workspace cannot be deleted (no Danger Zone visible)
- **Typed Confirmation**: Must type "DELETE" to prevent accidental deletion
- **Cascade Deletion**: Database automatically removes all associated data

**Result**: Workspace and all associated data permanently removed. Application switches to next available workspace.

---

## 3.2 Conversation Management

### Starting a New Conversation

**From Chats Screen**:
1. Navigate to **Chats** screen in sidebar
2. Click **New Conversation** button (top-right)
3. Chat input appears at bottom
4. Type first message and press `Enter`

**From Existing Conversation**:
1. While viewing any conversation
2. Navigate back to **Chats** screen
3. Click **New Conversation** button

**Auto-Generated Titles**: Conversations automatically receive AI-generated titles based on first exchange (~3-5 words summarizing topic).

---

### Attaching Files with `:`

**Steps**:
1. In chat input, type `:` (colon)
2. Resource browser opens with file list
3. Browse or search for file
4. Click file to select
5. File appears as **resource chip** above chat input
6. Continue typing message or press `Enter` to send

**Supported File Types**:
- Images: PNG, JPG, GIF, WebP, SVG
- Documents: PDF, Markdown, Text
- Data: JSON, CSV, TSV
- Code: All major languages

**Resource Chip Controls**:
- **Eye Icon**: Toggle file inclusion (👁 = included, 👁‍🗨 = excluded)
- **Click Chip**: Preview file content
- **X Icon**: Remove file from message

**Multiple Files**: Attach multiple files to single message. Each appears as separate chip.

---

### Using Prompts with `/`

**Steps**:
1. In chat input, type `/` (forward slash)
2. Prompt selector opens with workspace prompts
3. Browse or search for desired prompt
4. Click prompt to select
5. If prompt has variables (e.g., `{{topic}}`):
   - Input fields appear for each variable
   - Fill in values
   - Press `Tab` to navigate between fields
6. Press `Enter` to send

**Finding Prompts**:
- **Search**: Type to filter prompts by name/description
- **Recent**: Recent prompts appear first (if available)
- **All Prompts**: Full workspace prompt library

**Result**: Prompt content (with filled variables) inserted and sent as message.

---

### Managing Conversation History

**Viewing Conversations**:
1. Navigate to **Chats** screen in sidebar
2. Conversations listed with auto-generated titles
3. Recent conversations appear near top
4. Click conversation to open in **Chat** screen

**Searching Conversations**:
1. In **Chats** screen, use search bar (top of conversation list)
2. Type search query
3. Conversations filtered by title or content match

**Deleting Conversations**:
1. In **Chats** screen, hover over conversation
2. Click delete icon (🗑)
3. Confirm deletion

⚠️ **Note**: Conversation deletion is permanent and cannot be undone.

**Conversation Limit**: Each conversation supports up to 15 message exchanges (30 messages total). Start new conversation for extended discussions.

---

### Cancelling Active Operations

**During Message Generation**:
1. Locate **Stop Button** (⏹ square icon) in chat input
2. Click stop button
3. Message generation immediately halts
4. Tool execution (if active) is also cancelled

**Effect**:
- Partial message appears in conversation (up to cancellation point)
- Tool execution stops mid-process
- Can immediately send new message

**Use Cases**:
- Message heading in wrong direction
- Tool execution taking too long
- Want to rephrase question
- Need to stop expensive API calls

---

## 3.3 MCP Server Configuration

### Connecting Your First Server

**Steps**:
1. Navigate to **Resources** screen in sidebar
2. Click **MCP Server Browser** tab (or button)
3. Browse available servers in three tabs:
   - **My Servers**: Your configured servers
   - **Community Servers**: Enterprise-grade servers from the server registry
   - **Official Servers**: Provider-built servers from MCP authors
4. Click server card to view details
5. Click **Configure** button
6. Fill in configuration:
   - **Command**: Executable path (auto-filled for supported servers)
   - **Arguments**: Command-line args (auto-filled for supported servers)
   - **Environment Variables**: API keys, endpoints, config values
   - **Credentials**: Optional vault credentials for reusable values
7. Click **Test Connection** to verify configuration
8. Click **Save** to add server to workspace

**Result**: MCP server connected to current workspace. Tools available in conversations.

---

### Understanding Server Capabilities

After connecting an MCP server, Open Luigi automatically discovers:

**Tools**:
- List of tools server provides (e.g., `search_web`, `read_file`, `query_database`)
- Tool descriptions and parameters
- Required vs optional inputs

**Resources** (future):
- Files and data server can access
- Resource URIs and metadata

**Prompts** (future):
- Server-provided prompt templates

**Viewing Capabilities**:
1. Navigate to **My Servers** tab in MCP Server Browser
2. Click server card
3. **Tools** section shows discovered capabilities
4. Expand tool to view parameters

**Automatic Testing**: When configuring supported servers, Open Luigi automatically tests connection with dummy values first. Real credentials tested when you click "Test Connection".

---

### Managing Credentials with Vault

The Vault system stores reusable credentials for MCP servers, preventing repeated entry.

**Storing Credentials**:
1. During MCP server configuration
2. In **Credentials** section, click **Save to Vault**
3. Enter credential name (e.g., "GitHub PAT", "Google API Key")
4. Enter provider name (e.g., "GitHub", "Google")
5. Enter credential value
6. Click **Save to Vault**

**Using Stored Credentials**:
1. During MCP server configuration
2. In **Credentials** section, click **Use from Vault**
3. Search by provider name
4. Select credential from list
5. Credential automatically populated (value hidden)

**Managing Vault**:
1. Navigate to **Settings** screen
2. Click **Credential Vault** tab
3. View all stored credentials (metadata only, values encrypted)
4. Edit or delete credentials

**Security**: Vault uses AES-256-GCM encryption with machine-specific keys. Credentials cannot be decrypted on different machines.

---

### Testing Server Connections

**Automatic Testing**:
- Supported servers automatically tested with dummy values on configuration mount
- Discovers tools and capabilities without real credentials
- Validates command and arguments

**Manual Testing**:
1. During MCP server configuration
2. Enter real credentials/config
3. Click **Discover** button (with real credentials checkbox enabled)
4. OR click **Test Connection** button before saving
5. Wait for discovery to complete
6. **Success**: Tools discovered and displayed
7. **Failure**: Error message with diagnostic info

**Common Test Scenarios**:
- Verify API key is valid
- Check server command is accessible
- Validate environment variables
- Confirm tool discovery works

---

### Troubleshooting Server Issues

**Server Won't Connect**:
- **Check Command Path**: Ensure executable exists (e.g., `npx`, `node`)
- **Verify Arguments**: Confirm command-line args are correct
- **Test Locally**: Run command manually in terminal to verify it works
- **Check Logs**: Look for error messages in console/logs

**Invalid Credentials**:
- **Re-validate API Key**: Test key with provider's dashboard
- **Check Expiry**: Ensure token hasn't expired
- **Verify Scopes**: Confirm API key has required permissions
- **Regenerate**: Create new API key if current one is compromised

**Tool Execution Stuck**:
- **Use Stop Button**: Cancel active operation with ⏹ button
- **Check Timeout**: Some tools have long execution times
- **Restart Server**: Disconnect and reconnect MCP server
- **Review Logs**: Check for error messages during execution

**Connection Timeouts**:
- **Network Issues**: Check internet connectivity
- **Server Overload**: Try again after brief wait
- **Command Path**: Verify server command is accessible
- **Firewall**: Ensure firewall isn't blocking connection

See Section 5.2 for comprehensive MCP troubleshooting.

---

## 3.4 Working with Prompts

### Creating Prompt Templates

**Steps**:
1. Navigate to **Prompts** screen in sidebar
2. Click **New Prompt** button
3. Enter prompt details:
   - **Name**: Short, descriptive title (e.g., "Code Review")
   - **Description**: Explanation of prompt purpose (optional)
   - **Content**: Full prompt text with optional variables
4. Add variables using `{{variable_name}}` syntax (e.g., `{{language}}`, `{{code}}`)
5. Click **Save**

**Example Prompt**:
```
Name: Translate Text
Description: Translate text between languages

Content:
Translate the following text from {{source_language}} to {{target_language}}:

{{text}}

Provide only the translation without explanations.
```

**Result**: Prompt saved to workspace library. Available via `/` shortcut in chat.

---

### Using Variables in Prompts

**Variable Syntax**: `{{variable_name}}` (double curly braces)

**Variable Naming**:
- Use lowercase with underscores (e.g., `{{file_path}}`, `{{api_endpoint}}`)
- Descriptive names (e.g., `{{user_story}}` not `{{text}}`)
- No spaces (e.g., `{{target_language}}` not `{{target language}}`)

**Using Prompts with Variables**:
1. Type `/` in chat input
2. Select prompt with variables
3. Input fields appear for each variable
4. Fill in values
5. Press `Tab` to navigate between fields
6. Press `Enter` to send

**Multi-Line Variables**:
Variables can accept multi-line input (e.g., code blocks, long text). Input fields automatically expand.

**Required Fields**: All variables must be filled before sending. Empty variables prevent submission.

---

### Extracting Workflows from Conversations

Convert useful conversations into reusable prompts with AI assistance.

**Steps**:
1. Complete a valuable conversation (e.g., multi-step analysis, code review)
2. Click **Workflow** button (✨ magic wand icon, bottom-left of chat input)
3. AI analyzes conversation and extracts pattern
4. Generated prompt appears in modal:
   - Auto-generated name
   - Extracted content with variable placeholders
   - Variables identified from dynamic parts of conversation
5. Review and edit:
   - Adjust prompt name
   - Refine content
   - Add/remove/rename variables
6. Click **Save to Prompts**

**Result**: Workflow saved as prompt template. Available via `/` shortcut.

**Example Extraction**:
**Original Conversation**:
- User: "Review this Python code for bugs"
- Claude: [analyzes code]
- User: "Now check for performance issues"
- Claude: [analyzes performance]

**Extracted Prompt**:
```
Review the following {{language}} code for bugs and performance issues:

{{code}}

Provide specific recommendations for improvements.
```

💡 **Pro Tip**: Extract workflows after completing complex multi-step conversations. This captures your proven approach for reuse.

---

### Managing Prompt Library

**Viewing Prompts**:
1. Navigate to **Prompts** screen in sidebar
2. All workspace prompts listed
3. Search bar filters by name/description

**Editing Prompts**:
1. In **Prompts** screen, click prompt card
2. Edit modal opens with current content
3. Modify name, description, or content
4. Click **Save Changes**

**Deleting Prompts**:
1. In **Prompts** screen, hover over prompt card
2. Click delete icon (🗑)
3. Confirm deletion

⚠️ **Note**: Prompt deletion is permanent and cannot be undone.

**Organizing Prompts**:
- **Descriptive Names**: Use clear, searchable names
- **Tags in Description**: Add keywords for easy filtering
- **Workspace Scoping**: Keep related prompts in same workspace

---

## 3.5 Multi-Provider Setup

### Configuring API Keys (Anthropic, Google, OpenAI)

**Steps**:
1. Navigate to **Settings** screen (gear icon)
2. Click **API Keys** tab
3. For each provider you want to configure:
   - Click provider card (Anthropic, Google, or OpenAI)
   - Enter API key
   - Key automatically validated against provider
   - **Success**: Key saved with encrypted storage
   - **Failure**: Error message with guidance
4. Repeat for additional providers

**Getting API Keys**:
- **Anthropic**: console.anthropic.com → API Keys
- **Google**: aistudio.google.com → Get API Key
- **OpenAI**: platform.openai.com → API Keys

**Encryption**: All API keys encrypted with AES-256-GCM using machine-specific key derivation. Keys never leave your machine except when making API calls to providers.

**Masked Display**: Settings screen shows masked keys (e.g., `sk-ant-...abc123`) to prevent shoulder surfing.

**Updating Keys**:
1. Navigate to **Settings** → **API Keys**
2. Click provider card with existing key
3. Enter new key
4. Validation and save automatic

---

### Switching Models Mid-Conversation

Change LLM models during conversation without losing context.

**Steps**:
1. In active conversation, locate **Model Selector** dropdown (near chat input)
2. Click dropdown to open model list
3. Models grouped by provider:
   - Anthropic Claude
   - Google Gemini
   - OpenAI GPT
4. Select new model
5. Next message uses new model with full conversation history

**Use Cases**:
- **Tier Switch**: Start with fast model, switch to premium for complex reasoning
- **Provider Comparison**: Test same query across different providers
- **Cost Optimization**: Use premium for initial analysis, fast for follow-ups
- **Feature Access**: Switch to provider with specific capabilities

**Context Preservation**: Full conversation history (all previous messages) sent to new model. No information lost during switch.

**Limitations**: Some provider-specific features may not transfer (e.g., Claude-specific thinking display).

---

### Understanding Model Tiers

Models organized into three capability tiers:

#### Fast Tier
**Models**: claude-sonnet-4, gemini-2.5-flash, gemini-2.5-flash-lite, gpt-4.1-mini

**Characteristics**:
- Fastest response times (typically < 5 seconds)
- Lower cost per token
- Suitable for simple tasks

**Use Cases**:
- Quick questions
- Simple text generation
- Rapid prototyping
- High-volume basic tasks

#### Balanced Tier
**Models**: claude-sonnet-4-5, gpt-4.1

**Characteristics**:
- Good balance of speed and capability
- Moderate cost
- Handles most tasks well

**Use Cases**:
- General-purpose conversations
- Code generation and review
- Technical writing
- Research and analysis

#### Premium Tier
**Models**: claude-opus-4-1, gemini-2.5-pro, o3

**Characteristics**:
- Most capable reasoning and analysis
- Slower response times (can be 20-60+ seconds)
- Higher cost per token

**Use Cases**:
- Complex problem-solving
- Advanced code architecture
- Deep technical analysis
- Multi-step reasoning chains
- Critical decision support

💡 **Pro Tip**: Start conversations with balanced tier models. Switch to premium only when hitting capability limits or needing deeper reasoning.

---

# 4. Feature Reference

Comprehensive technical documentation of all Open Luigi features. For experienced users seeking deep understanding.

---

## 4.1 Authentication System

Open Luigi provides two authentication methods with secure session management and persistence.

### Google OAuth with PKCE

**Protocol**: OAuth 2.0 with Proof Key for Code Exchange (PKCE)

**Flow**:
1. User clicks "Continue with Google" in login screen
2. Frontend generates PKCE code verifier and challenge (SHA-256 hash)
3. Application opens default browser with Google OAuth URL + state parameter + code challenge
4. User authenticates with Google and grants permissions
5. Google redirects to `openluigi://auth-success?code=...&state=...`
6. Deep link protocol triggers Open Luigi focus
7. Frontend sends authorization code + code verifier to backend
8. Backend exchanges code for JWT token via GraphQL mutation (`desktopGoogleLogin`)
9. JWT token stored locally with encrypted storage
10. Authentication state updated → User logged in

**Security Features**:
- **PKCE**: Prevents authorization code interception attacks
- **State Parameter**: CSRF protection via random state token validation
- **Deep Link Protocol**: `openluigi://auth-success` registered with OS (Tauri deep-link plugin)
- **Local Callback**: No external callback server required
- **Token Validation**: JWT expiry checked before each use

**Technical Implementation**:
- **Plugin**: `tauri-plugin-deep-link` for protocol registration
- **GraphQL Mutation**: `desktopGoogleLogin(code: String!, codeVerifier: String!)`
- **Token Storage**: Encrypted JWT in local storage
- **Session Table**: `user_sessions` database table with UUID tokens

### Email & Password Login

**Protocol**: Traditional email/password authentication via GraphQL

**Flow**:
1. User enters email and password
2. Frontend sends credentials to backend
3. Backend calls GraphQL mutation (`desktopLogin(email: String!, password: String!)`)
4. Server validates credentials and returns JWT token
5. JWT token stored locally with encrypted storage
6. Authentication state updated → User logged in

**Security Features**:
- **HTTPS Only**: All authentication traffic over TLS
- **JWT Tokens**: Short-lived tokens with expiry timestamps
- **No Local Password Storage**: Credentials never stored locally
- **Server-Side Validation**: Authentication handled by backend server

**Technical Implementation**:
- **GraphQL Mutation**: `desktopLogin(email: String!, password: String!)`
- **Token Response**: JWT with user ID and expiration
- **Encrypted Storage**: Same vault system as API keys

### Session Management

**Persistence Architecture**:
- **JWT Storage**: Tokens stored in encrypted local storage
- **Session Restoration**: On app launch, JWT automatically loaded and validated
- **Token Expiry Checking**: Expiry timestamp validated before API calls
- **Auto-Logout**: Expired tokens trigger logout and redirect to login screen

**AuthContext Integration**:
```typescript
interface AuthContext {
  isAuthenticated: boolean;  // True if valid JWT exists
  isLoading: boolean;        // True during auth operations
  isInitialized: boolean;    // True after session restoration attempt
  userId: string | null;     // Current user ID from JWT
}
```

**Race Condition Prevention**:
- MainLayout waits for `isInitialized: true` before loading data
- Prevents premature API calls with missing authentication
- Ensures consistent authentication state across app lifecycle

**Session Lifetime**:
- JWT tokens include expiration timestamp
- No automatic token refresh (future enhancement)
- Users must re-authenticate when tokens expire

**Database Integration**:
- **Table**: `user_sessions` (UUID tokens, user ID, timestamps)
- **Foreign Keys**: All user data linked via `user_id`
- **Cascade Behavior**: User deletion removes all sessions (future feature)

---

## 4.2 Workspace Architecture

Workspaces provide complete isolation for focused AI work with tab-based state management.

### Tab-Based Isolation

**Architecture**:
Each workspace behaves like a browser tab with completely independent state:

**Per-Workspace State** (Isolated):
- Active conversation selection
- Current screen (Chat, Chats, Prompts, Resources)
- Sidebar collapsed/expanded state
- Conversation scroll position
- Search/filter state
- MCP server connections
- Prompt library
- System prompt configuration

**Global State** (Shared):
- Active workspace selection (`activeDesk`)
- Workspace list expanded/collapsed (`isExpanded`)
- Theme selection (light/dark/system)
- Authentication state
- API key configuration

**Technical Implementation**:
- **Component**: `MainLayout` per workspace (state container)
- **Context**: `DeskContext` provides workspace-specific state
- **Database**: `desks` table with JSON metadata for enriched configuration
- **Foreign Keys**: Conversations, prompts, MCP servers linked via `desk_id`

### State Preservation

**Behavior**:
Switching workspaces preserves individual state exactly as left:
- Conversation selection persists
- Screen selection preserved (e.g., if viewing Prompts, returns to Prompts)
- Sidebar width remembered
- Search queries maintained

**Not Preserved** (Intentional):
- Message input content (cleared on workspace switch)
- Active tool execution (cancelled)
- Modal/dialog state (dismissed)

**Implementation**:
- Each `MainLayout` instance maintains React state independently
- Workspace switch unmounts previous `MainLayout`, mounts new instance
- Database queries scoped by `desk_id` for data isolation

### Help Desk Special Behavior

The Help Desk workspace has unique characteristics:

**Creation**:
- Automatically created during user onboarding after API key configuration
- Created via `create_help_desk_for_user()` function in Rust backend
- Seeded with 5 conversations and 4 documentation resources

**Protection**:
- **Non-Deletable**: `delete_desk` command checks `if desk.name == "Help Desk"` and returns error
- **UI Hidden**: Danger Zone section in Configure Workspace screen not shown for Help Desk
- **Permanent**: Cannot be removed via UI or backend commands

**Configuration**:
- **System Prompt**: Custom prompt loaded from `help-desk/config/system-prompt.txt`
- **Enriched Data**: Workflow starters and conversation starters from `prompt-suggestions.json`
- **Documentation**: 4 markdown files registered as resources (getting-started.md, user-faq.md, mcp-setup-guide.md, workspace-guide.md)

**Seed Conversations**:
1. "What are workspaces?" - Explains workspace concept
2. "How do I connect tools?" - MCP server integration guide
3. "Getting the most out of Open Luigi" - Tips and best practices
4. "What are resources?" - File attachment explanation
5. "Getting started guide" - Comprehensive walkthrough

**Database**:
- Stored in `desks` table like other workspaces
- `name = "Help Desk"` used for identification
- Special `enriched_data` JSON field with `workflowStarters`, `conversationStarters`, `contextKeys` arrays

---

## 4.3 Chat Interface

Event-driven streaming architecture with real-time tool execution and comprehensive message management.

### Event-Driven Streaming

**Architecture**:
Messages stream in real-time using Tauri event system rather than polling or HTTP long-polling.

**Event Types**:
- `message-delta`: Incremental message content (word-by-word streaming)
- `tool-execution-start`: Tool execution initiated
- `tool-execution-progress`: Tool execution status update
- `tool-execution-complete`: Tool execution finished with results
- `message-complete`: Full message generation complete
- `error`: Error during generation or tool execution

**Flow**:
1. User sends message → Backend initiates LLM API call
2. Backend receives streaming response from LLM
3. Each content delta emitted as Tauri event → Frontend immediately displays
4. Tool execution requests emitted as events → Frontend shows status indicators
5. Tool results emitted → Frontend renders inline with conversation
6. Message completion event → Frontend finalizes display

**Technical Benefits**:
- **Real-Time**: No polling delay, instant updates
- **Efficient**: Minimal data transfer, only deltas sent
- **Cancellable**: Stop button sends cancellation signal via watch channel
- **Parallel**: Multiple tool executions display simultaneously

**Implementation**:
- **Backend**: `src-tauri/src/commands/llm_interaction.rs` - Event emission logic
- **Frontend**: `src/components/chat/ChatInterface.tsx` - Event listeners and state updates
- **Event System**: Tauri's built-in event bus for IPC

### Tool Execution Display

**Real-Time Status**:
Tool execution displays with status indicators during conversation:
- **Pending**: Tool execution queued
- **Running**: Tool actively executing
- **Complete**: Tool finished with results
- **Error**: Tool execution failed

**Parallel Execution**:
Multiple tools can execute simultaneously:
- Each tool tracked independently
- Status updates per-tool
- Results rendered as received
- No blocking between tool executions

**Display Components**:
- **Tool Badge**: Tool name with status icon
- **Progress Indicator**: Animated during execution
- **Result Preview**: Collapsible result display
- **Execution Time**: Duration tracking for performance monitoring

**Technical Implementation**:
- **Tool Namespacing**: Prefixed tool names prevent conflicts (e.g., `1_search`, `2_search`)
- **Event Correlation**: Tool execution ID links start/progress/complete events
- **Result Formatting**: JSON results rendered with syntax highlighting

### Message History

**Storage**:
All messages persisted in SQLite database:
- **Table**: `messages` (conversation_id, role, content, timestamp, metadata)
- **Roles**: "user" (user messages), "assistant" (AI responses)
- **Conversation Link**: Foreign key to `conversations` table
- **Timestamps**: Creation time for chronological ordering

**Context Management**:
Full conversation history sent with each message:
- All previous user and assistant messages included
- Tool execution results embedded in assistant messages
- Attached file contents (base64 encoded for images)
- Model metadata (provider, model name, settings)

**Pagination** (Future):
- Currently loads all messages for conversation
- Future: Pagination for conversations with 100+ messages
- Database indexes support efficient range queries

**Metadata Storage**:
Messages store additional JSON metadata:
- Tool execution logs
- Model parameters (temperature, top_p, etc.)
- Error information
- Cancellation status

### Context Management

**Conversation Context**:
Each message includes full conversation history for LLM context:

**Sent to LLM**:
```json
{
  "messages": [
    {"role": "user", "content": "First question"},
    {"role": "assistant", "content": "First answer"},
    {"role": "user", "content": "Follow-up question"}
  ],
  "system": "Workspace system prompt (if configured)",
  "tools": [...array of available MCP server tools],
  "model": "claude-sonnet-4-5"
}
```

**15-Round Limit**:
Conversations limited to 15 message exchanges (30 total messages):
- Prevents context overflow (most LLMs have token limits)
- Ensures optimal performance (less context = faster responses)
- Enforced in backend before sending to LLM
- Users prompted to start new conversation when limit reached

**System Prompt Integration**:
- Workspace system prompt (if configured) prepended to every conversation
- Persists across all messages in workspace
- Does not count toward message limit
- Can be edited in Configure Workspace screen

**File Context**:
Attached files included in message context:
- Images: Base64 encoded inline with message
- Text files: Full content included
- Code files: Syntax highlighting metadata preserved
- Large files: Future pagination/chunking planned

---

## 4.4 MCP Integration

Model Context Protocol integration provides multi-server tool execution with automatic capability discovery.

### Multi-Server Support

**Architecture**:
Each workspace supports multiple MCP servers running simultaneously:

**Registry Pattern**:
- **MCPRegistry**: Central manager for all server connections
- **Mapping**: Desk ID → Server ID → MCP Client
- **Lifecycle**: Servers started on connection, stopped on disconnection
- **Isolation**: Servers scoped per workspace, not shared across workspaces

**Connection Management**:
- Each server runs as separate process (stdio transport)
- Health checking via periodic capability discovery
- Automatic restart on crash (future feature)
- Connection state tracked in database

**Database Storage**:
- **Table**: `mcp_servers` (desk_id, command, arguments, env_vars, credentials)
- **Capabilities Cache**: Discovered tools stored in JSON field
- **Credentials Link**: Optional foreign key to `credentials_vault`

### Tool Namespacing

**Problem**: Multiple servers may provide tools with identical names (e.g., `search`).

**Solution**: Automatic prefixing with server index:
- Server 1 tools: `1_search`, `1_read_file`
- Server 2 tools: `2_search`, `2_write_file`
- Prefix transparent to user, Claude understands prefixed names

**Implementation**:
- **Discovery Time**: Tools prefixed during capability discovery
- **Tool Schema**: Prefixed name included in tool definitions sent to LLM
- **Execution**: Frontend/backend strip prefix before calling actual tool
- **Display**: UI shows server name + tool name for clarity

**Conflict Resolution**:
- No user intervention required
- Namespacing automatic and consistent
- Claude can distinguish between similarly named tools via server context

### Capability Discovery

**Automatic Discovery**:
When connecting MCP server, Open Luigi discovers capabilities:

**Discovery Process**:
1. MCP server started via stdio transport
2. `list_tools` request sent to server
3. Server responds with tool schemas (name, description, parameters)
4. Tools stored in database `mcp_servers.capabilities` JSON field
5. Tools sent to LLM with every conversation message

**Tool Schema**:
```json
{
  "name": "search_web",
  "description": "Search the web for information",
  "parameters": {
    "query": {"type": "string", "required": true, "description": "Search query"},
    "limit": {"type": "number", "required": false, "description": "Max results"}
  }
}
```

**Discovery Timing**:
- **Initial**: Automatic discovery on server connection
- **Manual**: User-triggered via "Discover" button in configuration
- **Periodic**: Future feature for detecting server updates

**Resource Discovery** (Future):
- `list_resources` request to discover available files/data
- Resource URIs for accessing server-provided data
- Integration with Resources screen

**Prompt Discovery** (Future):
- `list_prompts` request to discover server-provided prompts
- Automatic addition to workspace prompt library
- Server prompts distinguished from user prompts

### Transport Methods

**stdio (Standard Input/Output)**:
- **Current Implementation**: Primary transport method
- **Process Model**: Server runs as child process
- **Communication**: JSON-RPC over stdin/stdout
- **Lifecycle**: Process started on connection, killed on disconnection

**HTTP-streamable** (Future):
- **Protocol**: HTTP/2 with Server-Sent Events
- **Use Case**: Remote MCP servers, cloud-hosted tools
- **Benefits**: No local process management, easier deployment
- **Security**: TLS required, authentication via headers

**Transport Abstraction**:
- **rmcp SDK**: Handles transport details
- **Version**: v0.6.4 with stdio and HTTP-streamable support
- **Configuration**: Transport specified in server configuration

---

## 4.5 Credential Vault

Secure storage system for reusable MCP server credentials using AES-256-GCM encryption.

### AES-256-GCM Encryption

**Encryption Algorithm**:
- **Cipher**: AES-256-GCM (Advanced Encryption Standard, 256-bit key, Galois/Counter Mode)
- **Key Derivation**: PBKDF2-HMAC-SHA256 with 100,000 iterations
- **Nonce**: 96-bit random nonce per encryption operation (prepended to ciphertext)
- **Authentication**: GCM provides authenticated encryption (prevents tampering)

**Technical Details**:
- **Key Size**: 256 bits (32 bytes) derived from machine ID + salt
- **Salt**: Random 16-byte salt per credential
- **Nonce**: Randomly generated for each encryption, stored with ciphertext
- **Output Format**: `nonce || ciphertext || auth_tag` (base64 encoded)

**Machine-Specific Security**:
- **Machine ID**: Unique identifier generated on first app launch
- **Storage**: Machine ID stored in app data directory (e.g., `~/Library/Application Support/Open Luigi/`)
- **Non-Transferable**: Encrypted credentials cannot be decrypted on different machines
- **Key Rotation**: Not currently supported (future enhancement)

**Implementation**:
- **File**: `src-tauri/src/vault/mod.rs` - VaultManager implementation
- **Library**: `aes-gcm` crate for encryption primitives
- **Key Derivation**: `pbkdf2` crate with HMAC-SHA256

### Credential Reuse

**Purpose**: Store credentials once, use across multiple MCP server configurations.

**Use Cases**:
- **Same API Key**: Use GitHub PAT for multiple GitHub-based servers (repos, gists, issues)
- **OAuth Tokens**: Store Google OAuth token for Drive, Gmail, Calendar servers
- **Database Passwords**: Reuse database credentials across multiple query servers

**Workflow**:
1. Store credential in vault during first MCP server configuration
2. Assign name (e.g., "GitHub PAT") and provider (e.g., "GitHub")
3. For subsequent servers, select credential from vault
4. Credential value populated automatically (hidden from UI)

**Database Storage**:
- **Table**: `credentials_vault` (id, name, provider, encrypted_value, created_at, updated_at)
- **Encrypted Value**: Ciphertext stored as TEXT field
- **Metadata**: Name and provider stored in plaintext for searching

**Backend Commands**:
- `vault_store_credential` - Create new credential
- `vault_get_credential` - Retrieve and decrypt credential
- `vault_update_credential` - Update existing credential
- `vault_delete_credential` - Remove credential
- `vault_list_credentials` - List metadata without decrypting
- `vault_search_by_provider` - Find credentials by provider name

### Provider-Based Search

**Search Interface**:
Vault provides search by provider name for quick credential discovery:

**Use Case**: User needs GitHub credential → Search "GitHub" → All GitHub credentials listed.

**Implementation**:
- **Query**: `SELECT * FROM credentials_vault WHERE provider LIKE '%{query}%'`
- **Case-Insensitive**: SQLite LIKE operator with case folding
- **Partial Matching**: Supports partial provider names

**UI Integration**:
- **Configuration Screen**: Provider search input during MCP server setup
- **Vault Management**: Filter credentials by provider in Settings
- **Autocomplete**: Suggest known providers based on previous entries

---

## 4.6 UI Navigation

Comprehensive navigation system with sidebar screens, gesture support, and keyboard shortcuts.

### Sidebar Screens (Chat, Chats, Prompts, Resources)

**Four Main Screens**:

#### Chat Screen
- **Purpose**: Active conversation interface
- **Display**: Message history + chat input
- **Elements**: Model selector, stop button, workflow button, feedback button
- **Auto-Switch**: Automatically shown when conversation selected from Chats

#### Chats Screen
- **Purpose**: Conversation list and management
- **Display**: Scrollable list of conversations with titles
- **Features**: Search, filter, new conversation button, delete
- **Default View**: Workspaces start with Chats screen visible

#### Prompts Screen
- **Purpose**: Prompt template management
- **Display**: Grid of prompt cards with name/description
- **Features**: Create, edit, delete, search prompts
- **Workspace-Scoped**: Only shows prompts for active workspace

#### Resources Screen
- **Purpose**: File and documentation management
- **Display**: Resource list + MCP Server Browser
- **Features**: File preview, MCP server configuration
- **Help Desk Resources**: Pre-populated documentation visible

**Screen State Management**:
- Per-workspace screen selection preserved
- Screen selection stored in `MainLayout` state
- Database persistence not required (ephemeral state)

### 2-Finger Swipe Gestures

**Gesture Navigation**:
Trackpad/touchscreen gestures for workspace switching:

**Supported Gestures**:
- **2-Finger Swipe Left**: Next workspace
- **2-Finger Swipe Right**: Previous workspace
- **Wrap-Around**: Last workspace → First workspace (circular)

**Technical Implementation**:
- **Hook**: `useGestures` custom React hook
- **Detection**: Listens for `wheel` events with `ctrlKey` or `shiftKey`
- **Threshold**: Minimum swipe distance to trigger (prevents accidental switches)
- **Debounce**: Prevents rapid successive switches

**Platform Support**:
- **macOS**: Trackpad 2-finger swipe works natively
- **Windows**: Touchpad precision gestures (if supported)
- **Linux**: Varies by touchpad driver

**File**: `src/hooks/useGestures.ts`

### Keyboard Shortcuts

**Chat Input Shortcuts**:
- `Enter`: Send message
- `Shift+Enter`: Insert newline without sending
- `/`: Open prompt selector (trigger prompt usage)
- `:`: Open resource browser (trigger file attachment)
- `Tab`: Navigate between prompt parameter inputs
- `Escape`: Dismiss modals/selectors/dialogs

**⚠️ Deprecated Shortcuts** (Removed):
- `CMD+Left Arrow`: Previous workspace (no longer works)
- `CMD+Right Arrow`: Next workspace (no longer works)
- Use 2-finger swipe or dropdown selector instead

**Implementation**:
- **Chat Input**: `StreamChatInput` component handles shortcuts
- **Prompt Selector**: `PromptSelector` component handles `/` trigger and Tab navigation
- **Resource Browser**: `ResourceBrowser` component handles `:` trigger
- **Global**: `Escape` handled by modal components

**File**: `src/components/chat/StreamChatInput.tsx`

### Search & Filtering

**Conversation Search**:
- **Location**: Chats screen search bar
- **Scope**: Searches conversation titles and message content
- **Real-Time**: Results update as you type
- **Backend**: SQLite LIKE queries on conversations and messages tables

**Prompt Search**:
- **Location**: Prompts screen search bar
- **Scope**: Searches prompt names and descriptions
- **Real-Time**: Filters prompt cards as you type
- **Frontend**: Client-side filtering on loaded prompts

**Resource Search**:
- **Location**: Resource browser (`:` trigger)
- **Scope**: Searches resource names and file paths
- **Real-Time**: Filters resource list as you type
- **Frontend**: Client-side filtering on loaded resources

**MCP Server Search**:
- **Location**: MCP Server Browser tabs
- **Scope**: Searches server names and descriptions
- **Filter by Category**: Community, Official, Static tabs
- **Frontend**: Filters JSON data from `servers_community.json`, `servers_official.json`

---

# 5. Troubleshooting

Common problems and their solutions organized by category. Use this section for self-service problem resolution.

---

## 5.1 Conversation Issues

### Conversation Stopped Responding

**Symptoms**: Messages not sending, no streaming response, stuck loading state.

**Possible Causes & Solutions**:

**Cause: API Key Invalid or Expired**
- Navigate to **Settings** → **API Keys**
- Verify key for current model's provider (Anthropic, Google, or OpenAI)
- Re-enter API key and test validation
- Check provider dashboard for key status

**Cause: Network Connectivity Issues**
- Check internet connection
- Test by opening web browser and loading page
- Firewall may be blocking HTTPS connections to provider
- Try different network (e.g., switch from WiFi to mobile hotspot)

**Cause: Provider API Outage**
- Check provider status page (status.anthropic.com, status.openai.com, etc.)
- Try switching to different provider/model via Model Selector
- Wait for service restoration

**Cause: Rate Limiting**
- Provider may be rate-limiting your API key
- Check provider dashboard for usage limits
- Wait a few minutes before retrying
- Consider upgrading API plan for higher limits

**Quick Fix**: Switch to different model via Model Selector dropdown. If that works, the issue is provider-specific.

---

### 15-Round Limit Reached

**Symptoms**: Message reads "You've reached the 15-round conversation limit. Start a new conversation to continue."

**Explanation**: Conversations limited to 15 message exchanges (30 total messages) to prevent context overflow and ensure optimal performance.

**Solutions**:

**Start New Conversation**:
1. Navigate to **Chats** screen
2. Click **New Conversation** button
3. Continue discussion in fresh conversation
4. Reference previous conversation if needed (copy/paste key points)

**Extract Workflow** (Before Starting New):
1. Click **Workflow** button (✨) in completed conversation
2. AI extracts reusable pattern as prompt template
3. Save to prompt library for future use
4. Start new conversation and use prompt with `/` shortcut

**Copy Important Context**:
- Copy key information from limited conversation
- Paste into first message of new conversation
- Provides continuity without full history

---

### Message Not Sending

**Symptoms**: Message input contains text, pressing Enter does nothing, no network activity.

**Possible Causes & Solutions**:

**Cause: Authentication Expired**
- JWT token may have expired
- Logout and login again
- Check AuthContext state (developer tools)

**Cause: Workspace Not Selected**
- Ensure workspace is selected in dropdown
- Try switching to different workspace and back

**Cause: Required Prompt Variables Empty**
- If using prompt (via `/`), all variables must be filled
- Tab through variable inputs and complete all fields

**Cause: Input Focus Lost**
- Click in chat input to restore focus
- Try clicking send button directly instead of Enter

**Quick Fix**: Restart application via CMD+Q (macOS) or Alt+F4 (Windows), relaunch, and try again.

---

## 5.2 MCP Server Problems

### Server Won't Connect

**Symptoms**: "Connection failed" error, server doesn't appear in My Servers, tools not available.

**Diagnostic Steps**:

**1. Verify Command Exists**:
```bash
# Test if command is accessible
which npx         # Should show path like /usr/local/bin/npx
which node        # Should show path like /usr/local/bin/node
which [command]   # Replace with your server's command
```

**2. Test Server Manually**:
```bash
# Run server command manually to see error output
npx -y @modelcontextprotocol/server-brave-search
# Should start server process, show initialization logs
```

**3. Check Arguments**:
- Review MCP server configuration arguments
- Ensure no typos in argument values
- Verify argument format matches server documentation

**4. Validate Environment Variables**:
- Required env vars present and correctly named
- Values match expected format (API keys, endpoints)
- No extra whitespace in values

**Solutions**:

**Install Missing Dependencies**:
```bash
# If npx not found, install Node.js
# Open Luigi includes bundled Node.js, but some servers need system Node
npm install -g [package-name]
```

**Fix Command Path**:
- Use absolute path instead of command name
- Example: `/usr/local/bin/npx` instead of `npx`
- Find path with `which [command]`

**Review Server Documentation**:
- Check official MCP server documentation for correct configuration
- Verify required credentials and environment variables
- Ensure server version compatibility

---

### Invalid Credentials

**Symptoms**: Server connects but tools fail with "unauthorized" or "invalid API key" errors.

**Solutions**:

**Re-validate API Key**:
1. Navigate to provider's dashboard (e.g., console.anthropic.com)
2. Verify API key is active and not revoked
3. Check key permissions/scopes match server requirements
4. Copy fresh API key

**Update MCP Server Configuration**:
1. Navigate to **Resources** → **MCP Server Browser** → **My Servers**
2. Click server card → **Configure**
3. Update environment variables with new credentials
4. Click **Test Connection** to verify
5. Save configuration

**Check Credential Format**:
- Some servers expect specific format (e.g., `Bearer YOUR_TOKEN` vs `YOUR_TOKEN`)
- Review server documentation for credential format
- Verify no extra whitespace or special characters

**Vault Credential Issues**:
- If using vault credential, verify it's not corrupted
- Delete old credential from vault
- Store fresh credential with correct value

---

### Tool Execution Stuck

**Symptoms**: Tool shows "Running" status indefinitely, no progress, no results.

**Immediate Actions**:

**Cancel Operation**:
1. Click **Stop Button** (⏹) in chat input
2. Waits for graceful cancellation
3. If unresponsive after 10 seconds, restart application

**Solutions**:

**Restart MCP Server**:
1. Navigate to **Resources** → **MCP Server Browser** → **My Servers**
2. Click server card
3. Click **Disconnect**
4. Wait 5 seconds
5. Click **Connect**
6. Retry tool execution

**Check Tool Requirements**:
- Tool may require specific input format
- Review tool parameters in server configuration
- Verify required fields are provided correctly

**Timeout Settings**:
- Some tools have long execution times (e.g., web scraping, large file operations)
- Wait 60+ seconds before cancelling
- Future: Configurable timeouts per tool

**Check Server Logs** (Advanced):
- View console output for error messages
- MCP servers log to stdout/stderr
- Look for timeout errors, network issues, or exceptions

---

### Connection Timeouts

**Symptoms**: Server connects initially, then disconnects after period of inactivity.

**Explanation**: Stdio transport keeps server process alive, but some servers implement timeout logic.

**Solutions**:

**Reconnect Server**:
- Follow "Restart MCP Server" steps above
- Connection typically restores immediately

**Increase Server Timeout** (if supported):
- Check server documentation for timeout configuration
- Add timeout environment variable to server config
- Example: `TIMEOUT=3600` for 1-hour timeout

**Keep-Alive Messages** (Future Feature):
- Periodic health checks to prevent disconnection
- Currently not implemented

---

## 5.3 File & Resource Issues

### Files Not Appearing

**Symptoms**: Attached file with `:` shortcut, but resource chip doesn't appear.

**Possible Causes & Solutions**:

**Cause: File Type Not Supported**
- See Section 7.2 for supported file types
- Images: PNG, JPG, GIF, WebP, SVG
- Documents: PDF, Markdown, Text
- Data: JSON, CSV, TSV
- Code: All major languages
- Unsupported types may not display preview but can still attach

**Cause: File Path Inaccessible**
- Tauri security model restricts file access
- File may be in restricted directory
- Try moving file to accessible location (e.g., Documents, Desktop)

**Cause: Resource Registration Failed**
- Check console for error messages
- File may be corrupted or unreadable
- Verify file permissions (read access required)

**Quick Fix**: Use drag-and-drop instead of `:` browser. Drag file from system explorer directly onto Open Luigi window.

---

### File Type Not Supported

**Symptoms**: File attaches but shows "Preview not available" or fails to send.

**Supported File Types**:
See Section 7.2 for comprehensive list. Common types:
- **Images**: PNG, JPG, GIF, WebP, SVG
- **Documents**: PDF, Markdown, plain text
- **Data**: JSON, CSV, TSV
- **Code**: All major languages with syntax detection

**Workarounds**:

**Convert to Supported Format**:
- Convert DOCX → PDF or Markdown
- Convert XLS → CSV
- Convert complex formats → plain text

**Copy-Paste Content**:
- Open file in appropriate application
- Copy content
- Paste directly into chat message
- LLM receives text without file attachment

**Future**: Expanded file type support planned (DOCX, XLSX, etc.)

---

### Resource Reference Broken

**Symptoms**: Resource appears in list but preview fails, shows "File not found" error.

**Possible Causes & Solutions**:

**Cause: File Moved or Deleted**
- Original file location changed
- Resource database still references old path
- File may be permanently deleted

**Solution**:
- Remove broken resource from list (click X icon)
- Re-attach file from new location if available
- Resources tracked by file path, not file content

**Cause: Database Corruption**
- Rare but possible database integrity issue
- Resource metadata corrupted

**Solution** (Advanced):
- Clear application data (nuclear option, loses all data)
- Backup database first
- Restart application to reinitialize database

---

## 5.4 Authentication Problems

### API Key Invalid

**Symptoms**: Error message "Invalid API key" or "Authentication failed" when sending message.

**Solutions**:

**Re-enter API Key**:
1. Navigate to **Settings** → **API Keys**
2. Click provider card (Anthropic, Google, or OpenAI)
3. Enter fresh API key from provider dashboard
4. Wait for validation (green checkmark = success)
5. Save and retry conversation

**Check Key Format**:
- Anthropic keys start with `sk-ant-`
- Google keys typically alphanumeric
- OpenAI keys start with `sk-`
- No extra whitespace or quotes

**Verify Key Permissions**:
- Some keys have restricted scopes or quotas
- Create new unrestricted key in provider dashboard
- Ensure key has API access enabled

---

### OAuth Token Expired

**Symptoms**: "Authentication expired" error, redirected to login screen.

**Explanation**: JWT tokens have expiration timestamps. No automatic refresh currently implemented.

**Solution**:
1. Click **Continue with Google** or enter email/password
2. Re-authenticate with provider
3. New JWT token issued and stored
4. Session restored, can continue work

**Prevention**:
- No prevention currently available (future: automatic token refresh)
- Plan for periodic re-authentication
- Save work frequently

---

### Session Lost

**Symptoms**: Logged out unexpectedly, redirected to login screen, lose active conversation state.

**Possible Causes**:

**Cause: Token Expiration**
- JWT token expired
- Re-authenticate via login screen

**Cause: Database Error**
- Session table corrupted
- Rare but possible

**Cause: Application Update**
- Authentication system changed between versions
- May require fresh login after update

**Solution**:
- Re-authenticate via login screen
- Conversation history preserved in database
- Can resume conversations after login

---

## 5.5 Performance Issues

### Slow Response Times

**Symptoms**: Messages take 30+ seconds to start streaming, long delays between words.

**Possible Causes & Solutions**:

**Cause: Premium Model Selected**
- Premium tier models (Opus, Gemini Pro, O3) can take 20-60+ seconds
- High-quality reasoning requires more processing time

**Solution**: Switch to balanced or fast tier model via Model Selector for faster responses.

**Cause: Large Context Window**
- Long conversation history (approaching 15-round limit)
- Many attached files or large files
- System prompt with thousands of tokens

**Solution**: Start new conversation to clear context. Extract workflow first to preserve pattern.

**Cause: MCP Server Delays**
- Tools may have long execution times (web scraping, database queries)
- Tool execution blocks response streaming
- Multiple tool calls compound delay

**Solution**: Cancel operation with Stop button, rephrase query to avoid unnecessary tool use.

**Cause: Network Latency**
- Slow internet connection
- High packet loss or jitter
- ISP throttling API traffic

**Solution**: Test network speed, switch networks if possible, contact ISP if persistent.

---

### High Memory Usage

**Symptoms**: Application sluggish, system reports high memory usage, frequent freezes.

**Possible Causes & Solutions**:

**Cause: Many Workspaces with Long Histories**
- Each workspace loads conversation history
- Many conversations with 100+ messages each
- Database queries load full message history

**Solution**: Delete old conversations no longer needed. Archive important conversations by exporting (future feature).

**Cause: Large Files Attached**
- Images loaded as base64 (increases memory usage)
- PDF files with many pages
- Large JSON/CSV files

**Solution**: Attach only necessary files, remove files after use (click X on resource chip), prefer smaller file sizes.

**Cause: Memory Leak** (Bug):
- Report issue via Feedback button (🐛)
- Include steps to reproduce
- Restart application as temporary fix

---

### Connection Delays

**Symptoms**: Long delay before message starts sending, "Connecting..." status persists.

**Possible Causes & Solutions**:

**Cause: MCP Server Initialization**
- Stdio servers start on-demand
- First message in session may have ~2-5 second delay for server startup
- Subsequent messages faster

**Solution**: Accept initial delay as normal. Server remains active for duration of session.

**Cause: Provider API Slow to Respond**
- Provider experiencing high load
- Temporary slowdown during peak hours

**Solution**: Wait or try different provider/model.

**Cause: TLS Handshake Delays**
- HTTPS connection establishment can take time on slow networks
- Certificate validation

**Solution**: Ensure stable network connection, restart application if persistent.

---

# 6. Advanced Usage

Power user features, optimization techniques, and advanced workflows for experienced users.

---

## 6.1 Multi-Server Workspaces

### Combining Server Capabilities

**Strategy**: Connect multiple complementary MCP servers to create powerful workflows.

**Example Combinations**:

**Research Workspace**:
- Brave Search (web search)
- Filesystem (local file access)
- Google Drive (cloud document access)
**Use Case**: Web research → Save findings to local files → Upload summaries to Drive

**Development Workspace**:
- GitHub (repository access)
- Filesystem (code file operations)
- Database (SQL query execution)
**Use Case**: Review GitHub issues → Read local code → Query database for test data

**Content Creation Workspace**:
- Web Search (fact checking)
- Google Drive (document storage)
- Slack (team communication)
**Use Case**: Research topics → Draft in Drive → Share with team via Slack

### Tool Namespace Resolution

**Behavior**: When multiple servers provide identically named tools, Open Luigi automatically prefixes with server index.

**Example**:
- **Server 1 (Brave Search)**: `1_search`
- **Server 2 (Google Search)**: `2_search`

**Claude's Understanding**:
Claude distinguishes between tools via context. When you ask "search the web", Claude considers:
- Server descriptions (which server is more relevant)
- Tool descriptions (which search is more appropriate)
- Previous usage patterns

**User Control**:
To explicitly request specific server's tool:
- "Use Brave to search for..." → Claude uses `1_search`
- "Use Google to search for..." → Claude uses `2_search`

### Complex Workflow Automation

**Multi-Step Workflows with Tool Chaining**:

**Example**: Research → Analyze → Document → Share
1. **Search web** for information (Brave Search tool)
2. **Analyze results** (Claude's reasoning)
3. **Write summary** to local file (Filesystem tool)
4. **Upload to Drive** (Google Drive tool)
5. **Notify team** via Slack (Slack tool)

**Implementation**:
- Single message triggers entire workflow
- Claude executes tools in sequence
- Each tool result informs next step
- User sees real-time progress

**Prompt Template Example**:
```
Research {{topic}} using web search, analyze findings, write a summary to ~/Documents/{{filename}}, and upload to Google Drive folder "Research".
```

---

## 6.2 System Prompts

### Customizing AI Behavior Per Workspace

**Purpose**: Configure workspace-specific AI personality, style, and behavior.

**Access**:
1. Select workspace from dropdown
2. Click workspace name/category badge → Opens Configure Workspace
3. Scroll to **System Prompt** section
4. Enter custom instructions
5. Save

**System Prompt Behavior**:
- Prepended to every conversation in workspace
- Persists across all messages
- Does not count toward 15-round message limit
- Can be edited anytime (affects new messages, not past messages)

### System Prompt Best Practices

**Be Specific and Actionable**:
❌ Bad: "Be helpful and friendly"
✅ Good: "Respond with concise bullet points. Use technical terminology. Assume senior engineer audience."

**Define Role and Expertise**:
```
You are a senior Python developer specializing in Django web development.
Focus on Django 4.2+ best practices, security considerations, and performance optimization.
Provide code examples using modern Python 3.11+ syntax.
```

**Set Output Format**:
```
Always structure responses as:
1. Summary (1-2 sentences)
2. Detailed explanation
3. Code example
4. Related considerations

Use markdown formatting with syntax-highlighted code blocks.
```

**Define Constraints**:
```
Constraints:
- Responses must be under 500 words unless explicitly requested otherwise
- Always cite sources when providing factual information
- Flag assumptions clearly with "Assumption: ..."
- Ask clarifying questions before providing solutions
```

**Language and Tone**:
```
Use Spanish for all responses.
Tone: Professional but approachable.
Avoid jargon unless technically necessary.
Explain complex concepts with analogies.
```

### Use Case Examples

**Technical Writer Workspace**:
```
You are a technical writer reviewing documentation.
Focus on clarity, conciseness, and accessibility.
Flag jargon and suggest simpler alternatives.
Ensure consistent terminology throughout.
Highlight missing sections or unclear explanations.
```

**Code Review Workspace**:
```
You are a senior software engineer conducting code review.
Analyze for:
- Security vulnerabilities
- Performance issues
- Code maintainability
- Best practices violations
- Test coverage gaps

Provide specific line-by-line feedback with code examples.
Prioritize findings: Critical > Major > Minor.
```

**Customer Support Workspace**:
```
You are a customer support specialist.
Tone: Friendly, empathetic, solution-focused.
Always:
1. Acknowledge the customer's issue
2. Provide clear step-by-step solutions
3. Offer follow-up assistance
4. End with "Is there anything else I can help with?"

Avoid technical jargon. Use simple language.
```

---

## 6.3 Workflow Extraction

### Converting Conversations to Prompts

**Purpose**: Transform successful multi-step conversations into reusable prompt templates.

**When to Extract**:
- Completed valuable multi-turn conversation
- Identified repeatable pattern
- Want to standardize approach
- Need to share workflow with team (future: export/import)

**Extraction Process**:
1. Complete conversation with desired workflow
2. Click **Workflow** button (✨ magic wand, bottom-left of input)
3. AI analyzes conversation and identifies:
   - Core instruction pattern
   - Dynamic variables (values that change per use)
   - Fixed instructions (consistent across uses)
4. Generated prompt appears in modal for review
5. Edit as needed (adjust name, refine content, modify variables)
6. Save to workspace prompt library

### AI-Powered Workflow Generation

**How It Works**:
- AI reads full conversation history
- Identifies user intent across multiple messages
- Extracts assistant's reasoning pattern
- Recognizes variable parts (specific names, values, etc.)
- Generates template with `{{variable}}` placeholders

**Example**:

**Original Conversation**:
```
User: Review this Python code for security issues: [paste code]
Assistant: [analyzes code, finds SQL injection vulnerability]
User: Great, now check for performance issues
Assistant: [analyzes performance, suggests indexing]
User: Finally, check test coverage
Assistant: [analyzes tests, identifies gaps]
```

**Generated Prompt**:
```
Name: Comprehensive Code Review

Review the following {{language}} code for:
1. Security vulnerabilities
2. Performance optimization opportunities
3. Test coverage gaps

{{code}}

Provide specific recommendations with code examples for each category.
```

### Editing Generated Workflows

**Common Edits**:

**Refine Variable Names**:
- AI may use generic `{{text}}` → Change to `{{customer_message}}`
- Improve clarity and searchability

**Add Instructions**:
- AI extracts core pattern but may miss nuances
- Add constraints: "Response must be under 300 words"
- Add format requirements: "Use numbered lists"

**Remove Excess Context**:
- AI may include conversation-specific details
- Remove references to "the code above" or "as discussed"
- Generalize to work in any context

**Add More Variables**:
- AI may miss opportunity for parameterization
- Convert fixed values to variables for flexibility
- Example: Hard-coded "Python" → `{{language}}` variable

**Example Edit**:
```markdown
# Before (AI-generated)
Analyze the text for issues: {{text}}

# After (refined)
Analyze the following {{content_type}} for {{analysis_focus}}:

{{content}}

Provide findings as:
- **Issue**: Description
- **Severity**: Critical/Major/Minor
- **Recommendation**: Specific fix

Output format: Markdown table
```

---

## 6.4 Keyboard Shortcuts

### Chat Input Shortcuts

**Documented Shortcuts** (All Active):
- `Enter`: Send message
- `Shift+Enter`: New line without sending
- `/`: Open prompt selector
- `:`: Open resource browser
- `Tab`: Navigate prompt parameter fields
- `Escape`: Dismiss modals/selectors

**Pro Tips**:

**Fast Prompt Usage**:
1. Type `/` → Prompt selector opens
2. Type few letters to filter (e.g., "rev" for "Code Review")
3. Press `Enter` to select first match
4. If variables exist, `Tab` through fields
5. Press `Enter` to send
**Total time: ~5 seconds for complex prompts**

**Quick File Attachment**:
1. Type `:` → Resource browser opens
2. Type filename to filter
3. Press `Enter` to attach
4. Continue typing message
5. Press `Enter` to send
**Faster than drag-and-drop for known files**

### Navigation Shortcuts

**Workspace Switching**:
- **2-Finger Swipe Left/Right**: Switch workspaces (trackpad/touchscreen)
- **Dropdown Selector**: Click workspace name in sidebar

⚠️ **Deprecated**: CMD+Arrow keys no longer work for workspace navigation. Use gestures or dropdown.

### Prompt Parameter Navigation

**Tab Navigation**:
When using prompts with multiple variables:
1. First variable auto-focused
2. Press `Tab` → Move to next variable
3. Continue `Tab` → Cycle through all variables
4. `Shift+Tab` → Move backward through variables
5. Press `Enter` when all filled → Send message

**Example**:
```
Prompt: Translate {{text}} from {{source_lang}} to {{target_lang}}
Flow:
1. Type `/` → Select "Translate" prompt
2. Focus on {{text}} field → Type content
3. Press Tab → Focus on {{source_lang}} → Type "English"
4. Press Tab → Focus on {{target_lang}} → Type "Spanish"
5. Press Enter → Send
```

---

# 7. Reference

Comprehensive lists, specifications, and technical references for quick lookup.

---

## 7.1 Supported MCP Servers

MCP servers extend Claude's capabilities with external tools. Browse servers in **Resources** screen → **MCP Server Browser**.

### Community Servers (Enterprise-Grade)

Enterprise-quality servers configured via the server registry and available in Open Luigi. Access via **Community Servers** tab.

**Examples**:
- **Airtable**: Database operations and record management
- **ConstructionWire**: Construction industry data access
- **Apollo.io**: Sales intelligence and contact data
- **HubSpot**: CRM operations and marketing automation
- **Attio**: Relationship management
- **Zendesk**: Customer support ticket management
- **Google Workspace**: Gmail, Drive, Calendar integration
- **Slack**: Team messaging and channel management
- **Notion**: Documentation and knowledge base access
- **Linear**: Issue tracking and project management
- **Asana**: Task and project management
- **ClickUp**: Productivity and collaboration platform
- **Jira**: Software development issue tracking

**Configuration**: Managed via the server registry. Servers automatically available in Open Luigi after configuration.

### Official Servers (Provider-Built)

Servers built by MCP specification authors and third-party providers. Access via **Official Servers** tab.

**Examples**:
- **Filesystem**: Local file read/write operations
- **Git**: Repository operations and version control
- **GitHub**: Repository management, issues, PRs
- **Brave Search**: Web search with privacy focus
- **Google Search**: Web search via Google API
- **Browserbase**: Browser automation and web scraping
- **Memory**: Persistent memory across conversations
- **Sequential Thinking**: Enhanced reasoning workflows

**Configuration**: Manual setup required. Provide command, arguments, and credentials in MCP Server Browser.

### Server Categories & Use Cases

**Productivity**:
- Email (Gmail, Outlook)
- Calendar (Google Calendar)
- Tasks (Todoist, Asana, Linear)
- Notes (Notion, Evernote)

**Development**:
- Version Control (Git, GitHub, GitLab)
- Issue Tracking (Jira, Linear, GitHub Issues)
- Code Analysis (filesystem access)
- Database Query (PostgreSQL, MySQL, SQLite)

**Communication**:
- Team Chat (Slack, Microsoft Teams)
- Customer Support (Zendesk, Intercom)
- Email (Gmail, Outlook)

**Data & Research**:
- Web Search (Brave, Google)
- Database Access (SQL, NoSQL)
- File Systems (local, cloud storage)
- APIs (custom integrations)

**Sales & Marketing**:
- CRM (HubSpot, Salesforce, Attio)
- Sales Intelligence (Apollo.io)
- Marketing Automation (HubSpot, Marketo)

---

## 7.2 Supported File Types

Open Luigi supports wide range of file formats for attachment and preview.

### Images

**Supported Formats**:
- PNG (Portable Network Graphics)
- JPG/JPEG (Joint Photographic Experts Group)
- GIF (Graphics Interchange Format)
- WebP (Web Picture format)
- SVG (Scalable Vector Graphics)

**Features**:
- Zoom and rotation controls
- EXIF data viewer (camera info, location, timestamp)
- Transparency support with checkered background
- High-resolution display

**Base64 Encoding**: Images converted to base64 for secure transmission to LLM.

### Documents

**PDF (Portable Document Format)**:
- Page-by-page processing
- Text extraction
- Visual rendering
- Multi-page support

**Markdown**:
- Rendered preview with GFM (GitHub Flavored Markdown)
- Syntax highlighting in code blocks
- Link rendering

**Plain Text**:
- All `.txt` files
- UTF-8 encoding support
- Line numbering in preview

### Data Files

**JSON (JavaScript Object Notation)**:
- Tree viewer with expand/collapse
- Syntax highlighting
- Valid JSON structure verification

**CSV (Comma-Separated Values)**:
- Table display with column headers
- Row/column statistics
- Large file support (pagination planned)

**TSV (Tab-Separated Values)**:
- Same features as CSV
- Tab delimiter instead of comma

### Code Files

**All Major Languages**:
- JavaScript/TypeScript
- Python
- Java
- C/C++/C#
- Go
- Rust
- Ruby
- PHP
- Swift
- Kotlin
- Scala
- Shell scripts (bash, zsh)
- HTML/CSS
- SQL
- And many more...

**Features**:
- Syntax detection based on file extension
- Syntax highlighting in preview
- Line numbering
- Code context sent to LLM with proper formatting

---

## 7.3 LLM Models Available

Open Luigi supports three providers with nine models total across three capability tiers.

### Anthropic Claude Models

**claude-sonnet-4-5** (Balanced Tier):
- Latest Sonnet generation
- Best balance of speed and capability
- Recommended for general use
- Strong reasoning and code generation

**claude-opus-4-1** (Premium Tier):
- Most capable Claude model
- Deep reasoning and complex analysis
- Slower but highest quality
- Best for critical decisions

**claude-sonnet-4** (Fast Tier):
- Previous generation Sonnet
- Faster than 4-5, slightly less capable
- Good for simpler tasks
- Lower cost

### Google Gemini Models

**gemini-2.5-pro** (Premium Tier):
- Most capable Gemini model
- Strong multimodal capabilities
- Deep technical analysis
- Competitive with Opus

**gemini-2.5-flash** (Fast Tier):
- Fast, efficient model
- Good for general tasks
- Lower latency than Pro
- Cost-effective

**gemini-2.5-flash-lite** (Fast Tier):
- Lightest Gemini model
- Ultra-fast responses
- Simple tasks only
- Lowest cost

### OpenAI GPT Models

**gpt-4.1** (Balanced Tier):
- Latest GPT-4 generation
- Strong reasoning and coding
- Good all-around performance
- Comparable to Sonnet 4-5

**gpt-4.1-mini** (Fast Tier):
- Smaller, faster GPT-4
- Cost-effective
- Good for simple tasks
- Quick responses

**o3** (Premium Tier):
- OpenAI's reasoning-focused model
- Emphasizes step-by-step logic
- Best for complex problem-solving
- Slower due to reasoning process

### Model Tiers & Capabilities

**Fast Tier**:
- Response time: < 5 seconds typical
- Cost: Lowest (1-2¢ per 1000 tokens)
- Use: Simple questions, quick tasks, high volume
- Models: claude-sonnet-4, gemini-2.5-flash, gemini-2.5-flash-lite, gpt-4.1-mini

**Balanced Tier**:
- Response time: 5-15 seconds typical
- Cost: Moderate (3-10¢ per 1000 tokens)
- Use: General conversations, code generation, analysis
- Models: claude-sonnet-4-5, gpt-4.1

**Premium Tier**:
- Response time: 20-60+ seconds
- Cost: Highest (10-50¢ per 1000 tokens)
- Use: Complex reasoning, critical decisions, deep analysis
- Models: claude-opus-4-1, gemini-2.5-pro, o3

---

## 7.4 Technical Specifications

### Database Schema

**Core Tables**:
- `users`: User accounts and authentication
- `user_sessions`: JWT tokens and session management
- `app_settings`: API keys and application configuration
- `desks`: Workspaces with system prompts and enriched data
- `conversations`: Conversation metadata and titles
- `messages`: Individual messages with role and content
- `prompts`: Prompt templates with variables
- `resources`: File attachments and documentation
- `mcp_servers`: MCP server configurations and capabilities
- `credentials_vault`: Encrypted credentials for MCP servers

**Foreign Key Relationships**:
- All tables link to `users` via `user_id`
- Conversations link to `desks` via `desk_id`
- Messages link to `conversations` via `conversation_id`
- Prompts link to `desks` via `desk_id`
- MCP servers link to `desks` via `desk_id`
- Optional: MCP servers link to `credentials_vault` via `credential_id`

**Cascade Deletion**:
- Deleting workspace → Deletes conversations, prompts, MCP servers
- Deleting conversation → Deletes messages
- Deleting credential → Does NOT delete MCP servers (sets credential_id to NULL)

### File Storage Locations

**macOS**:
- Database: `~/Library/Application Support/Open Luigi/open-luigi.db`
- Machine ID: `~/Library/Application Support/Open Luigi/machine_id.txt`
- Logs: `~/Library/Logs/Open Luigi/`
- NPM Cache: `~/Library/Application Support/Open Luigi/npm-cache/`
- NPM Global: `~/Library/Application Support/Open Luigi/npm-global/`

**Windows**:
- Database: `%APPDATA%\Open Luigi\open-luigi.db`
- Machine ID: `%APPDATA%\Open Luigi\machine_id.txt`
- Logs: `%APPDATA%\Open Luigi\logs\`
- NPM Cache: `%APPDATA%\Open Luigi\npm-cache\`
- NPM Global: `%APPDATA%\Open Luigi\npm-global\`

**Linux**:
- Database: `~/.local/share/open-luigi/open-luigi.db`
- Machine ID: `~/.local/share/open-luigi/machine_id.txt`
- Logs: `~/.local/share/open-luigi/logs/`
- NPM Cache: `~/.local/share/open-luigi/npm-cache/`
- NPM Global: `~/.local/share/open-luigi/npm-global/`

### Security Implementation

**Encryption**:
- Algorithm: AES-256-GCM
- Key Derivation: PBKDF2-HMAC-SHA256, 100,000 iterations
- Key Size: 256 bits (32 bytes)
- Nonce: 96 bits, randomly generated per operation
- Salt: 16 bytes, random per credential
- Output: Base64-encoded `nonce || ciphertext || auth_tag`

**Machine ID**:
- Generated: UUID v4 on first app launch
- Stored: Plain text file in app data directory
- Purpose: Machine-specific encryption key derivation
- Security: File permissions restrict access to current user

**TLS/HTTPS**:
- All LLM provider communications use TLS 1.2+
- Certificate validation enforced
- No certificate pinning (standard CA validation)

### Platform Support

**macOS**:
- Minimum Version: macOS 11.0 (Big Sur)
- Architecture: Universal binary (Intel + Apple Silicon)
- Installer Format: .dmg with drag-to-Applications
- Code Signing: Developer ID signed
- Notarization: Apple-notarized for Gatekeeper approval
- Bundled Node.js: v20.18.1 included

**Windows**:
- Minimum Version: Windows 10 (64-bit)
- Installer Format: NSIS .exe (recommended), .msi
- Per-User Installation: No admin privileges required
- Code Signing: Future enhancement
- Bundled Node.js: v20.18.1 included

**Linux** (Future):
- Format: .deb, .AppImage
- Distributions: Ubuntu 20.04+, Debian 11+, Fedora 35+
- Architecture: x86_64
- Bundled Node.js: v20.18.1 included

---

**End of Document**
