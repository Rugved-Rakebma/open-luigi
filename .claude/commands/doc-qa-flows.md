# /doc-qa-flows

Generate comprehensive QA Flow Guide documentation for the codebase, producing both a detailed technical version and a simplified end-user version.

## Purpose

Create systematic testing documentation that covers all user-facing flows with:
- Clear prerequisites and step-by-step instructions
- Dual-level behavior descriptions (user-facing + technical)
- Comprehensive edge case coverage
- Testable success criteria
- Technical deep-dives for developers
- Simplified version for end-user testers

## Usage

```
/doc-qa-flows [options]
```

## Options

- `--feature-areas <list>` - Comma-separated feature areas to document (optional - will auto-discover if not provided)
- `--output-dir <path>` - Output directory for documentation (default: `docs/qa/`)
- `--simplified-only` - Generate only simplified version, skip detailed version (default: false)

**Note**: The following are automatically detected from your codebase:
- **App name**: Read from `CLAUDE.md` or `package.json` `name` field
- **Version**: Read from `package.json` `version` field or `tauri.conf.json`
- **Code validation**: Always enabled - reads relevant source files to ensure technical accuracy

## Process Overview

### Phase 1: Discovery & Planning (10-15 minutes)

1. **Auto-detect project metadata**:
   - Read `package.json` or `tauri.conf.json` for app name and version
   - Read `CLAUDE.md` for app name if not found in package files
   - Determine output directory (use `--output-dir` if specified, else `docs/qa/`)
   - Ensure output directory exists (create if needed)

2. **Read project documentation**:
   - Read CLAUDE.md files (root and subdirectories)
   - Read README and architecture documentation
   - Understand app structure and feature areas

3. **Identify feature areas**:
   - If `--feature-areas` provided, use that list
   - Otherwise, auto-discover from documentation and code structure
   - Focus on user-facing features, not code organization

4. **Map features to code**:
   - Identify relevant source files for each feature area
   - Note key commands, components, database tables
   - Plan which files to read for technical accuracy

5. **Present plan to user**:
   - Show detected app name and version
   - Show proposed feature areas and section structure
   - Get approval before proceeding

### Phase 2: Section Creation (Per Section, 15-30 minutes each)

For each feature area:
1. **Launch subagent** with detailed instructions and examples
2. **Subagent reads code** (always enabled):
   - Reads relevant source files for technical accuracy
   - References actual commands, components, database tables
   - Verifies console log patterns and error messages
3. **Subagent creates flows** following strict format requirements
4. **Validate subagent output** for:
   - Format consistency (all required sections present)
   - Technical accuracy (commands/components exist in codebase)
   - Content completeness (edge cases, criteria)
   - Language quality (Simple vs Detailed distinction)
5. **Insert validated section** into document
6. **Report completion** before moving to next section

### Phase 3: Simplified Version Creation (20-30 minutes)

1. Launch subagent to create -SIMP.md version
2. Strip technical details, keep user-facing content only
3. Convert success criteria to checkboxes with [CRITICAL] markers
4. Filter edge cases to common/important scenarios only (30-50%)
5. Simplify all language to user-friendly terms
6. Add tester-friendly header and usage instructions

## Required Document Structure

### Naming Convention

**Full Version**: `{app-name}-v{version}-user-flows-qa.md`
- Example: `sidekick-v0.4.0-user-flows-qa.md`

**Simplified Version**: `{app-name}-v{version}-user-flows-qa-SIMP.md`
- Example: `sidekick-v0.4.0-user-flows-qa-SIMP.md`

Where:
- `{app-name}` = lowercase app name (e.g., "sidekick")
- `{version}` = version number (e.g., "0.4.0")

### Full Version Structure

Each flow MUST contain these sections **in this exact order**:

#### 1. Prerequisites
- What must be true before starting
- Required setup, accounts, configuration
- Keep simple and actionable
- Use bullet list format

#### 2. Steps
- Numbered, sequential actions
- Observable outcomes after each step
- Use "Observe:" prefix for verification points
- Clear enough for non-expert to follow

#### 3. Expected Behavior (Simple)
- What user sees on screen
- Plain language, **zero technical jargon**
- No component names, command names, or implementation details
- Focus on: UI feedback, messages, visual changes, button states
- Bullet list format

