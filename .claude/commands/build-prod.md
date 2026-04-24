# Create Production Build

Create a production build of Open Luigi for macOS with Developer ID signing.

## Process

### Step 1: Ask for User Preference

Ask the user: **"Do you want to notarize this build? (yes/no)"**

Provide this context:
- **Choose "no"** for:
  - Local testing
  - Internal development builds
  - Quick iteration (saves 5-10 minutes)
  - ⚠️ Recipients will see security warning

- **Choose "yes"** for:
  - Distribution to users
  - Public releases
  - Professional deployment
  - ✅ No security warnings

### Step 2: Handle Response

**If user chooses "no"**:
- Proceed to execute the build using a SUB-AGENT
- Task: "Run production build without notarization"
- Command: `bun run build:mac`
- Rename the DMG to standardized format: `Open-Luigi-[version].dmg`
- Report DMG location and signing status when complete

**If user chooses "yes"**:
- Proceed to execute the build and START notarization using a SUB-AGENT
- Task: "Build and submit for notarization (without waiting)"
- The sub-agent should:
  1. Run: `bun run tauri build --target aarch64-apple-darwin`
  2. Find the generated DMG
  3. Rename the DMG to standardized format: `Open-Luigi-[version].dmg`
  4. Submit for notarization: `xcrun notarytool submit [DMG_PATH] --keychain-profile "notarytool-profile"`
  5. Verify submission started successfully
  6. Report the submission ID
  7. DO NOT wait for completion

- After submission is confirmed, provide this message with the submission ID:

```
✅ Build complete and notarization started!
📋 Submission ID: [SUBMISSION_ID]

The notarization is now processing on Apple's servers (5-10 minutes).
To complete the process, run this command in another terminal:

bun run notarize:wait [SUBMISSION_ID]

Or without the submission ID (uses latest):
bun run notarize:wait

This will:
1. Poll Apple's servers every 10 seconds for status updates
2. Automatically staple the ticket when approved
3. Verify the final notarized package

You can run this immediately - it will wait for notarization to finish.
```

## Manual Steps

### 1. Clean Build (Optional)
```bash
rm -rf src-tauri/target/release/bundle
```

### 2. Build and Sign
```bash
bun run tauri build
```

The build automatically uses the signing identity from `tauri.conf.json`:
- Developer ID Application: Rugved Ambekar (DQ56RFV45N)

### 3. Notarize the DMG
After build completes, notarize for distribution without warnings:

```bash
# Find the DMG
DMG_PATH=$(find src-tauri/target/*/release/bundle/dmg -name "*.dmg" | head -n1)

# Submit for notarization
xcrun notarytool submit "$DMG_PATH" --keychain-profile "notarytool-profile" --wait

# Staple the ticket
xcrun stapler staple "$DMG_PATH"

# Verify
spctl -a -vv -t install "$DMG_PATH"
```

### 4. Rename DMG to Standard Format
After build completes, rename to standardized format:

```bash
# Get the version from tauri.conf.json
VERSION=$(grep '"version"' src-tauri/tauri.conf.json | cut -d'"' -f4)

# Find the generated DMG
OLD_DMG=$(find src-tauri/target/*/release/bundle/dmg -name "*.dmg" | head -n1)

# Create new standardized name
NEW_DMG="src-tauri/target/Open-Luigi-${VERSION}.dmg"

# Rename the file
mv "$OLD_DMG" "$NEW_DMG"

echo "Renamed DMG to: $(basename $NEW_DMG)"
```

### 5. Report Results
Provide a summary including:
- Build success/failure status
- DMG file location with new standardized name: `Open-Luigi-[version].dmg`
- DMG file size
- Signing verification
- Notarization status (if applicable)
- Final DMG ready for distribution

## Distribution Notes

### Notarized Build (Current Setup)
- ✅ Properly signed with Developer ID
- ✅ Notarized by Apple
- ✅ No warnings on first run
- ✅ Ready for distribution

### Without Notarization
- Apps are signed but users see warning on first run
- To bypass: Right-click and select "Open"

### Ad-hoc Signing (Development Only)
```bash
APPLE_SIGNING_IDENTITY="-" TAURI_SIGNING_IDENTITY="-" bun run tauri build
```

## Credentials Setup
Notarization credentials are stored in Keychain as "notarytool-profile".
See `docs/apple-mac-signing-prod.md` for complete setup instructions.