# Windows Build Debug Guide

## Build Environment Information

**Date Created:** 2025-10-02
**Project:** Open Luigi v0.3.6
**Target Platform:** Windows x64 (x86_64-pc-windows-msvc)
**Build System:** Tauri 2.x + Rust + Cargo

---

## System Setup

### Hardware/VM Configuration
- **Environment:** Parallels ARM Windows VM on Apple Silicon Mac
- **Windows Version:** Windows 11 ARM64
- **Rust Toolchain:** stable-x86_64-pc-windows-msvc (cross-compile to x64)

### Installed Prerequisites
1. ✅ **Rust Toolchain** (installed via rustup)
   - Default toolchain: `stable-x86_64-pc-windows-msvc`
   - Target: `x86_64-pc-windows-msvc`

2. ✅ **Visual Studio Build Tools**
   - Workload: "Desktop development with C++"
   - Provides: cl.exe, link.exe, Windows SDK

3. ✅ **Node.js & Package Manager**
   - Node.js v20+ or v24
   - npm (comes with Node.js)
   - Optional: Bun for faster builds

4. ✅ **Tauri CLI**
   - Installed via Cargo: `cargo install tauri-cli`

---

## Issues Encountered & Resolutions

### Issue 1: Missing Tauri CLI Native Module
**Error:**
```
Error: Cannot find module '@tauri-apps/cli-win32-x64-msvc'
```

**Root Cause:**
npm optional dependencies didn't install properly when using `npm run tauri build`

**Solution:**
Use Cargo-based Tauri CLI instead of npm version:
```bash
cargo install tauri-cli
cargo tauri build --target x86_64-pc-windows-msvc
```

---

### Issue 2: Missing C++ Compiler
**Error:**
```
cl is not recognized as internal or external command
```

**Root Cause:**
Visual Studio Build Tools not installed or not in PATH

**Solution:**
1. Download VS Build Tools: https://visualstudio.microsoft.com/visual-cpp-build-tools/
2. Run installer and select "Desktop development with C++" workload
3. Restart terminal after installation

---

### Issue 3: ARM64 Compilation Errors
**Error:**
```
error occurred in cc-rs: failed to find tool "clang": program not found
TARGET = Some(aarch64-pc-windows-msvc)
```

**Root Cause:**
Rust defaulted to ARM64 toolchain, but most Windows users need x64 builds

**Solution:**
Switch to x64 Rust toolchain:
```bash
rustup default stable-x86_64-pc-windows-msvc
rustup target add x86_64-pc-windows-msvc
```

---

### Issue 4: Invalid tauri.conf.json Schema
**Error:**
```
Error `tauri.conf.json` error on `bundle > windows > nsis`:
{"installerIcon":"icons/icon.ico","installMode":"perUser",...}
is not valid under any of the schemas listed in the 'anyOf' keyword
```

**Root Cause:**
Using Tauri v1 configuration syntax in Tauri v2 project

**Invalid (Tauri v1 syntax):**
```json
"nsis": {
  "installerIcon": "icons/icon.ico",  // ❌ Wrong property
  "installMode": "perUser",           // ❌ Wrong value
  "languages": ["en-US"]
}
```

**Valid (Tauri v2 syntax):**
```json
"nsis": {
  "installMode": "currentUser"        // ✅ Correct
}
```

**Solution Applied:**
1. Removed `installerIcon` (handled by top-level `bundle.icon`)
2. Changed `"installMode": "perUser"` → `"installMode": "currentUser"`
3. Removed unnecessary properties

**File Modified:** `src-tauri/tauri.conf.json`

---

### Issue 5: Version Mismatch Between NPM and Cargo
**Error:**
```
Error Found version mismatched Tauri packages:
tauri (v2.6.2) : @tauri-apps/api (v2.8.0)
tauri-plugin-dialog (v2.3.2) : @tauri-apps/plugin-dialog (v2.4.0)
```