#### 4. Expected Behavior (Detailed)
- Technical implementation details
- Command names (e.g., Tauri commands, API calls, database queries)
- Component references (e.g., `MainLayout`, `AuthContext`, `useMessageStream`)
- Database operations (e.g., `INSERT INTO users...`, table joins)
- Console log patterns (e.g., " User authenticated: {id}")
- State management details (context updates, local state)
- Backend processing steps
- Bullet list format with technical depth

#### 5. Edge Cases
- Bullet list with **Bold scenario name**: Description
- Format: `- **Scenario description**: User action\n  - Expected: System response`
- Include: User errors, network failures, invalid inputs, state conflicts
- Include: Boundary conditions, race conditions, security scenarios
- 5-10+ edge cases per flow minimum

#### 6. Success Criteria
- Bullet list of testable conditions
- Clear pass/fail determination
- Observable outcomes only
- No ambiguous language
- Distinguish must-have from nice-to-have

#### 7. Developer Notes (After all flows in section)
- Technical deep-dives on architecture
- Code examples with proper formatting
- Database schemas with SQL
- Integration patterns and workflows
- Security considerations
- Performance implications
- 5-8 topics per section minimum

### Format Template

```markdown
## 1. Feature Area [CRITICAL]

### 1.1 Specific Flow Name

**Prerequisites**:
- Prerequisite 1
- Prerequisite 2

**Steps**:
1. Action 1
2. Action 2
3. Observe: Expected outcome
4. Action 3

**Expected Behavior (Simple)**:
- User-visible feedback 1
- User-visible feedback 2
- UI changes and messages

**Expected Behavior (Detailed)**:
- Frontend calls `command_name(params)` Tauri command
- Backend performs database operation: INSERT INTO table...
- ComponentName updates state via context
- Console shows: " Operation completed: {id}"

**Edge Cases**:
- **Invalid input scenario**: User enters invalid data
  - Expected: Error message displayed, operation blocked
- **Network failure**: Connection lost during operation
  - Expected: Retry mechanism triggered, user notified

**Success Criteria**:
- Operation completes successfully
- Data persists across sessions
- No error messages shown
- User can proceed to next step

---

### 1.2 Next Flow

[Same format...]

---

## Developer Notes

### Technical Topic 1

**Architecture Overview**:
[Detailed explanation with code references]

**Implementation Details**:
```typescript
// Code example
```

**Database Schema**:
```sql
CREATE TABLE example (...);
```

### Technical Topic 2

[Additional technical deep-dive...]

---

**Section 1 Complete**

Total user-testable flows: X
Developer notes: Y topics
Edge cases: Z+

---
```

### Simplified Version Structure

Include ONLY these sections:

1. **Prerequisites** � Exact copy from full version
2. **Steps** � Exact copy from full version
3. **Expected Behavior (Simple)** � Exact copy (no Detailed section!)
4. **Edge Cases** � **Filtered to 30-50%** (common/important only)
5. **Success Criteria** � **Converted to checkboxes with [CRITICAL] markers**

REMOVE entirely:
- L Expected Behavior (Detailed)
- L Developer Notes sections
- L All technical jargon, component names, command names

### Simplified Format Template

```markdown
## 1. Feature Area [CRITICAL]

### 1.1 Specific Flow Name

**Prerequisites**:
- Prerequisite 1
- Prerequisite 2

**Steps**:
1. Action 1
2. Action 2
3. Observe: Expected outcome

**Expected Behavior (Simple)**:
- User-visible feedback 1
- User-visible feedback 2
- UI changes and messages

**Edge Cases**:
- **Common scenario**: User action
  - Expected: System response
- **Network failure**: Connection lost
  - Expected: Error shown, user can retry

**Success Criteria**:
- [ ] **[CRITICAL]** Operation completes successfully
- [ ] **[CRITICAL]** Data persists across sessions
- [ ] **[CRITICAL]** No error messages shown
- [ ] User can proceed to next step

---
```

### Document Headers

**Full Version Header**:
```markdown
# QA Flow Guide - {AppName} v{Version}

**Purpose**: Verify all user flows work correctly. Use this guide to systematically test the application.

**For AI-Guided Testing**: Provide this document to your AI assistant to guide you through each flow step-by-step.

---
```

**Simplified Version Header**:
```markdown
# QA Flow Guide - {AppName} v{Version} (Simplified)

**For Testers**: This is the simplified testing guide for end-user acceptance testing. Use the checkboxes to track your testing progress. Focus on **[CRITICAL]** items first - these must work for the application to be production-ready.

**Purpose**: Verify all user-facing features work correctly with the production build.

---
```

