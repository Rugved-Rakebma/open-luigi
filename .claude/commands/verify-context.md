# Verify Context Command

## Purpose
Verify that an existing CLAUDE.md file in a specified directory accurately represents all the code file contents of that directory. This command performs a comprehensive analysis to ensure the context documentation is complete and up-to-date.

## Command Instructions
When this command is executed with a directory path, perform the following verification steps:

1. **Validate Directory Path**
   - Confirm the specified directory exists
   - If directory doesn't exist, report error and exit

2. **Locate CLAUDE.md File**
   - Look for CLAUDE.md file in the specified directory
   - If no CLAUDE.md exists, report that no context file was found to verify

3. **Inventory All Code Files**
   - Scan the specified directory for all code files (exclude common non-code files)
   - Include files with extensions: `.ts`, `.tsx`, `.js`, `.jsx`, `.rs`, `.py`, `.go`, `.java`, `.cpp`, `.c`, `.h`, `.cs`, `.php`, `.rb`, `.swift`, `.kt`, `.scala`, `.clj`, `.hs`, `.ml`, `.vue`, `.svelte`
   - Include configuration files: `.json`, `.yaml`, `.yml`, `.toml`, `.ini`, `.cfg`, `.conf`
   - Exclude: `node_modules/`, `target/`, `dist/`, `build/`, `.git/`, common build artifacts
   - Only scan the specified directory (not subdirectories unless they contain their own CLAUDE.md)

4. **Read Current CLAUDE.md Content**
   - Parse the existing CLAUDE.md file in the specified directory
   - Extract any file references or code descriptions mentioned

5. **Analyze File Coverage**
   - Compare the actual code files in the directory against what's documented in CLAUDE.md
   - Identify missing files not mentioned in the context documentation
   - Identify outdated references to files that no longer exist
   - Check if file purposes and functionality are accurately described

6. **Content Verification**
   - For each code file, verify that its purpose and key functionality are represented in CLAUDE.md
   - Check that important exports, classes, functions, and interfaces are documented
   - Ensure architectural decisions and patterns are captured
   - Validate that dependencies and relationships between files are described

7. **Report Verification Results**
   - **Complete Coverage**: If all files are accurately represented
   - **Missing Files**: List any code files not mentioned in CLAUDE.md
   - **Outdated References**: List any files referenced in CLAUDE.md that no longer exist
   - **Incomplete Descriptions**: Identify files that exist but lack adequate description
   - **Accuracy Issues**: Note any descriptions that don't match actual file contents


## **Documentation Standards to Enforce:**
- Reference file paths, class names, function names, interface names
- Describe architectural patterns and relationships
- Document component hierarchies and data flow
- Maintain clear section organization
- Never include actual implementation code
- Should help Claude navigate and understand code structure
- Don't include recent updates.. these files are not a changelog!
- Don't include examples of any kind

**IMPORTANT:** Do not over clutter Claude.md files with too much information, there should be just enough to offer context over the current state of the codebase. These files need to be clear, concise and complete. 

## Verification Criteria

### File Coverage
- [ ] All code files in directory are mentioned in CLAUDE.md
- [ ] No references to non-existent files
- [ ] Configuration files are appropriately documented
- [ ] Test files are acknowledged (if present)

### Content Accuracy
- [ ] File purposes accurately described
- [ ] Key exports/functions documented
- [ ] Dependencies and imports reflected
- [ ] Architectural patterns captured
- [ ] Recent changes incorporated

### Documentation Quality
- [ ] Clear, concise descriptions
- [ ] Proper hierarchy and organization
- [ ] Consistent formatting and style
- [ ] Useful for AI context understanding

## Output Format
```
Context Verification Report for: /specified/directory/path
========================================================

✅ CLAUDE.md file found
📁 Total code files in directory: X
📝 Files documented in CLAUDE.md: Y

COVERAGE ANALYSIS:
✅ Fully documented files: [list]
⚠️  Missing from CLAUDE.md: [list]
❌ Outdated references: [list]
📋 Needs better description: [list]

OVERALL STATUS: [COMPLETE/INCOMPLETE/NEEDS_UPDATE]

RECOMMENDATIONS:
- [Specific suggestions for improvement]
```

## Integration with Development Workflow
This verification command should be run:
- Before major releases or deployments
- After significant refactoring or file reorganization
- When onboarding new team members
- As part of documentation review processes
- Before creating pull requests that affect directory structure
- To verify context accuracy for specific components or modules

## Related Commands
- `update-context-staged.md` - Updates context for staged changes
- Consider creating `update-context-full.md` - Full context regeneration for a directory