**Root Cause:**
Rust crates in `Cargo.toml` didn't match NPM packages in `package.json`

**Solution:**
Updated `src-tauri/Cargo.toml` to match `package.json` versions:

**package.json (NPM versions):**
```json
"@tauri-apps/api": "^2.1.1",
"@tauri-apps/plugin-dialog": "^2.3.3",
"@tauri-apps/plugin-shell": "^2.0.1",
"@tauri-apps/plugin-fs": "^2.4.2"
```

**Cargo.toml (Updated to match):**
```toml
[build-dependencies]
tauri-build = { version = "2.1", features = [] }

[dependencies]
tauri = { version = "2.1", features = [] }
tauri-plugin-shell = "2.0"
tauri-plugin-dialog = "2.3"
tauri-plugin-fs = "2.4"
```

**Files Modified:** `src-tauri/Cargo.toml`

**Critical Step After Editing:**
```bash
cd src-tauri
cargo update    # ← This updates Cargo.lock
cd ..
```

---

## Final Working Build Configuration

### Rust Toolchain
```bash
rustup default stable-x86_64-pc-windows-msvc
rustup target list --installed
# Should show: x86_64-pc-windows-msvc
```

### Version Alignment

| Component | NPM Package | Version | Rust Crate | Version |
|-----------|-------------|---------|------------|---------|
| Core | `@tauri-apps/api` | 2.1.1 | `tauri` | 2.1 |
| Dialog | `@tauri-apps/plugin-dialog` | 2.3.3 | `tauri-plugin-dialog` | 2.3 |
| Shell | `@tauri-apps/plugin-shell` | 2.0.1 | `tauri-plugin-shell` | 2.0 |
| Filesystem | `@tauri-apps/plugin-fs` | 2.4.2 | `tauri-plugin-fs` | 2.4 |

### NSIS Installer Config
```json
{
  "bundle": {
    "windows": {
      "nsis": {
        "installMode": "currentUser"
      }
    }
  }
}
```

---

## Build Instructions (Command Prompt)

### Using Windows Command Prompt (cmd.exe)

**Step 1: Open Command Prompt**
- Press `Win + R`
- Type `cmd` and press Enter
- **DO NOT** use PowerShell or WSL

**Step 2: Navigate to Project**
```cmd
cd C:\Users\YourUser\windows-code\open-luigi
```

**Step 3: Verify Prerequisites**
```cmd
:: Check Rust
rustc --version
cargo --version

:: Check Node.js
node --version
npm --version

:: Check Tauri CLI
cargo tauri --version

:: Check C++ compiler
cl
```

**Expected Output:**
```
rustc 1.83.0 (or similar)
cargo 1.83.0 (or similar)
node v20.x.x or v24.x.x
npm 10.x.x (or similar)
tauri-cli 2.x.x
Microsoft (R) C/C++ Optimizing Compiler Version 19.xx
```

**Step 4: Install Frontend Dependencies**
```cmd
npm install
```

**Step 5: Build the Application**
```cmd
cargo tauri build --target x86_64-pc-windows-msvc
```

**Alternative using npm script:**
```cmd
npm run build
cargo tauri build --target x86_64-pc-windows-msvc
```

---

## Build Process Timeline

**First Build (from scratch):**
- Frontend build: ~30-60 seconds
- Rust compilation: ~5-10 minutes (downloads and compiles all dependencies)
- Installer creation: ~30 seconds
- **Total:** ~6-11 minutes

**Subsequent Builds (incremental):**
- Frontend build: ~30 seconds
- Rust compilation: ~1-2 minutes (only changed files)
- Installer creation: ~30 seconds
- **Total:** ~2-3 minutes

---

## Build Output Locations

### Executables
```
src-tauri\target\x86_64-pc-windows-msvc\release\open-luigi.exe
```

### Installers
```
src-tauri\target\x86_64-pc-windows-msvc\release\bundle\nsis\Open Luigi_0.3.6_x64-setup.exe  (RECOMMENDED)
src-tauri\target\x86_64-pc-windows-msvc\release\bundle\msi\Open Luigi_0.3.6_x64_en-US.msi
```