## Content Guidelines

### Writing Simple vs Detailed Behavior

**Simple (User-Facing) - Examples**:
-  "After clicking 'Connect', the status indicator turns green"
-  "A success message appears: 'Server connected successfully'"
-  "The button label changes to show 'Disconnect'"
-  "Loading spinner appears while processing"
- L "MCPServerContext updates connectionState to 'connected'" (too technical)
- L "Backend calls discover_server_capabilities(server_id)" (implementation detail)

**Detailed (Technical) - Examples**:
-  "Frontend calls `connect_mcp_server(server_id)` Tauri command"
-  "Backend spawns child process with `tokio::process::Command`"
-  "Console shows: '= Connecting MCP server: {name}'"
-  "Database updated: `UPDATE mcp_servers SET status = 'connected' WHERE id = ?`"
-  "`MCPServerContext` re-renders all subscribed components"

### Edge Case Selection

**Include in Full Version**:
- User errors (wrong password, invalid email, typos in forms)
- Network failures (connection lost, timeout, slow response, no internet)
- Invalid inputs (empty required fields, wrong format, exceeds limits)
- State conflicts (already logged in, duplicate name, concurrent operations)
- Resource issues (file not found, disk full, insufficient permissions)
- Security scenarios (expired tokens, unauthorized access, XSS attempts)
- Boundary conditions (max length strings, zero values, negative numbers)
- Race conditions (rapid clicking, concurrent requests, state updates)

**Include in Simplified Version** (30-50% of full):
-  Common user errors (wrong password, invalid email)
-  Expected failures (network failure, cancel operation)
-  Important boundaries (missing required data, invalid format)

**Exclude from Simplified Version**:
- L Technical edge cases (database constraints, JSON parsing errors)
- L Developer scenarios (race conditions, process crashes, memory leaks)
- L Rare occurrences (corrupted installations, port conflicts, OS-specific bugs)

### Critical Criteria Marking

Mark as **[CRITICAL]** if the criterion meets ANY of these conditions:

**Core Functionality**:
-  Login/authentication succeeds
-  Data saves to database
-  Messages send successfully
-  Files upload/download correctly

**Data Integrity**:
-  No data loss (conversations persist, settings saved)
-  Data consistency (no corruption, proper validation)
-  Proper error handling (transactions rollback on failure)

**Security**:
-  Tokens stored securely
-  Encryption applied correctly
-  Access control enforced
-  No credential leakage

**User Experience**:
-  User can proceed to next step
-  App remains responsive (no freezing)
-  Critical errors shown to user
-  No crashes or unexpected exits

Do NOT mark as [CRITICAL]:
- L UI polish (exact animation timing, specific wording, icon size)
- L Non-blocking errors (warning messages, info tooltips, suggestions)
- L Optional features (keyboard shortcuts, advanced settings, customization)
- L Cosmetic issues (color accuracy, spacing, font choices)

## Subagent Instructions

### For Section Creation

```markdown
You are creating Section X: [Feature Area] for the QA Flow Guide.

## Context

**Application**: {app_name}
**Feature Area**: {feature_description}
**Architecture**: {brief_architecture_overview}

## Your Task

Create {X}-{Y} flows covering these scenarios:
- Scenario 1
- Scenario 2
- Scenario 3

## Required Format

Each flow MUST have these sections in exact order:

1. **Prerequisites**: What must be true before starting
2. **Steps**: Numbered sequential actions with observable outcomes
3. **Expected Behavior (Simple)**: User-visible only, zero jargon
4. **Expected Behavior (Detailed)**: Full technical stack (commands, components, database, logs)
5. **Edge Cases**: 5-10+ scenarios with bold names and expected responses
6. **Success Criteria**: Clear, testable, observable conditions

After all flows, add **Developer Notes** section with 5-8 technical topics.

## Technical References

**Commands to reference**:
- `command_name_1(param1, param2)`
- `command_name_2(param1)`

**Components to reference**:
- `ComponentName1` - Purpose
- `ComponentName2` - Purpose

**Database tables**:
- `table_name` - Schema description

**Console log patterns**:
- " Success message: {details}"
- "� Warning message: {details}"
- "L Error message: {details}"

## Code to Reference

Read these files for technical accuracy:
- {file_path_1}
- {file_path_2}
- {file_path_3}

## Example Flow

{Paste 1-2 complete example flows from existing sections as reference}

## Quality Standards

1. **Simple behavior** = User-visible only, zero jargon, what they see on screen
2. **Detailed behavior** = Full technical stack: commands, components, database, console logs
3. **Edge cases** = 5-10 per flow minimum, cover errors and boundaries
4. **Success criteria** = Clear, testable, observable outcomes
5. **Developer notes** = Architecture explanations, code examples, schemas

## Deliverable

Return ONLY the complete Section X content in markdown format, ready to insert into document.

Start with: `## X. Feature Area [CRITICAL]`
End with: `**Section X Complete**` summary block
```

### For Simplified Version Creation

```markdown
You are creating the simplified version of the QA Flow Guide for end-user testers.

