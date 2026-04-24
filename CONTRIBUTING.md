# Contributing to Open Luigi

## Development Setup

### Prerequisites

- **Node.js 18+** (or [Bun](https://bun.sh))
- **Rust** stable toolchain -- install via [rustup.rs](https://rustup.rs/)
- **Platform-specific tools**:
  - macOS: Xcode Command Line Tools (`xcode-select --install`)
  - Windows: [Visual Studio C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) -- select "Desktop development with C++" workload
  - Linux: See [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)

### Getting Started

```bash
git clone https://github.com/Rugved-Rakebma/open-luigi.git
cd open-luigi
npm install
npm run tauri dev
```

The dev server provides hot reload for frontend changes (instant via Vite) and auto-recompile for Rust backend changes (~10-30s via cargo watch).

## Project Structure

```
open-luigi/
├── src/           # React 18 + TypeScript frontend
├── src-tauri/     # Rust + Tauri 2 backend
├── output-styles/ # LLM output style definitions
└── CLAUDE.md      # AI-context documentation (exists throughout the tree)
```

The `CLAUDE.md` files throughout the repo document each module's architecture and conventions. Read the one closest to whatever you're working on -- they contain important context about design decisions and patterns.

- `src/CLAUDE.md` -- frontend architecture, component organization
- `src-tauri/CLAUDE.md` -- backend architecture, command layer, database

## Terminology: "desk" vs "workspace"

Throughout the codebase, the internal term **"desk"** is used in variable names, function names, database tables, and type definitions. However, all **user-facing text** (UI labels, error messages, documentation) should use **"workspace"** instead.

This is a historical artifact -- the product evolved from "desks" to "workspaces" but a full code refactor was not practical. When contributing:

- **In code**: use `desk` (match existing conventions)
- **In UI strings**: use "workspace"

## Code Style

- **TypeScript**: strict mode enabled. Follow existing patterns in `src/`.
- **Rust**: format with `cargo fmt`. Follow existing patterns in `src-tauri/src/`.
- **CSS**: Tailwind CSS v4 utility classes. No custom CSS unless absolutely necessary.
- **Commits**: [Conventional commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `refactor:`, etc.)

## Testing

Test infrastructure is not yet set up. This is a great area for contribution -- if you're interested in adding a test framework (Vitest recommended), open an issue to discuss.

## Pull Request Process

1. **Branch from `main`**. Never `master`.
2. Keep PRs focused -- one feature or fix per PR.
3. Include tests for new functionality where applicable.
4. If you change module architecture, update the relevant `CLAUDE.md` file(s).
5. Write a clear PR description explaining what changed and why.

### What makes a good PR

- Small, reviewable diffs
- Descriptive commit messages
- No unrelated formatting changes mixed in
- Tests pass locally before pushing

## Reporting Issues

Open a GitHub issue with:
- Steps to reproduce
- Expected vs actual behavior
- Platform and OS version
- Relevant error output or logs

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
