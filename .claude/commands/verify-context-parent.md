# Verify Parent CLAUDE.md

Validates that a parent directory's CLAUDE.md file follows proper documentation standards and accurately reflects its child directories and architecture.


## What This Command Does

This command analyzes a parent directory's CLAUDE.md file to ensure it:

1. **Focuses on immediate directory scope** - Documents the current directory's purpose and organization
2. **References child documentation** - Contains proper references to child CLAUDE.md files
3. **Avoids duplication** - Doesn't repeat information found in child directories
4. **Provides focused context** - Includes high-level patterns, architecture, and design decisions
5. **Reflects actual structure** - Matches the real directory organization and child directories

## Validation Checks

### Structure Validation
- ✅ CLAUDE.md file exists in target directory
- ✅ File contains proper sections (Overview, Directory Structure, etc.)
- ✅ Directory structure section matches actual child directories

### Child Reference Validation
- ✅ All child directories with CLAUDE.md files are referenced
- ✅ References use correct relative paths (e.g., `./child/CLAUDE.md`)
- ✅ No references to non-existent child directories

### Content Quality Validation
- ✅ Focuses on parent directory concerns (architecture, patterns, organization)
- ✅ Avoids duplicating child-specific implementation details
- ✅ Provides appropriate context for AI assistance
- ✅ Maintains consistent documentation standards

### Cross-Reference Validation
- ✅ Child directories mentioned in content actually exist
- ✅ File organization described matches actual structure
- ✅ Dependencies and relationships accurately reflect codebase

## Output

The command provides:
- **✅ PASS**: All validation checks successful
- **⚠️ WARNINGS**: Minor issues that should be addressed
- **❌ FAILURES**: Critical issues requiring immediate attention
- **📋 RECOMMENDATIONS**: Suggestions for improvement

## Example Output

```
🔍 Validating src/components/CLAUDE.md...

✅ Structure Validation
  ✅ CLAUDE.md exists
  ✅ Contains required sections
  ✅ Directory structure matches actual layout

✅ Child Reference Validation  
  ✅ All 6 child directories referenced
  ✅ All references use correct paths
  ✅ No invalid references found

✅ Content Quality Validation
  ✅ Focuses on component architecture
  ✅ Avoids implementation duplication
  ✅ Provides clear AI context

📋 SUMMARY: src/components/CLAUDE.md is properly structured as parent documentation
```