## Source Document

Read: {path_to_full_version}

## Output Document

Create: {path_to_simplified_version}

## Transformation Rules

### 1. KEEP (Exact Copy)
- Prerequisites section
- Steps section
- Expected Behavior (Simple) section

### 2. FILTER (30-50%)
- Edge Cases section
  - Keep: Common user errors, network failures, invalid inputs
  - Remove: Technical scenarios, race conditions, implementation details
  - Aim for 30-50% of original edge cases

### 3. CONVERT (Format Change)
- Success Criteria section
  - From: `- Criterion`
  - To: `- [ ] **[CRITICAL]** Criterion` (if critical)
  - To: `- [ ] Criterion` (if not critical)

### 4. REMOVE (Delete Entirely)
- Expected Behavior (Detailed) section - delete completely
- Developer Notes sections - delete completely

### 5. SIMPLIFY (Language)
- Remove: Component names (`MainLayout` � "the interface")
- Remove: Command names (`execute_command()` � "the operation completes")
- Remove: Database operations (no SQL or table references)
- Keep: User-visible behavior, UI feedback, error messages

## What Makes a Criterion [CRITICAL]

Mark **[CRITICAL]** if:
- Core functionality must work (login, save, send, upload)
- No data loss (persist, save, store)
- Security works (encrypt, validate, authenticate)
- User can proceed (no blocking errors)
- No crashes (stable, responsive)

Do NOT mark critical:
- UI polish (animations, exact wording)
- Non-blocking errors (warnings, info messages)
- Optional features (shortcuts, advanced settings)

## Document Header

Add this header at the top:

```
# QA Flow Guide - {AppName} v{Version} (Simplified)

**For Testers**: This is the simplified testing guide for end-user acceptance testing. Use the checkboxes to track your testing progress. Focus on **[CRITICAL]** items first - these must work for the application to be production-ready.

**Purpose**: Verify all user-facing features work correctly with the production build.

---
```

## Document Footer

Add this section at the end:

```
## Testing Summary

**Total Sections**: X (all CRITICAL)
**Total Flows**: Y user-testable flows
**Total Critical Criteria**: Z [CRITICAL] checkboxes
**Total Edge Cases**: N common/important scenarios

---

## How to Use This Guide

1. **Start with [CRITICAL] items**: These are marked with **[CRITICAL]** in the Success Criteria. These must work for production release.

2. **Use checkboxes to track progress**: Check off each success criterion as you verify it works.

3. **Test edge cases**: These are common scenarios users will encounter. Make sure they're handled gracefully.

4. **Document failures**: If something doesn't work, note:
   - Which flow/step failed
   - What you expected to happen
   - What actually happened
   - Error messages (if any)
   - Screenshots (if helpful)

5. **Test on production build**: Always test with the actual build you'll ship to users, not a development build.

6. **Test clean install**: At least once, test on a machine that has never had the app installed before.

---
```

## Quality Standards

- Accessible to non-technical testers receiving production builds
- Complete testing coverage of all user-facing features
- Clear, actionable, testable success criteria
- Professional and production-ready documentation

## Deliverable

Create the complete simplified document and save to: {output_path}

