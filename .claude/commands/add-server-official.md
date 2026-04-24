# Add Official MCP Server

Research and add a new official MCP server to `data/servers_official.json`.

## Usage

```
/add-server-official <anything: links, name, instructions, context, all of it>
```

**Examples:**
```
/add-server-official Tavily https://docs.tavily.com/mcp https://github.com/... use HTTP transport not NPM

/add-server-official https://pulsemcp.com/servers/memory this is for conversation history storage

/add-server-official Memory server https://link1 https://link2 released Dec 2024, uses stdio
```

---

## Task for Assistant

You must launch a **general-purpose subagent** to research the server and create a complete JSON configuration. Follow this exact workflow:

### Step 1: Parse User Input

The user input is **freeform** and may contain:
- URLs (extract all links)
- Server name (extract if mentioned, or derive from documentation)
- Specific instructions (e.g., "use HTTP not NPM", "requires API key", "released in August")
- Additional context (e.g., "this is a search tool", "stores conversation history")

Parse ALL of this and pass it to the subagent.

### Step 2: Launch Subagent with Instructions

Provide the subagent with:
1. All extracted URLs
2. Server name hint (if provided)
3. Any specific user instructions (transport method, auth type, special notes)
4. The complete template structure below
5. The exact requirements below
6. Instructions to return JSON + justification

### Step 3: Subagent Requirements

**DATA ACCURACY - CRITICAL:**
- ✅ **FOLLOW USER INSTRUCTIONS**: If user says "use HTTP not NPM", prioritize HTTP transport
- ✅ **RESPECT EXPLICIT GUIDANCE**: User instructions override documentation when specified
- ✅ Extract 100% accurate data from provided URLs using WebFetch
- ✅ NO assumptions - if data is unclear, mark it in justification
- ✅ Count tools exactly - list every single tool name
- ✅ Extract exact package names, URLs, environment variables
- ✅ Verify transport method (stdio NPM vs HTTP)
- ✅ Confirm authentication requirements (api_key, oauth, none)
- ✅ Use actual release/update dates from documentation

**FIELD-SPECIFIC RULES:**
- `description`: Single sentence, under 120 characters, focus on MCP capabilities
- `brandFetch`: Company primary domain (e.g., "anthropic.com", "firecrawl.dev") - used for logo via BrandFetch CDN
- `serverCategory`: Choose from: "ai-reasoning", "web-automation", "data-extraction", "search", "productivity", "code-hosting", "communication", "crm", "project-management", "database", "documentation"
- `useCases`: Exactly 5 specific, actionable use cases
- `tags`: 8-12 relevant keywords (lowercase, hyphenated)
- `toolsInfo.count`: Exact number of tools (count from documentation)
- `toolsInfo.list`: Complete list of all tool names (exact names from docs)
- `metadata.credentialDocs`: Maps credential keys to documentation URLs (replaces config.*.docs)
- `config.headers`: For HTTP servers, supports template variables like {API_KEY}
- `config.env`: For stdio servers only (NPM packages)

### Step 4: Template Structure

The subagent must return JSON matching ONE of these patterns:

#### Pattern A: NPM stdio + API Key
```json
{
  "name": "Server Name",
  "brandFetch": "domain.com",
  "description": "Brief description under 120 chars",
  "serverCategory": "category-name",
  "useCases": ["use case 1", "use case 2", "use case 3", "use case 4", "use case 5"],
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
  "metadata": {
    "transportMethod": "stdio",
    "authMethod": "api_key",
    "npmPackage": "@org/package-name",
    "httpsUrl": null,
    "version": "latest",
    "lastUpdated": "YYYY-MM-DD",
    "provider": "Company Name",
    "credentialDocs": {
      "API_KEY": "https://docs-url-for-api-key",
      "OTHER_VAR": "https://docs-url-for-other-var"
    }
  },
  "toolsInfo": {
    "count": X,
    "summary": "Summary of tool categories and capabilities",
    "list": ["tool_1", "tool_2", "tool_3", ...]
  },
  "config": {
    "config-key-name": {
      "command": "npx",
      "args": ["@org/package-name"],
      "env": {
        "API_KEY": "your_api_key_here",
        "OTHER_VAR": "value_here"
      }
    }
  }
}
```

#### Pattern B: HTTP with API Key in URL
```json
{
  "name": "Server Name",
  "brandFetch": "domain.com",
  "description": "Brief description under 120 chars",
  "serverCategory": "category-name",
  "useCases": ["use case 1", "use case 2", "use case 3", "use case 4", "use case 5"],
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
  "metadata": {
    "transportMethod": "http",
    "authMethod": "api_key",
    "npmPackage": null,
    "httpsUrl": "https://server.url/{API_KEY}/path",
    "version": "latest",
    "lastUpdated": "YYYY-MM-DD",
    "provider": "Company Name",
    "credentialDocs": {
      "API_KEY": "https://docs-url-for-api-key"
    }
  },
  "toolsInfo": {
    "count": X,
    "summary": "Summary of tool categories and capabilities",
    "list": ["tool_1", "tool_2", "tool_3", ...]
  },
  "config": {
    "config-key-name": {
      "url": "https://server.url/{API_KEY}/path"
    }
  },
  "notes": "Replace {API_KEY} with your actual API key."
}
```