**Installer Comparison:**

| Feature | NSIS (.exe) | MSI (.msi) |
|---------|-------------|------------|
| **User install (no admin)** | ✅ Yes | ⚠️ May require admin |
| **Modern UI** | ✅ Yes | ⚠️ Basic |
| **File size** | ~150-200 MB | ~150-200 MB |
| **Recommended for** | Direct distribution | Enterprise deployment |

---

## Verification Steps

### Step 1: Verify Build Success
```cmd
dir "src-tauri\target\x86_64-pc-windows-msvc\release\bundle\nsis\*.exe"
```

**Expected output:**
```
Open Luigi_0.3.6_x64-setup.exe
```

### Step 2: Check Installer Size
```cmd
dir "src-tauri\target\x86_64-pc-windows-msvc\release\bundle\nsis\Open Luigi_0.3.6_x64-setup.exe"
```

**Expected:** 150-250 MB (includes bundled Node.js runtime)

### Step 3: Test Installation
1. Copy installer to a clean test directory
2. Run `Open Luigi_0.3.6_x64-setup.exe`
3. Follow installation wizard
4. Verify app launches successfully

### Step 4: Installation Verification Checklist
- [ ] Installer runs without admin privileges
- [ ] Desktop shortcut created
- [ ] Start Menu entry created
- [ ] Application launches successfully
- [ ] OAuth login works
- [ ] Can create workspace
- [ ] Can send chat messages

---

## Common Build Errors & Solutions

### Error: "cargo: command not found"
**Solution:**
```cmd
:: Restart terminal to refresh PATH
:: Or manually add to PATH:
set PATH=%PATH%;%USERPROFILE%\.cargo\bin
```

### Error: "linker link.exe not found"
**Solution:**
```cmd
:: Install Visual Studio Build Tools
:: Download: https://visualstudio.microsoft.com/visual-cpp-build-tools/
:: Select: "Desktop development with C++"
```

### Error: "version mismatch" (still appearing)
**Solution:**
```cmd
cd src-tauri
cargo update
cargo clean
cd ..
cargo tauri build --target x86_64-pc-windows-msvc
```

### Error: "WebView2 not found" during runtime
**Solution:**
WebView2 is pre-installed on Windows 10 1803+ and Windows 11.
For older systems, the NSIS installer includes a bootstrapper.

---

## Development vs Production Builds

### Development Build (Fast, for testing)
```cmd
:: Run in development mode (hot reload)
npm run dev

:: Or with Cargo
cargo tauri dev
```

### Production Build (Optimized, for distribution)
```cmd
:: Full optimized build
cargo tauri build --target x86_64-pc-windows-msvc
```

**Key Differences:**

| Aspect | Development | Production |
|--------|-------------|------------|
| **Compilation time** | ~30 seconds | ~5-10 minutes (first time) |
| **Binary size** | Larger (debug symbols) | Smaller (stripped) |
| **Performance** | Slower | Optimized |
| **Hot reload** | ✅ Yes | ❌ No |
| **Installer** | ❌ Not created | ✅ Created |

---

## Clean Build (If Issues Occur)

Sometimes you need a completely clean build:

```cmd
:: Clean frontend
rmdir /s /q dist
rmdir /s /q node_modules

:: Clean Rust build
cd src-tauri
cargo clean
del Cargo.lock
cd ..

:: Reinstall dependencies
npm install
cd src-tauri
cargo update
cd ..

:: Build fresh
cargo tauri build --target x86_64-pc-windows-msvc
```

---

## Environment Variables Reference

### Required PATH Entries
```
C:\Users\<username>\.cargo\bin       (Rust/Cargo)
C:\Program Files\nodejs              (Node.js/npm)
```

### Rust Environment
```
RUSTUP_HOME=%USERPROFILE%\.rustup
CARGO_HOME=%USERPROFILE%\.cargo
```

