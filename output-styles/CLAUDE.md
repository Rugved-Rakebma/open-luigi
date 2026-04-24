# Output Styles

## Overview
Output style definitions that guide LLM generation for dashboards and UI components. Each style provides specialized instructions for different output formats.

## Directory Structure

```
output-styles/
├── bullet-points.md    # Concise bullet point formatting
├── open-luigi-ui.md    # UI component generation format
├── genui.md            # HTML dashboard generation format
└── ultra-concise.md    # Minimal response formatting
```

## Style Definitions

### GenUI (`genui.md`)
**Purpose**: HTML dashboard generation with interactive components
**Key Features**:
- Complete HTML document generation
- Chart.js integration for visualizations
- Responsive grid layouts
- Dark theme optimized
**Usage**: Dashboard generation from conversations

### Open Luigi UI (`open-luigi-ui.md`)
**Purpose**: JSON-based UI component definitions from tool calls
**Key Features**:
- Structured component JSON format
- Tool call to UI component mapping
- Parameter and configuration extraction
**Usage**: Component generation from conversations

### Bullet Points (`bullet-points.md`)
**Purpose**: Structured bullet point responses
**Key Features**:
- Hierarchical information organization
- Concise point formatting
**Usage**: Summary and list generation

### Ultra Concise (`ultra-concise.md`)
**Purpose**: Minimal response formatting
**Key Features**:
- Maximum brevity
- Direct answers only
**Usage**: Quick responses and confirmations

## Integration Points

### Backend Loading
- **Command**: `load_output_styles` - Loads all styles on startup
- **Command**: `get_output_style` - Retrieves specific style by filename
- **Caching**: Styles cached in memory after first load

### Dashboard Generation
- **GenUI Style**: Used by `generate_dashboard_from_conversation`
- **Process**: Style content becomes system prompt for LLM

### Component Generation
- **Open Luigi UI Style**: Used by `generate_components_from_conversation`
- **Process**: Extracts tool calls and generates UI component JSON

## Data Structures

### OutputStyle
Core structure containing style identifier, instructions content, category, and last modified timestamp.

### LoadedOutputStyle
Extended structure adding file path and system time for runtime management of loaded styles.