#### Pattern B-Alt: HTTP with API Key in Header
```json
{
  "name": "Server Name",
  "brandFetch": "domain.com",
  "description": "Brief description under 120 chars",
  "serverCategory": "category-name",
  "useCases": ["use case 1", "use case 2", "use case 3", "use case 4", "use case 5"],
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
  "metadata": {
    "transportMethod": "http",
    "authMethod": "bearer",
    "npmPackage": null,
    "httpsUrl": "https://server.url/mcp",
    "version": "latest",
    "lastUpdated": "YYYY-MM-DD",
    "provider": "Company Name",
    "credentialDocs": {
      "API_KEY": "https://docs-url-for-api-key"
    }
  },
  "toolsInfo": {
    "count": X,
    "summary": "Summary of tool categories and capabilities",
    "list": ["tool_1", "tool_2", "tool_3", ...]
  },
  "config": {
    "config-key-name": {
      "url": "https://server.url/mcp",
      "headers": {
        "Authorization": "Bearer {API_KEY}"
      }
    }
  },
  "notes": "Optional API key provides higher rate limits."
}
```

#### Pattern C: NPM stdio + No Auth
```json
{
  "name": "Server Name",
  "brandFetch": "domain.com",
  "description": "Brief description under 120 chars",
  "serverCategory": "category-name",
  "useCases": ["use case 1", "use case 2", "use case 3", "use case 4", "use case 5"],
  "tags": ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6", "tag7", "tag8"],
  "metadata": {
    "transportMethod": "stdio",
    "authMethod": "none",
    "npmPackage": "@org/package-name",
    "httpsUrl": null,
    "version": "latest",
    "lastUpdated": "YYYY-MM-DD",
    "provider": "Company Name",
    "credentialDocs": {
      "OPTIONAL_VAR": "https://docs-url"
    }
  },
  "toolsInfo": {
    "count": X,
    "summary": "Summary of tool categories and capabilities",
    "list": ["tool_1", "tool_2", "tool_3", ...]
  },
  "config": {
    "config-key-name": {
      "command": "npx",
      "args": ["-y", "@org/package-name"],
      "env": {
        "OPTIONAL_VAR": "value"
      }
    }
  },
  "notes": "Optional notes about configuration or special features."
}
```

### Step 5: Justification Format

The subagent must also provide brief justification for:
- **serverCategory**: Why this category was chosen
- **transportMethod**: How it was determined (stdio vs http)
- **authMethod**: Evidence for auth requirement
- **toolsInfo.count**: How tools were counted and verified
- **Any assumptions**: Flag anything unclear or assumed

### Step 6: Validation Workflow

After subagent returns:
1. **Show me** the complete JSON and justification
2. **Wait for user approval** before making any changes
3. **Only after approval**: Add the server to `data/servers_official.json`
4. **Verify**: Run `jq '.servers | length'` to confirm addition

---

## Reference Examples

### Example 1: Browserbase (stdio + API key)
- Category: web-automation
- Transport: stdio via NPM package `@browserbasehq/mcp-server-browserbase`
- Auth: api_key (requires BROWSERBASE_API_KEY, BROWSERBASE_PROJECT_ID, GEMINI_API_KEY)
- Tools: 17 tools for browser automation, session management, screenshots
- Provider: Browserbase

### Example 2: Firecrawl (HTTP + API key)
- Category: data-extraction
- Transport: http via `https://mcp.firecrawl.dev/{FIRECRAWL_API_KEY}/v2/mcp`
- Auth: api_key (embedded in URL)
- Tools: 10 tools for scraping, crawling, search, extraction
- Provider: Firecrawl

### Example 3: Sequential Thinking (stdio + no auth)
- Category: ai-reasoning
- Transport: stdio via NPM package `@modelcontextprotocol/server-sequential-thinking`
- Auth: none
- Tools: 1 tool for sequential problem-solving
- Provider: Anthropic

---

## Critical Reminders

- ✅ **FOLLOW USER INSTRUCTIONS** - If user specifies transport method, auth type, or other details, prioritize that over documentation
- ✅ Use WebFetch to fetch ALL provided URLs
- ✅ Extract 100% accurate data (no guessing)
- ✅ Count tools exactly - list all tool names
- ✅ Match the exact pattern for transport method (unless user specifies otherwise)
- ✅ Return JSON + justification to ME first
- ✅ Wait for user approval before updating files
- ✅ Never assume - if unclear, note it in justification