### Build Environment
```
CARGO_BUILD_TARGET=x86_64-pc-windows-msvc
```

---

## Troubleshooting Checklist

If build fails, verify:

- [ ] Rust toolchain installed: `rustup --version`
- [ ] Correct toolchain active: `rustup default stable-x86_64-pc-windows-msvc`
- [ ] Target installed: `rustup target list --installed | findstr x86_64-pc-windows-msvc`
- [ ] Visual Studio Build Tools installed
- [ ] C++ compiler works: `cl` (should not error)
- [ ] Node.js installed: `node --version`
- [ ] NPM dependencies installed: `dir node_modules`
- [ ] Tauri versions match: Check `package.json` vs `Cargo.toml`
- [ ] Cargo.lock updated: `cd src-tauri && cargo update`
- [ ] tauri.conf.json valid: Check NSIS config
- [ ] Terminal restarted after installing tools

---

## Success Indicators

Build is successful when you see:

```
    Finished `release` profile [optimized] target(s) in 8m 32s
    Bundling Open Luigi_0.3.6_x64-setup.exe (C:\Users\YourUser\...\bundle\nsis)
    Bundling Open Luigi_0.3.6_x64_en-US.msi (C:\Users\YourUser\...\bundle\msi)
```

**Final installer location:**
```
src-tauri\target\x86_64-pc-windows-msvc\release\bundle\nsis\Open Luigi_0.3.6_x64-setup.exe
```

---

## Next Steps After Successful Build

### 1. Test the Installer
```cmd
:: Copy to test location
copy "src-tauri\target\x86_64-pc-windows-msvc\release\bundle\nsis\Open Luigi_0.3.6_x64-setup.exe" "%USERPROFILE%\Desktop\"

:: Run installer
"%USERPROFILE%\Desktop\Open Luigi_0.3.6_x64-setup.exe"
```

### 2. Code Signing (Production)
For public distribution, you'll need to sign the installer:
```cmd
:: Requires code signing certificate
signtool sign /f your-cert.pfx /p password /t http://timestamp.digicert.com "Open Luigi_0.3.6_x64-setup.exe"
```

### 3. Distribution
- Upload to GitHub Releases
- Host on company servers
- Submit to package managers (Chocolatey, Winget)

---

## Build Automation (CI/CD)

The project includes GitHub Actions workflow (`.github/workflows/build.yml`) that automatically builds Windows installers when you push a version tag:

```cmd
git tag v0.3.6
git push origin v0.3.6
```

This creates a draft release with installers for both macOS and Windows.

---

## Additional Resources

### Documentation
- Tauri v2 Docs: https://v2.tauri.app/
- Rust Installation: https://rustup.rs/
- VS Build Tools: https://visualstudio.microsoft.com/visual-cpp-build-tools/

### Project Documentation
- Root CLAUDE.md: Project overview and architecture
- src-tauri/CLAUDE.md: Rust backend details
- src/CLAUDE.md: React frontend architecture
- README.md: Development instructions

### Getting Help
- Check this debug guide first
- Review recent git commits for changes
- Check GitHub Issues for similar problems
- Consult team via Slack #open-luigi

---

## Build Log Template

When reporting build issues, include:

```
**Environment:**
- OS: Windows 11 ARM64
- Rust: [output of `rustc --version`]
- Cargo: [output of `cargo --version`]
- Node: [output of `node --version`]
- Tauri CLI: [output of `cargo tauri --version`]

**Build Command:**
cargo tauri build --target x86_64-pc-windows-msvc

**Error Message:**
[Paste full error here]

**Versions:**
- package.json @tauri-apps/api: [version]
- Cargo.toml tauri: [version]

**Steps Tried:**
1. cargo clean
2. cargo update
3. [Other steps]
```

---

**Last Updated:** 2025-10-02
**Status:** ✅ Build Working
**Next Action:** Test installer on clean Windows machine
