# audit-deps

Performs comprehensive dependency audit with guided optimization and security fixes.

## Usage
```
audit-deps [--security-only] [--skip-bundle] [--auto-fix]
```

## Description
Analyzes all project dependencies across the stack (npm, Cargo, bundled resources) to identify security vulnerabilities, outdated packages, and optimization opportunities. Provides interactive implementation with testing checkpoints.

## Workflow

### Phase 1: Discovery & Analysis
1. **Security Scan**
   - Run `npm audit` for JavaScript vulnerabilities
   - Check Cargo dependencies for known issues
   - Identify severity levels and available fixes

2. **Size Analysis**
   - Measure node_modules total and identify heavy packages
   - Analyze Rust target directory and binary impact
   - Assess bundled resources (Node.js runtime, etc.)

3. **Version Check**
   - Identify outdated packages with available updates
   - Flag major version changes requiring migration
   - Check for deprecated packages

4. **Generate Report**
   - Create timestamped report in `audits/dependencies/`
   - Include metrics, recommendations, and priority actions

### Phase 2: Interactive Implementation

1. **Critical Security Fixes** (Always First)
   - Apply non-breaking security updates automatically
   - Present breaking changes for user decision
   - Offer alternative packages for vulnerable dependencies

2. **Infrastructure Updates** (With User Approval)
   - Major version upgrades (e.g., rmcp, Tauri plugins)
   - Show migration requirements and API changes
   - Test compilation after each major update

3. **Bundle Optimization** (Optional)
   - Remove development files from production bundles
   - Suggest tree-shaking opportunities
   - Identify duplicate/redundant dependencies

4. **Testing Checkpoints**
   - After security fixes: Quick build test
   - After major updates: Full compilation check
   - After optimizations: Bundle size verification
   - Final: Run `npm run tauri dev` to ensure functionality

### Phase 3: Verification & Reporting

1. **Metrics Comparison**
   - Before/after vulnerability count
   - Bundle size changes
   - Build time impact
   - Updated package count

2. **Rollback Plan**
   - Document all changes made
   - Provide git diff summary
   - Include revert commands if needed

## Options

- `--security-only`: Only fix security vulnerabilities, skip other optimizations
- `--skip-bundle`: Don't optimize bundled resources (Node.js, etc.)
- `--auto-fix`: Automatically apply all non-breaking updates without prompting

## Output Format

### Audit Report Structure
```markdown
# Dependencies Audit Report
**Date:** [timestamp]
**Type:** [full|security-only]

## Executive Summary
- X vulnerabilities fixed (Y critical, Z moderate)
- Package updates: X direct, Y transitive
- Size reduction: XMB
- Breaking changes handled: X

## Security Fixes Applied
[Table of vulnerabilities and fixes]

## Major Updates
[List of significant version changes]

## Optimizations
[Bundle size improvements]

## Metrics
[Before/after comparison]
```

### Console Output
- Real-time progress indicators
- Color-coded severity levels
- Interactive prompts for decisions
- Test results after each phase

## Example Session

```
👤 audit-deps

🤖 Starting dependency audit...

📊 Discovery Phase:
   ✓ Found 4 security vulnerabilities (1 low, 3 moderate)
   ✓ 29 outdated packages detected
   ✓ Bundle size: 313MB node_modules, 161MB Node.js runtime

🔒 Security Fixes:
   Fix Vite vulnerabilities (non-breaking)? [Y/n]: Y
   ✓ Applied npm audit fix

   Replace react-syntax-highlighter (breaking)?
   Options: [1] Downgrade to v5.8.0 [2] Switch to Shiki [3] Skip
   Choice: 2
   ✓ Migrated to Shiki

🔄 Major Updates:
   Update rmcp 0.2.1 → 0.6.4? [Y/n]: Y
   ✓ Updated with HTTP streamable support

📦 Optimizations:
   Remove Node.js dev headers (53MB)? [Y/n]: Y
   ✓ Cleaned bundle resources

✅ Audit Complete:
   - Security: 4 → 0 vulnerabilities
   - Size: Saved 54MB
   - Updates: 3 major, 1 migration

📄 Report saved to: audits/dependencies/audit-report-09-15-25.md
```

## Implementation Notes

1. **Always preserve functionality** - Test after each change
2. **User control on breaking changes** - Never auto-apply major updates
3. **Incremental approach** - Allow stopping at any phase
4. **Clear documentation** - Every change documented in report
5. **Rollback ready** - Keep track of all modifications

## Related Commands
- `audit-security` - Security-only focused audit
- `bundle-optimize` - Bundle size optimization only
- `deps-update` - Update all dependencies (less selective)