Return a message confirming file creation and summarizing changes (flows, critical criteria, edge cases filtered).
```

## Validation Checklist

After each subagent completes a section, validate:

### Format Consistency
- [ ] All required sections present in correct order
- [ ] Prerequisites are clear and actionable
- [ ] Steps are numbered and sequential
- [ ] Simple behavior has zero technical jargon
- [ ] Detailed behavior includes commands, components, logs, database operations
- [ ] Edge cases use bold scenario format with expected responses
- [ ] Success criteria are testable and observable
- [ ] Developer notes have technical depth with code examples

### Technical Accuracy
- [ ] Commands/functions referenced actually exist in codebase
- [ ] Component names match actual component files
- [ ] Database operations match actual schema
- [ ] Console log patterns match actual logging code
- [ ] Flow sequence matches actual user experience
- [ ] Edge cases reflect real error handling in code

### Content Quality
- [ ] Flows cover both happy path and error scenarios
- [ ] Prerequisites are complete and realistic
- [ ] Steps clear enough for non-expert to follow
- [ ] Simple behavior describes what user sees on screen
- [ ] Detailed behavior explains what system does internally
- [ ] Edge cases include common and important scenarios (5-10+ per flow)
- [ ] Success criteria distinguish must-have from nice-to-have
- [ ] Developer notes provide architecture context and examples

### Completeness
- [ ] All major user flows documented
- [ ] Edge cases cover error scenarios comprehensively
- [ ] Success criteria enable clear pass/fail testing
- [ ] Developer notes explain technical decisions
- [ ] Section summary includes accurate counts

## Example Output Structure

```
docs/qa/
   sidekick-v0.4.0-user-flows-qa.md                               # Full technical version
      Section 1: Auth & Session [CRITICAL] (7 flows)
      Section 2: Help Desk [CRITICAL] (5 flows)
      Section 3: Workspace Management [CRITICAL] (8 flows)
      Section 4: Conversation Foundations [CRITICAL] (8 flows)
      Section 5: MCP Server Management [CRITICAL] (8 flows)
      Section 6: Settings & Configuration [CRITICAL] (5 flows)
      Section 7: File & Resource Management [CRITICAL] (6 flows)

   Total: 47 flows, 145+ edge cases, 35+ developer note topics

   sidekick-v0.4.0-user-flows-qa-SIMP.md                    # Simplified end-user version
       Section 1: Auth & Session [CRITICAL] (7 flows)
       Section 2: Help Desk [CRITICAL] (5 flows)
       Section 3: Workspace Management [CRITICAL] (8 flows)
       Section 4: Conversation Foundations [CRITICAL] (8 flows)
       Section 5: MCP Server Management [CRITICAL] (8 flows)
       Section 6: Settings & Configuration [CRITICAL] (5 flows)
       Section 7: File & Resource Management [CRITICAL] (6 flows)

    Total: 47 flows, 89 [CRITICAL] checkboxes, 99 edge cases
```

## Success Criteria for Command

The `/doc-qa-flows` command should produce:

- [ ] **[CRITICAL]** Both detailed and simplified versions created
- [ ] **[CRITICAL]** All feature areas documented with comprehensive flows
- [ ] **[CRITICAL]** Format consistency across all sections
- [ ] **[CRITICAL]** Technical accuracy verified against codebase
- [ ] **[CRITICAL]** Simplified version ready for end-user distribution
- [ ] Section summaries with accurate counts at end of each section
- [ ] Clear distinction between Simple and Detailed behaviors
- [ ] Comprehensive edge case coverage (5-10+ per flow)
- [ ] Developer notes with technical depth and code examples
- [ ] Checkbox format with [CRITICAL] markers in simplified version
- [ ] Testing summary with total counts at end of simplified version
- [ ] "How to Use This Guide" section in simplified version

## Estimated Time

- **Small app** (3-4 feature areas): 2-3 hours
- **Medium app** (5-7 feature areas): 4-6 hours
- **Large app** (8-10 feature areas): 6-8 hours

Time includes: discovery, section creation, validation, and simplified version generation.

## Notes

- Always validate subagent output before inserting into document
- Use existing sections as examples for new sections
- Read actual code files to ensure technical accuracy
- Filter simplified edge cases to 30-50% (keep common/important only)
- Mark 40-60% of success criteria as [CRITICAL] in simplified version
- Section-by-section approach with validation prevents context overload
- Two-document strategy serves both technical QA and end-user testing needs


**File naming pattern**: `{app-name}-v{version}-user-flows-qa.md` and `{app-name}-v{version}-user-flows-qa-SIMP.md`
- App name is converted to lowercase (e.g., "Sidekick" → "sidekick")
- Version includes "v" prefix (e.g., "v0.4.0")
