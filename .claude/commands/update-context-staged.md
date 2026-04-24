# Update Context Documentation

## Description
Analyzes all staged changes and current codebase state to identify CLAUDE.md files that need updates. Generates a comprehensive report with priority levels and scope assessment to synchronize documentation with code reality.

## Important Notes
- **STAGED FILES ONLY**: This command analyzes git staged files, not working directory changes
- **NO CODE IN DOCS**: CLAUDE.md files should contain references, patterns, and architecture - never implementation code

## Command Prompt

Please analyze the current staged changes to generate a comprehensive CLAUDE.md documentation update report. I need to see the report and validate it before you start making any changes.

### **⚠️ CRITICAL: Read First, Analyze Second**

**DO NOT** make assumptions about what documentation exists or what changes were made. You MUST:
1. First run `git diff --staged` to see the ACTUAL changes (not just file names)
2. Then READ the existing CLAUDE.md files completely
3. Only then analyze what updates are needed

**Common Pitfalls to Avoid:**
- ❌ Assuming new files need full documentation (they may already be documented)
- ❌ Assuming major changes based on file names alone
- ❌ Using sub-agents that don't read files first
- ❌ Reporting "missing" documentation without checking if it exists

### **Analysis Requirements & Instructions:**

**STEP 1: Analyze Staged Changes**
```bash
# First, examine the actual changes (not just file names)
git diff --staged --stat  # Overview of changes
git diff --staged         # Full diff to understand scope of changes
```

**STEP 2: Identify Affected Directories**
```bash
git diff --staged --name-only | xargs -I {} dirname {} | sort -u
```

**STEP 3: For Each Directory with Staged Changes:**

1. **Read Existing Documentation First**
   - Check if CLAUDE.md exists in the directory
   - If it exists, read it COMPLETELY before any analysis
   
2. **Analyze the Actual Changes**
   ```bash
   # View the specific changes for files in this directory
   git diff --staged <directory>/*
   ```
   - Focus on WHAT changed, not just that files changed
   - Differentiate between minor updates vs architectural changes

3. **Categorize Updates Needed**
   - **No Update Needed**: Changes already covered or minor implementation details
   - **Minor Update**: Add 1-5 lines for new fields/methods  
   - **Moderate Update**: Add new sections or significant revisions
   - **Major Update**: Architectural changes or new subsystems

**STEP 4: Generate Efficient Report**

For each directory with updates needed, report:

1. **Directory**: `path/to/directory`
2. **Current CLAUDE.md Status**: Exists/Missing, Last documented features
3. **Staged Changes Summary**: Brief description of actual changes
4. **Update Category**: None/Minor/Moderate/Major
5. **Specific Updates Needed**: Bullet list of exactly what to add/change


**STEP 5: Efficient Analysis Strategy**

**When to use sub-agents:**
- Only when you have 5+ directories to analyze
- When directories have complex, interconnected changes
- When you need parallel analysis for performance

**When to analyze directly (recommended for most cases):**
- When you have 1-4 directories (most common)
- When changes are focused in specific areas
- When you need to cross-reference between directories

**Sub-agent Instructions (if used):**
```
CRITICAL: You MUST:
1. Run `git diff --staged <directory>/*` to see actual changes
2. Read the CLAUDE.md file in <directory> COMPLETELY
3. Compare what changed vs what's documented
4. Report back with Update Category (None/Minor/Moderate/Major)
5. List specific lines/sections that need updates
```

**Efficiency Guidelines:**
- Skip directories where changes don't affect documentation
- Group similar updates together
- Focus on architectural significance, not implementation details
- Suggest consolidation where multiple small changes affect one section

**Documentation Standards to Enforce:**
- Reference components: class names, function names, interface names
- Provide explainatations of the referenced components in points
- Describe architectural patterns and relationships
- Document component hierarchies and data flow
- Maintain clear section organization
- Never include actual implementation code
- Should help Claude navigate and understand code structure
- Don't include recent updates.. these files are not a changelog!
- Don't include examples of any kind

**IMPORTANT:** Do not over clutter Claude.md files with too much information, there should be just enough to offer context over the current state of the codebase. These files need to be clear, concise and complete. 

The goal is to ensure every CLAUDE.md file serves as a contextual source of truth, and is also an effective navigation guide for Claude to understand and work with the codebase efficiently.

### **Sample Report Format**

```markdown
# CLAUDE.md Documentation Update Report

## Summary
- Analyzed X staged files across Y directories
- Z directories need documentation updates
- Total estimated changes: A lines

## Detailed Analysis

### 1. src/lib/CLAUDE.md
**Status**: Exists (545 lines)
**Staged Changes**: Minor updates to message-stream-*.ts
**Update Category**: MINOR
**Specific Updates Needed**:
- Line 89: Add `sequence?: number` to BaseStreamItem interface
- Line 121: Update sorting description from "timestamp" to "sequence-based"
- Add note about sequence counter for maintaining insertion order

### 2. src/components/chat/CLAUDE.md  
**Status**: Exists but outdated
**Staged Changes**: Visual design overhaul in stream components
**Update Category**: MODERATE
**Specific Updates Needed**:
- Add "Visual Design Patterns" section documenting spacing system
- Update tool execution docs (now border-based, not background)
- Document status indicator hiding when completed
[etc...]

## Suggested Commit Message

Based on the staged changes, here's a suggested commit message:

```
feat: [Primary change summary]

- [Key feature or change 1]
- [Key feature or change 2]
- [Implementation detail 1]
- [Implementation detail 2]
- [Additional changes...]

🤖 Generated with [Claude Code](https://claude.ai/code)

Co-Authored-By: Claude <noreply@anthropic.com>
```
```