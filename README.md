# Open Luigi

> **Open-source AI workstation platform** -- Isolated, tool-rich workspaces powered by MCP servers and multi-provider LLM support.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Tauri](https://img.shields.io/badge/Tauri-2.0-orange)](https://tauri.app)
[![Rust](https://img.shields.io/badge/Rust-stable-b7410e)](https://www.rust-lang.org)
[![React](https://img.shields.io/badge/React-18-61dafb)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6)](https://www.typescriptlang.org)

<!-- Screenshot: replace with actual app screenshot showing a workspace with MCP tools active -->
<!-- ![Open Luigi Screenshot](docs/screenshot.png) -->

## What is Open Luigi?

Open Luigi is a desktop application that organizes AI work into **workspaces** -- isolated environments where each workspace has its own conversations, MCP server connections, system prompt, and context. Instead of one chat window for everything, you get purpose-built workstations for different kinds of work.

**Think of it as browser profiles for AI.** Your research workspace has web scraping and search tools. Your development workspace has code analysis tools. They don't interfere with each other, and switching between them is instant.

## Why Open Luigi?

|  | Open Luigi | Claude Desktop | ChatGPT Desktop |
|--|-----------|----------------|-----------------|
| **Workspaces** | Isolated environments with separate tools, conversations, and AI behavior | Single context | Folders only |
| **MCP servers per workspace** | Multiple simultaneous servers with automatic tool routing | One server | None |
| **LLM providers** | Claude + Gemini + OpenAI -- switch without losing your setup | Claude only | GPT only |
| **MCP server setup** | Node.js bundled in the app -- servers install and run with zero terminal work | Manual `npx` config via JSON | N/A |
| **Data storage** | 100% local SQLite, encrypted credential vault, no accounts, no telemetry | Cloud sync | Cloud required |
| **Built with** | Rust + Tauri 2 (not Electron) | Electron | Electron |
| **Source** | MIT open source | Proprietary | Proprietary |

## Features

### Workspaces
- **Isolated environments** -- each workspace maintains its own conversations, MCP servers, system prompt, and configuration
- **AI-powered setup** -- connect an MCP server and Magic Operations auto-generates your workspace name, description, system prompt, and workflow starters
- **Help Desk workspace** -- built-in workspace with documentation and guided help, created automatically on first launch
- **Gesture navigation** -- two-finger swipe between workspaces on trackpad
- **Flexible categories** -- Personal, Work, Research, Development, or create your own

### MCP Integration
- **Multi-server per workspace** -- connect Browserbase, Firecrawl, Perplexity, Sequential Thinking, and more simultaneously
- **Two transport types** -- stdio for npm packages, HTTP-streamable for cloud servers with auth headers
- **Server browser** -- pre-configured templates for popular MCP servers with guided credential setup
- **Auto-connect** -- servers reconnect automatically when you switch workspaces
- **Bundled Node.js** -- MCP servers that are npm packages just work. No `node`, `npm`, or `npx` installation required.

### Chat
- **Real-time streaming** with multi-round tool execution (up to 15 rounds per interaction)
- **Live tool visibility** -- see each tool call's parameters, execution time, and results as they happen
- **Cancellation** -- stop in-progress interactions cleanly, including running tool calls
- **Prompt templates** -- create reusable prompts with `{variable}` syntax and slash-command access
- **Workflow extraction** -- convert any conversation into a reusable prompt template with one click
- **File attachments** -- drag and drop files into chat with inline preview

### Security
- **Credential vault** -- AES-256-GCM encrypted storage for API keys and MCP server credentials
- **Machine-bound encryption** -- vault key derived from machine ID via PBKDF2 (100k iterations)
- **No hardcoded secrets** -- users configure their own API keys via the Settings UI
- **No telemetry** -- zero analytics, zero tracking, zero data collection
- **Local-only auth** -- no accounts, no cloud, no sign-in. App creates a local session on first launch.

### File Preview
- **Multi-format viewer** -- images (with zoom/rotation), PDFs, markdown, JSON tree viewer, CSV/TSV tables with statistics
- **Google Drive import** -- attach Drive files to conversations via MCP
- **Resource tracking** -- files referenced in conversations are tracked for reuse

## Quick Start

### Prerequisites

- **Node.js 18+** (or [Bun](https://bun.sh)) -- for frontend build tooling only
- **Rust** stable toolchain -- install via [rustup.rs](https://rustup.rs/)
- **Platform tools**:
  - macOS: `xcode-select --install`
  - Windows: [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (select "Desktop development with C++")
  - Linux: see [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)

### Run

```bash
git clone https://github.com/Rugved-Rakebma/open-luigi.git
cd open-luigi
npm install
npm run tauri dev
```

On first launch you'll be prompted to add an LLM API key (Anthropic, Google, or OpenAI), then create your first workspace.

### Build

```bash
npm run tauri build          # Production build for current platform
npm run build:mac            # macOS .dmg
```

## Architecture

```
open-luigi/
├── src/                     # React 18 + TypeScript frontend
│   ├── components/          # UI components (chat, workspace, MCP, settings)
│   ├── contexts/            # React contexts (auth, desk, MCP, theme, error)
│   ├── hooks/               # Custom hooks (message stream, gestures, MCP)
│   └── lib/                 # API client, utilities, type definitions
├── src-tauri/               # Rust + Tauri 2 backend
│   ├── src/commands/        # Tauri IPC command handlers
│   ├── src/llm/             # Multi-provider LLM integration
│   ├── src/mcp/             # MCP registry, client, transport
│   ├── src/magic/           # AI-powered workspace operations
│   ├── src/vault/           # AES-256-GCM credential encryption
│   └── src/db/              # SQLite schema and migrations
├── data/                    # MCP server template definitions
└── output-styles/           # LLM output format guides
```

**Key technologies**: React 18, TypeScript, Tailwind CSS v4, Rust, Tauri 2, SQLite, [rmcp](https://github.com/anthropics/rmcp) (MCP SDK)

The `CLAUDE.md` files throughout the repo document each module's architecture, conventions, and design decisions. Start with the one closest to whatever you're working on.

## Development

```bash
npm run tauri dev            # Dev server with hot reload (frontend instant, Rust ~10-30s)
npm run dev:clean            # Clean rebuild from scratch
npm run tauri build          # Production build
```

- **Frontend changes** auto-reload instantly via Vite
- **Backend changes** auto-recompile via cargo watch
- Keep `npm run tauri dev` running while developing

## Roadmap

### Next Up
- **Local LLM support** -- Ollama, llama.cpp, and LM Studio integration for a fully offline, zero-cloud AI workstation
- **Workspace templates** -- one-click import of pre-built configurations (Data Analyst, Researcher, Developer, etc.)
- **Workspace sharing** -- export a workspace as a `.luigi` file (MCP servers, system prompt, workflow starters, prompt templates) and share it with others
- **Linux packages** -- `.deb` and `.AppImage` builds
- **MCP server marketplace** -- community-contributed server registry built into the app

### On the Horizon
- **Persistent workspace memory** -- local RAG with embeddings so each workspace remembers context across conversations
- **Multi-model conversations** -- switch LLM providers per-message (Claude for reasoning, Gemini for its 2M context window) within the same conversation
- **Workflow automation** -- chain tool executions into repeatable sequences with scheduling
- **Multi-agent workspaces** -- multiple AI agents with different roles collaborating within a single workspace
- **Workspace-as-code** -- define workspaces in YAML, version control them in git, share them like Dockerfiles
- **Plugin system** -- community-built extensions for custom UI components, output renderers, and workspace behaviors

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, code style, terminology conventions, and PR guidelines.

## License

MIT -- see [LICENSE](LICENSE)
