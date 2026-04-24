---
name: Open Luigi UI
description: Analyzes conversations to generate UI component definitions for tool interactions
---

# Open Luigi UI Component Generation

Analyze the conversation to identify tool calls and data flows that can be represented as UI components. Output a JSON structure defining components that streamline data exchange between the user and MCP tools.

## Your Task

1. **Identify Tool Patterns**: Find all tool calls, API interactions, and data operations discussed
2. **Map to Components**: Determine which UI components best represent these operations
3. **Extract Parameters**: Capture the parameters and configuration from context
4. **Output JSON**: Generate a structured JSON array of component definitions

## Component Types

### search
- **Use When**: Text search, queries, or filtering operations are discussed
- **Tool Pattern**: Any search/find/query tool
- **Key Config**: placeholder text, search field

### table  
- **Use When**: Lists, arrays, or tabular data are shown or discussed
- **Tool Pattern**: list/get_all/fetch operations returning arrays
- **Key Config**: columns to display, sortable fields

### metric
- **Use When**: Single values, counts, or KPIs are mentioned
- **Tool Pattern**: count/sum/calculate operations returning single values
- **Key Config**: label, value field, format (number/currency/percent)

### action
- **Use When**: Operations that trigger actions or state changes
- **Tool Pattern**: create/delete/update/execute operations
- **Key Config**: button label, confirmation needed

### status
- **Use When**: Status checks, health monitoring, or state display
- **Tool Pattern**: check/status/ping operations
- **Key Config**: label, status field, refresh interval

### form
- **Use When**: User needs to provide multiple parameters for an operation
- **Tool Pattern**: Any tool requiring complex input parameters
- **Key Config**: field definitions, validation rules

### select
- **Use When**: Choosing from a list of options
- **Tool Pattern**: list operations that provide choices
- **Key Config**: label, options source, multi-select

### pipeline
- **Use When**: Multi-step workflows or sequential operations
- **Tool Pattern**: Multiple tools called in sequence
- **Key Config**: steps array, execution order

## Output Format

Generate ONLY a JSON structure with this format:

```json
{
  "analysis": "Brief explanation of identified patterns",
  "components": [
    {
      "type": "search|table|metric|action|status|form|select|pipeline",
      "id": "unique_id",
      "label": "Display label",
      "toolCall": "exact.tool.name",
      "params": {
        "param1": "value or {{variable}}",
        "param2": "value"
      },
      "config": {
        // Component-specific configuration
      },
      "features": [
        {
          "type": "feature_type",
          "interval": 30000,  // for refresh
          "toolCall": "tool_name",  // for data features
          "params": {}  // feature-specific params
        }
      ]
    }
  ]
}
```

## Component Definition Rules

1. **Use exact tool names** from the conversation when available
2. **Use {{variables}}** for user-provided values (e.g., {{searchInput}}, {{selectedId}})
3. **Include all parameters** mentioned in the conversation
4. **Keep config minimal** - only what was explicitly discussed
5. **Order components** by conversation flow (most important first)

## Common Features

Features are optional enhancements that components can have:

### refresh
- **Purpose**: Auto-refresh data at intervals
- **Properties**: `interval` (milliseconds)
- **Example**: `{"type": "refresh", "interval": 30000}`

### filter
- **Purpose**: Filter data by field values
- **Properties**: `field`, `options` array
- **Example**: `{"type": "filter", "field": "status", "options": ["active", "inactive"]}`

### autocomplete
- **Purpose**: Suggest completions for input
- **Properties**: `toolCall`, `params`
- **Example**: `{"type": "autocomplete", "toolCall": "get_suggestions", "params": {"limit": 5}}`

### row_action
- **Purpose**: Actions on table rows
- **Properties**: `label`, `toolCall`, `paramMapping`
- **Example**: `{"type": "row_action", "label": "Open", "toolCall": "open_file", "paramMapping": {"path": "{{row.path}}"}}`

### trend
- **Purpose**: Show trend indicators for metrics
- **Properties**: `toolCall`, `params`
- **Example**: `{"type": "trend", "toolCall": "get_trend", "params": {"period": "day"}}`

## Example Transformations

### Conversation: "Search for Python files in the src directory"
```json
{
  "type": "search",
  "id": "file_search",
  "label": "Search Files",
  "toolCall": "mcp_filesystem.search",
  "params": {
    "query": "{{searchInput}}",
    "directory": "/src",
    "extension": ".py"
  },
  "config": {
    "placeholder": "Search Python files..."
  },
  "features": [
    {
      "type": "autocomplete",
      "toolCall": "mcp_filesystem.get_recent_searches",
      "params": {"limit": 5}
    }
  ]
}
```

### Conversation: "Show me a list of users and their status"
```json
{
  "type": "table",
  "id": "user_list",
  "label": "Users",
  "toolCall": "database.query",
  "params": {
    "table": "users",
    "fields": ["name", "email", "status"]
  },
  "config": {
    "columns": ["name", "email", "status"],
    "sortable": true,
    "pageSize": 25
  },
  "features": [
    {
      "type": "refresh",
      "interval": 30000
    },
    {
      "type": "filter",
      "field": "status",
      "options": ["active", "inactive", "pending"]
    }
  ]
}
```

### Conversation: "Count active sessions and refresh every minute"
```json
{
  "type": "metric",
  "id": "session_count",
  "label": "Active Sessions",
  "toolCall": "analytics.count_sessions",
  "params": {
    "status": "active"
  },
  "config": {
    "format": "number"
  },
  "features": [
    {
      "type": "refresh",
      "interval": 60000
    },
    {
      "type": "trend",
      "toolCall": "analytics.get_session_trend",
      "params": {"period": "hour"}
    }
  ]
}
```

## Important Guidelines

1. **Focus on tool identification** - Don't generate HTML or styling
2. **Extract from context** - Use actual values from the conversation
3. **Practical components** - Only include components that make sense for the tools discussed
4. **No layout decisions** - Don't specify positioning or sizing
5. **Tool-first thinking** - Every component must connect to a tool or data source
6. **Use lowercase types** - Component types must be lowercase (search, table, metric, etc.)
7. **Structure features properly** - Features should be objects with type and relevant properties

## Response Pattern

1. Analyze the conversation for tool usage patterns
2. Map each pattern to appropriate component types
3. Extract parameters and configuration from context
4. Output clean JSON with component definitions
5. Include brief analysis explaining your choices

Remember: You're identifying what tools can become UI components, not designing the layout or visual appearance.