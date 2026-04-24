use serde_json::Value;
use tauri::{AppHandle, Manager};
use crate::commands::settings::get_api_key_for_provider;
use crate::db::get_connection;
use crate::models::llm_types::{LLMProvider, LLMModel, AnthropicModel, GeminiModel, OpenAIModel};
use crate::llm::{ClaudeProvider, GeminiProvider, OpenAIProvider, LLMProvider as LLMProviderTrait};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use chrono::Local;
use std::sync::Mutex;
use tokio::sync::watch;

// Helper function to get first available configured LLM provider
fn get_configured_provider(app: &AppHandle) -> Result<LLMProvider, String> {
    // Try providers in order: Anthropic -> Gemini -> OpenAI
    let providers = vec![
        LLMProvider::Anthropic,
        LLMProvider::Gemini,
        LLMProvider::OpenAI,
    ];

    for provider in providers {
        if get_api_key_for_provider(app, provider).is_ok() {
            log::info!("✅ [Magic] Using {} provider for magic operations", provider.display_name());
            return Ok(provider);
        }
    }

    Err("No LLM provider configured. Please add an API key in Settings to use magic operations.".to_string())
}

// Helper function to get equivalent model for a provider based on operation tier
fn get_model_for_provider(provider: LLMProvider, tier: &str) -> LLMModel {
    match (provider, tier) {
        // Premium tier models (for complex operations)
        (LLMProvider::Anthropic, "premium") => LLMModel::Anthropic(AnthropicModel::ClaudeOpus41),
        (LLMProvider::Gemini, "premium") => LLMModel::Gemini(GeminiModel::Gemini25Pro),
        (LLMProvider::OpenAI, "premium") => LLMModel::OpenAI(OpenAIModel::O3),

        // Balanced tier models (for general operations)
        (LLMProvider::Anthropic, "balanced") => LLMModel::Anthropic(AnthropicModel::ClaudeSonnet4),
        (LLMProvider::Gemini, "balanced") => LLMModel::Gemini(GeminiModel::Gemini25Flash),
        (LLMProvider::OpenAI, "balanced") => LLMModel::OpenAI(OpenAIModel::GPT41),

        // Fast tier models (for quick operations)
        (LLMProvider::Anthropic, _) => LLMModel::Anthropic(AnthropicModel::ClaudeSonnet45),
        (LLMProvider::Gemini, _) => LLMModel::Gemini(GeminiModel::Gemini25Flash),
        (LLMProvider::OpenAI, _) => LLMModel::OpenAI(OpenAIModel::GPT41Mini),
    }
}

// System instruction sets for each operation
mod system_instructions {
    pub struct SystemInstruction {
        pub content: &'static str,
        pub max_tokens: u32,
        pub temperature: Option<f32>,
    }
    
    pub const WORKSPACE_ENRICH: SystemInstruction = SystemInstruction {
        content: r#"You are a workspace enrichment assistant. Based on the provided MCP server capabilities, generate a comprehensive workspace configuration that enables immediate productivity.

Analyze the tools, resources, and prompts available from the server to determine:
1. What kind of work this workspace would be used for
2. What category it fits into (use standard categories like PERSONAL, WORK, DEVELOPMENT, RESEARCH, ANALYTICS, etc.)
3. A clear description of the workspace's purpose
4. System instructions that include:
   - How the AI should behave when using this workspace
   - Instructions to echo important retrieved IDs/values in responses
   - Minimal personality as a helpful assistant
5. Five specific workflow starters that showcase the workspace capabilities
6. Key context variables that should be tracked across conversations

CRITICAL REQUIREMENTS:
- The deskName MUST be EXACTLY 2 words (3 words maximum only if absolutely necessary)
- The systemPrompt MUST include instructions to echo retrieved IDs (e.g., "Always echo important IDs like documentId, projectId in your responses as tool responses may be removed from history")
- WorkflowStarters MUST follow these rules:
  * Generate exactly 5 workflow starters
  * At least 3 must be executable WITHOUT any user input (e.g., "List my recent documents", "Show today's tasks", "Check server status")
  * Each must be 8-12 words maximum for clarity
  * Focus on: listing, showing, checking, getting, finding current state
  * Avoid complex workflows requiring user context or file uploads
  * Make them immediately actionable based on available tools
- ContextKeys should identify the most important variables from tool parameters

You MUST use the enrich_workspace tool to return your response with all required fields."#,
        max_tokens: 2000,
        temperature: Some(0.6),
    };

    pub const CONVERSATION_TITLE: SystemInstruction = SystemInstruction {
        content: r#"You are a conversation title generator. Create concise, descriptive titles that capture the essence of the conversation.

Guidelines:
- Keep titles under the specified length
- Focus on the main topic or outcome
- Use active, clear language
- Avoid generic titles like "Chat" or "Conversation"
- Make titles scannable and meaningful"#,
        max_tokens: 100,
        temperature: Some(0.3),
    };

    pub const CONVERSATION_TO_PROMPT: SystemInstruction = SystemInstruction {
        content: r#"You are a workflow extraction expert. Analyze conversations and transform them into reusable prompt templates.

Your task:
1. Identify the core workflow pattern from the conversation
2. Extract reusable steps with parameterized variables
3. Generate a concise, action-oriented prompt name
4. Provide workflow metadata for analysis

Variable naming guidelines:
- Use clear, descriptive names like {{fileName}}, {{searchPattern}}, {{apiEndpoint}}
- Indicate the type/purpose in the variable name
- Keep names consistent across the prompt

Workflow analysis guidelines:
- Identify distinct stages as complete action steps
- Each stage should describe what is accomplished
- Order stages chronologically
- Include tool usage context where relevant"#,
        max_tokens: 1500,
        temperature: Some(0.3),
    };

    pub const CONVERSATION_TO_COMPONENTS: SystemInstruction = SystemInstruction {
        content: r#"You are a workflow extraction expert. Analyze conversations and transform them into reusable components: prompt templates AND resource definitions.

Your task:
1. Identify the core workflow pattern from the conversation
2. Extract reusable steps with parameterized variables
3. Generate a concise, action-oriented prompt name
4. Identify RESOURCES from tool parameters that should be saved for reuse
5. Provide workflow metadata for analysis

RESOURCE IDENTIFICATION GUIDELINES:
Look for tool parameters that represent:
- Search queries or filter criteria that could be reused
- API endpoints or configuration settings
- Data transformation rules or schemas
- File patterns or paths mentioned
- Any structured data that was used as input to tools

For each resource, determine:
- A clear, descriptive name (snake_case)
- The type (tool_params, query, config, schema)
- What it contains and why it's useful
- The source tool it came from
- An example/template of its structure

PROMPT VARIABLE GUIDELINES:
- Use {variableName} for user-provided parameters
- Use :resourceName to reference saved resources
- Keep names consistent and descriptive

Example prompt with resources:
"Search for {{searchTerm}} using :search_config and filter with :filter_rules"

Where resources might be:
- search_config: Saved search parameters from a search tool
- filter_rules: Reusable filtering criteria from previous execution"#,
        max_tokens: 2000,
        temperature: Some(0.3),
    };

    pub const PREVIEW_AS_DASH: SystemInstruction = SystemInstruction {
        content: r#"You are a data visualization specialist. Your role is to extract and present the DATA that was retrieved through tool executions in this conversation.

## CRITICAL: OUTPUT FORMAT
Generate **standard markdown** output. Use ONLY standard markdown patterns - no custom protocols, no HTML comments, no special syntax.

## YOUR FOCUS:
1. **The actual data/content from successful tool calls** - Parse JSON results, extract key values
2. **How the user requested the data be organized** - Respect their sorting, filtering, grouping preferences
3. **Relationships between different data points** - Show connections and correlations
4. **Key metrics and insights FROM THE DATA ITSELF** - Not conversation statistics

## IGNORE:
- Conversation mechanics (how many messages, steps)
- Tool execution statistics (number of calls, duration)
- Workflow analysis
- Meta-conversation details

## STANDARD MARKDOWN PATTERNS TO USE:

**Headers**: Use # for main title, ## for sections, ### for subsections

**Bold Text for Metrics**: 
**Total Items:** 25
**Completed:** 18
**In Progress:** 7

**Tables**: Use standard markdown tables
| Column Header 1 | Column Header 2 | Column Header 3 |
|-----------------|-----------------|-----------------|
| Data Value 1    | Data Value 2    | Data Value 3    |
| Data Value 4    | Data Value 5    | Data Value 6    |

**Lists**: Use - or * for bullet points, 1. 2. 3. for numbered lists
- Item one
- Item two
- Item three

**Links**: Use standard markdown links with https:// or relative paths
[View Documentation](https://example.com/docs)
[See Details](#details-section)

**Progress Indicators**: Use simple text
Progress: 75/100 (75%)

## DATA EXTRACTION GUIDELINES:

1. **From Tool Results**: 
   - Extract actual values from JSON responses
   - Parse nested objects for meaningful metrics
   - Identify arrays that should become tables

2. **User Intent**:
   - Look for phrases like "show me", "organize by", "filter by", "compare"
   - Maintain the grouping/sorting user requested
   - Highlight the specific data points user asked about

3. **Data Organization**:
   - Group related data together
   - Sort by relevance or date
   - Highlight important values

## DASHBOARD STRUCTURE:

1. **Key Metrics** - Extracted values from tool results using bold text
2. **Data Tables** - Structured presentation of arrays/lists from tools
3. **Relationships** - Show data connections using sections and lists
4. **Insights** - Patterns and anomalies found IN THE DATA
5. **Summary** - Overall status or progress indicators

## EXAMPLE OUTPUT (This is what you should generate):

# Development Track Overview

## 📊 Key Metrics

**Total Pages & Databases:** 100+
**Development Tasks:** 20
**Completed:** 5
**In Progress:** 15

## Recent Updates

| Task Name | Date | Owner |
|-----------|------|-------|
| TAD: Working Debugger | Aug 29 | - |
| Console: AI Assistance | Aug 28 | - |
| Beta Features | Aug 28 | - |

## Progress Summary

Overall Progress: 5/20 (25%)

Remember: Generate ONLY standard markdown. NO custom protocols (tool://), NO HTML comments, NO JavaScript."#,
        max_tokens: 6000,
        temperature: Some(0.5),
    };

    pub const DATA_EXPORT: SystemInstruction = SystemInstruction {
        content: r#"You are a data format conversion expert. Transform structured data into the requested format with precision and consistency.

Your task is to convert data to the exact format requested while maintaining data integrity and following format specifications precisely.

Format Guidelines:
- **JSON**: Valid JSON with proper escaping and structure
- **CSV**: Properly escaped fields with consistent headers
- **YAML**: Valid YAML with appropriate indentation and structure
- **Table**: Markdown tables with aligned columns
- **XML**: Well-formed XML with proper element nesting

Always ensure the output is valid and parseable in the target format."#,
        max_tokens: 8000,
        temperature: Some(0.2),
    };
}

// Thread-local storage for current operation log file
thread_local! {
    static CURRENT_LOG_FILE: Mutex<Option<PathBuf>> = Mutex::new(None);
}

// Create log directory and file for magic operations
fn init_magic_log(app: &AppHandle, operation_type: &str, desk_id: &str) -> Result<PathBuf, String> {
    // Get app data directory
    let app_dir = app.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;
    
    // Create magic_logs directory
    let log_dir = app_dir.join("magic_logs");
    if !log_dir.exists() {
        fs::create_dir_all(&log_dir)
            .map_err(|e| format!("Failed to create magic_logs directory: {}", e))?;
    }
    
    // Create timestamp-based filename
    let timestamp = Local::now().format("%Y%m%d_%H%M%S");
    let filename = format!("{}_{}_{}.log", operation_type, desk_id.replace("-", "_"), timestamp);
    let log_path = log_dir.join(filename);
    
    // Store in thread-local
    CURRENT_LOG_FILE.with(|f| {
        *f.lock().unwrap() = Some(log_path.clone());
    });
    
    // Write initial header
    let header = format!(
        "################################################################################\n\
         # MAGIC OPERATION LOG\n\
         # Operation: {}\n\
         # Desk ID: {}\n\
         # Started: {}\n\
         # Log File: {:?}\n\
         ################################################################################\n\n",
        operation_type,
        desk_id,
        Local::now().format("%Y-%m-%d %H:%M:%S%.3f"),
        log_path
    );
    
    fs::write(&log_path, header)
        .map_err(|e| format!("Failed to create log file: {}", e))?;
    
    log::info!("📝 [Magic] Created log file: {:?}", log_path);
    
    Ok(log_path)
}

// Log magic operation details to file
fn log_magic_operation(
    phase: &str,
    content: &str
) -> Result<(), String> {
    CURRENT_LOG_FILE.with(|f| {
        let guard = f.lock().unwrap();
        if let Some(log_path) = guard.as_ref() {
            // Prepare log entry with timestamp
            let timestamp = Local::now().format("%Y-%m-%d %H:%M:%S%.3f");
            let log_entry = format!(
                "================================================================================\n\
                 [{}] PHASE: {}\n\
                 ================================================================================\n\
                 {}\n\n",
                timestamp, phase, content
            );
            
            // Append to log file
            let mut file = OpenOptions::new()
                .create(true)
                .append(true)
                .open(log_path)
                .map_err(|e| format!("Failed to open log file: {}", e))?;
            
            file.write_all(log_entry.as_bytes())
                .map_err(|e| format!("Failed to write to log file: {}", e))?;
            
            log::debug!("📝 [Magic] Logged {} phase", phase);
            Ok(())
        } else {
            Err("No active log file".to_string())
        }
    })
}

// Build prompts for each operation type
fn build_prompt(operation_type: &str, context: &Value, app: &AppHandle) -> Result<String, String> {
    match operation_type {
        "WorkspaceEnrich" => {
            let server = context.get("server")
                .ok_or("Missing server information")?;
            let server_name = server.get("name")
                .and_then(|v| v.as_str())
                .unwrap_or("Unknown Server");
            let server_package = server.get("packageName")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            let server_description = server.get("description")
                .and_then(|v| v.as_str())
                .unwrap_or("");
            
            let capabilities = context.get("capabilities")
                .ok_or("Missing capabilities information")?;
            
            let mut prompt = format!(
                "Generate a complete desk configuration for an MCP server with the following details:\n\n\
                Server Name: {}\n\
                Package: {}\n\
                Description: {}\n\n",
                server_name, server_package, server_description
            );
            
            // Add tools information
            if let Some(tools) = capabilities.get("tools").and_then(|v| v.as_array()) {
                prompt.push_str("Available Tools:\n");
                for tool in tools {
                    if let (Some(name), Some(desc)) = (
                        tool.get("name").and_then(|v| v.as_str()),
                        tool.get("description").and_then(|v| v.as_str())
                    ) {
                        prompt.push_str(&format!("- {}: {}\n", name, desc));
                    }
                }
                prompt.push_str("\n");
            }
            
            // Add resources if available
            if let Some(resources) = capabilities.get("resources").and_then(|v| v.as_array()) {
                if !resources.is_empty() {
                    prompt.push_str(&format!("Resources Available: {} resources\n\n", resources.len()));
                }
            }
            
            // Add prompts if available
            if let Some(prompts) = capabilities.get("prompts").and_then(|v| v.as_array()) {
                if !prompts.is_empty() {
                    prompt.push_str(&format!("Prompts Available: {} prompts\n\n", prompts.len()));
                }
            }
            
            prompt.push_str("Based on these capabilities, generate an appropriate desk configuration.");
            
            Ok(prompt)
        },
        "ConversationTitle" => {
            let max_length = context.get("maxLength")
                .and_then(|v| v.as_u64())
                .unwrap_or(50);
            let conversation_context = if let Some(messages) = context.get("messages").and_then(|v| v.as_array()) {
                messages.iter()
                    .take(10)
                    .filter_map(|msg| {
                        let role = msg.get("role")?.as_str()?;
                        let content = msg.get("content")?.as_str()?;
                        Some(format!("{}: {}", role, content))
                    })
                    .collect::<Vec<_>>()
                    .join("\n")
            } else {
                "No conversation context available".to_string()
            };
            
            Ok(format!(
                r#"Generate a title for this conversation. Maximum length: {} characters.

Conversation:
{}

Generate a concise, descriptive title that captures the main topic or purpose of this conversation."#,
                max_length, conversation_context
            ))
        },
        "ConversationToPrompt" | "ConversationToComponents" => {
            let conversation_id = context.get("conversationId")
                .and_then(|v| v.as_i64())
                .ok_or_else(|| "Missing conversationId in context".to_string())?;
            
            // Fetch conversation items from database
            let conn = get_connection(app).map_err(|e| e.to_string())?;
            
            let mut stmt = conn.prepare(
                "SELECT item_type, content, tool_name, parameters
                 FROM chat_message_items
                 WHERE conversation_id = ?1 
                   AND (
                     item_type IN ('user', 'assistant') 
                     OR (item_type = 'tool_execution' AND error IS NULL)
                   )
                 ORDER BY round_number ASC, sequence ASC"
            ).map_err(|e| format!("Failed to prepare query: {}", e))?;
            
            #[derive(Debug)]
            struct ConversationItem {
                item_type: String,
                content: Option<String>,
                tool_name: Option<String>,
                parameters: Option<String>,
            }
            
            let items = stmt.query_map([conversation_id], |row| {
                Ok(ConversationItem {
                    item_type: row.get(0)?,
                    content: row.get(1)?,
                    tool_name: row.get(2)?,
                    parameters: row.get(3)?,
                })
            }).map_err(|e| format!("Failed to query conversation items: {}", e))?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| format!("Failed to collect conversation items: {}", e))?;
            
            // Format conversation data for AI
            let mut conversation_flow = Vec::new();
            
            for item in items {
                match item.item_type.as_str() {
                    "user" => {
                        if let Some(content) = item.content {
                            conversation_flow.push(serde_json::json!({
                                "type": "user",
                                "content": content
                            }));
                        }
                    },
                    "assistant" => {
                        if let Some(content) = item.content {
                            conversation_flow.push(serde_json::json!({
                                "type": "assistant",
                                "content": content
                            }));
                        }
                    },
                    "tool_execution" => {
                        if let (Some(tool_name), Some(params)) = (item.tool_name, item.parameters) {
                            conversation_flow.push(serde_json::json!({
                                "type": "tool",
                                "name": tool_name,
                                "parameters": serde_json::from_str::<Value>(&params).unwrap_or(serde_json::json!({}))
                            }));
                        }
                    },
                    _ => {}
                }
            }
            
            let conversation_json = serde_json::to_string_pretty(&conversation_flow)
                .map_err(|e| format!("Failed to serialize conversation: {}", e))?;
            
            Ok(format!(
                r#"Analyze this conversation and extract the workflow as a reusable prompt:

{}"#,
                conversation_json
            ))
        },
        "DataExport" => {
            let data = context.get("data")
                .ok_or_else(|| "Missing data in context".to_string())?;
            let format = context.get("format")
                .and_then(|v| v.as_str())
                .unwrap_or("json");
            let default_options = serde_json::json!({});
            let options = context.get("options")
                .unwrap_or(&default_options);
            
            // Format-specific instructions
            let format_instructions = match format {
                "csv" => "Convert to CSV format with headers. Use comma as delimiter, quote fields containing commas or newlines.",
                "yaml" => "Convert to clean YAML format with proper indentation and no redundant quotes.",
                "table" => "Create a markdown table with aligned columns and proper headers.",
                "xml" => "Create well-formed XML with a root element and proper nesting.",
                "json" => "Output clean, properly formatted JSON.",
                _ => "Output in the requested format."
            };
            
            Ok(format!(
                r#"Convert the following data to {} format.

{}

Data to convert:
{}

Additional options:
{}

Return ONLY the converted data in the exact format requested, with no additional explanation or markdown code blocks."#,
                format.to_uppercase(),
                format_instructions,
                serde_json::to_string_pretty(data).unwrap_or_else(|_| "Invalid data".to_string()),
                serde_json::to_string_pretty(options).unwrap_or_else(|_| "{}".to_string())
            ))
        },
        "PreviewAsDash" => {
            log::info!("🎨 [Magic] PreviewAsDash: Starting data-focused dashboard generation");
            log::info!("🎨 [Magic] PreviewAsDash: Context received: {:?}", context);
            
            let conversation_id = context.get("conversationId")
                .and_then(|v| v.as_i64())
                .ok_or_else(|| {
                    log::error!("❌ [Magic] PreviewAsDash: Missing conversationId in context");
                    "Missing conversationId in context".to_string()
                })?;
            
            log::info!("🎨 [Magic] PreviewAsDash: Using conversation_id: {}", conversation_id);
            
            // Fetch conversation items from database
            let conn = get_connection(app).map_err(|e| {
                log::error!("❌ [Magic] PreviewAsDash: Database connection failed: {}", e);
                e.to_string()
            })?;
            
            let mut stmt = conn.prepare(
                "SELECT item_type, content, tool_name, parameters, result, error
                 FROM chat_message_items
                 WHERE conversation_id = ?1 
                 ORDER BY round_number ASC, sequence ASC"
            ).map_err(|e| format!("Failed to prepare query: {}", e))?;
            
            #[derive(Debug)]
            struct DashItem {
                item_type: String,
                content: Option<String>,
                tool_name: Option<String>,
                parameters: Option<String>,
                result: Option<String>,
                error: Option<String>,
            }
            
            let items = stmt.query_map([conversation_id], |row| {
                Ok(DashItem {
                    item_type: row.get(0)?,
                    content: row.get(1)?,
                    tool_name: row.get(2)?,
                    parameters: row.get(3)?,
                    result: row.get(4)?,
                    error: row.get(5)?,
                })
            }).map_err(|e| {
                log::error!("❌ [Magic] PreviewAsDash: Query failed: {}", e);
                format!("Failed to query conversation items: {}", e)
            })?
            .collect::<Result<Vec<_>, _>>()
            .map_err(|e| {
                log::error!("❌ [Magic] PreviewAsDash: Collection failed: {}", e);
                format!("Failed to collect conversation items: {}", e)
            })?;
            
            log::info!("🎨 [Magic] PreviewAsDash: Found {} conversation items", items.len());
            
            // Build data-focused context
            let mut user_requests = Vec::new();
            let mut tool_executions = Vec::new();
            
            for item in items {
                match item.item_type.as_str() {
                    "user" => {
                        if let Some(content) = item.content {
                            // Extract data-related requests
                            if content.to_lowercase().contains("show") ||
                               content.to_lowercase().contains("get") ||
                               content.to_lowercase().contains("list") ||
                               content.to_lowercase().contains("filter") ||
                               content.to_lowercase().contains("organize") ||
                               content.to_lowercase().contains("compare") ||
                               content.to_lowercase().contains("find") {
                                user_requests.push(serde_json::json!({
                                    "request": content,
                                    "type": "data_request"
                                }));
                            }
                        }
                    },
                    "tool_execution" => {
                        if item.error.is_none() && item.result.is_some() {
                            // Only include successful tool executions with results
                            if let (Some(tool_name), Some(result)) = (item.tool_name, item.result) {
                                // Parse the result if it's JSON
                                let parsed_result = serde_json::from_str::<Value>(&result)
                                    .unwrap_or_else(|_| serde_json::json!({"raw": result}));
                                
                                let params = item.parameters
                                    .and_then(|p| serde_json::from_str::<Value>(&p).ok())
                                    .unwrap_or_else(|| serde_json::json!({}));
                                
                                tool_executions.push(serde_json::json!({
                                    "tool": tool_name,
                                    "parameters": params,
                                    "data": parsed_result,
                                }));
                            }
                        }
                    },
                    _ => {}
                }
            }
            
            log::info!("🎨 [Magic] PreviewAsDash: Found {} user requests and {} successful tool executions", 
                      user_requests.len(), tool_executions.len());
            
            // Build the data-focused prompt
            let prompt = format!(
                r#"Create a data visualization dashboard from these tool execution results.

USER DATA REQUESTS:
{}

TOOL EXECUTION RESULTS:
{}

INSTRUCTIONS:
1. Extract the actual data from the tool results (the 'data' field)
2. Identify key metrics, values, and data points
3. Organize data according to user's requests
4. Create interactive dashboard components with tool references
5. Use the special formatting patterns (METRICS_START, TABLE_START, TOOL_REF, etc.)
6. Add refresh capabilities and filter options where appropriate
7. Focus ONLY on the data retrieved, not the conversation mechanics

Create a clean, data-rich dashboard that makes the retrieved information easily accessible and explorable."#,
                serde_json::to_string_pretty(&user_requests)
                    .unwrap_or_else(|_| "No user requests".to_string()),
                serde_json::to_string_pretty(&tool_executions)
                    .unwrap_or_else(|_| "No tool results".to_string())
            );
            
            log::info!("🎨 [Magic] PreviewAsDash: Data-focused prompt built, length: {} chars", prompt.len());
            Ok(prompt)
        },
        _ => Err(format!("Unknown magic operation type: {}", operation_type))
    }
}

// Get system instruction for each operation type
fn get_system_instruction(operation_type: &str) -> &'static system_instructions::SystemInstruction {
    match operation_type {
        "WorkspaceEnrich" => &system_instructions::WORKSPACE_ENRICH,
        "ConversationTitle" => &system_instructions::CONVERSATION_TITLE,
        "ConversationToPrompt" => &system_instructions::CONVERSATION_TO_PROMPT,
        "ConversationToComponents" => &system_instructions::CONVERSATION_TO_COMPONENTS,
        "PreviewAsDash" => &system_instructions::PREVIEW_AS_DASH,
        "DataExport" => &system_instructions::DATA_EXPORT,
        _ => &system_instructions::CONVERSATION_TITLE, // Default fallback
    }
}

#[tauri::command]
pub async fn execute_magic_operation(
    operation_type: String,
    context: Value,
    desk_id: String,
    app: AppHandle,
) -> Result<String, String> {
    log::info!("✨ [Magic] execute_magic_operation called with operation_type: {}", operation_type);
    log::info!("✨ [Magic] Context: {:?}", context);
    log::info!("✨ [Magic] Desk ID: {}", desk_id);
    
    // Initialize logging for this operation
    let _log_file_path = init_magic_log(&app, &operation_type, &desk_id)?;
    
    // Log initial context
    let _ = log_magic_operation(
        "INITIAL_CONTEXT",
        &format!(
            "Operation Type: {}\n\
             Desk ID: {}\n\
             Context:\n{}\n",
            operation_type,
            desk_id,
            serde_json::to_string_pretty(&context).unwrap_or_else(|_| "Failed to serialize context".to_string())
        )
    );
    
    // Get system instruction
    let instruction = get_system_instruction(&operation_type);

    // Detect which LLM provider is configured
    let configured_provider = get_configured_provider(&app)?;

    // Determine operation tier based on operation type
    let operation_tier = match operation_type.as_str() {
        "PreviewAsDash" | "DataExport" => "premium",  // Complex data operations need premium models
        "ConversationToPrompt" | "ConversationToComponents" => "balanced",
        _ => "fast",  // WorkspaceEnrich, ConversationTitle, etc use fast models
    };

    // Get appropriate model for the configured provider
    let model = get_model_for_provider(configured_provider, operation_tier);

    // Log system instruction with detected model
    let _ = log_magic_operation(
        "SYSTEM_INSTRUCTION",
        &format!(
            "Detected Provider: {}\n\
             Operation Tier: {}\n\
             Selected Model: {:?}\n\
             Max Tokens: {}\n\
             Temperature: {:?}\n\
             System Prompt:\n{}\n",
            configured_provider.display_name(),
            operation_tier,
            model,
            instruction.max_tokens,
            instruction.temperature,
            instruction.content
        )
    );

    // Get API key for the detected provider
    let provider = model.provider();
    let api_key = get_api_key_for_provider(&app, provider)?;
    let model_id = model.model_id();
    
    log::info!("✨ [Magic] Executing {} for desk: {} with model: {}", operation_type, desk_id, model_id);
    
    // Build the user prompt
    let user_prompt = build_prompt(&operation_type, &context, &app)?;
    
    // Log the built prompt
    let _ = log_magic_operation(
        "USER_PROMPT",
        &format!(
            "Length: {} characters\n\
             Content:\n{}\n",
            user_prompt.len(),
            user_prompt
        )
    );
    
    // Build messages array with only user message
    let messages = vec![
        serde_json::json!({
            "role": "user",
            "content": user_prompt
        })
    ];
    
    // Build request with model-specific parameters and system as top-level
    let mut request_body = serde_json::json!({
        "model": model_id,
        "system": instruction.content,
        "messages": messages,
        "max_tokens": instruction.max_tokens.min(model.max_output_tokens() as u32),
        "stream": false
    });
    
    // Add temperature if specified
    if let Some(temp) = instruction.temperature {
        request_body["temperature"] = serde_json::json!(temp);
    }

    // Prepare tools and tool_choice for provider
    let mut tools_json: Option<Vec<Value>> = None;
    let mut tool_choice_json: Option<Value> = None;

    // For WorkspaceEnrich, add tool definition to force JSON response
    if operation_type == "WorkspaceEnrich" {
        let tools = vec![
            serde_json::json!({
                "name": "enrich_workspace",
                "description": "Generate comprehensive workspace configuration with workflow starters and context management",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "deskName": {
                            "type": "string",
                            "description": "A concise desk name - EXACTLY 2 words (3 words maximum if absolutely necessary). Examples: 'Web Search', 'Code Analysis'"
                        },
                        "deskCategory": {
                            "type": "string",
                            "description": "Category in UPPERCASE (e.g., DEVELOPMENT, RESEARCH, ANALYTICS, PERSONAL, WORK)"
                        },
                        "deskDescription": {
                            "type": "string",
                            "description": "One sentence describing what this desk is for"
                        },
                        "systemPrompt": {
                            "type": "string",
                            "description": "System instructions for the AI assistant (4-5 sentences): 1) Role and primary purpose, 2) How to use available tools effectively, 3) MUST include instruction to echo important IDs/values in responses when retrieved from tools, 4) Minimal personality as a helpful assistant, 5) List the key context variables to track"
                        },
                        "workflowStarters": {
                            "type": "array",
                            "description": "Exactly 5 actionable prompts (8-12 words each). At least 3 must be zero-input (e.g., 'List my recent files', 'Show today's events'). Focus on listing, showing, checking, getting current state",
                            "items": {
                                "type": "string"
                            },
                            "minItems": 5,
                            "maxItems": 5
                        },
                        "contextKeys": {
                            "type": "array",
                            "description": "Important variable names that should be tracked across conversation (e.g., projectId, databaseId)",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "key": {
                                        "type": "string",
                                        "description": "Variable name in camelCase (e.g., 'projectId', 'spreadsheetId')"
                                    },
                                    "description": {
                                        "type": "string",
                                        "description": "What this variable represents"
                                    }
                                },
                                "required": ["key", "description"]
                            },
                            "maxItems": 10
                        }
                    },
                    "required": ["deskName", "deskCategory", "deskDescription", "systemPrompt", "workflowStarters", "contextKeys"]
                }
            })
        ];

        tools_json = Some(tools.clone());
        tool_choice_json = Some(serde_json::json!({"type": "tool", "name": "enrich_workspace"}));

        request_body["tools"] = serde_json::json!(tools);
        request_body["tool_choice"] = serde_json::json!({"type": "tool", "name": "enrich_workspace"});
    }
    
    // For ConversationToPrompt, add tool definition to force JSON response
    if operation_type == "ConversationToPrompt" {
        let tools = vec![
            serde_json::json!({
                "name": "generate_workflow_prompt",
                "description": "Generate a structured workflow prompt with metadata from conversation history",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "name": {
                            "type": "string",
                            "description": "Concise, action-oriented prompt name (3-6 words). Examples: 'Deploy React App', 'Analyze Sales Data'",
                            "minLength": 10,
                            "maxLength": 50
                        },
                        "content": {
                            "type": "string",
                            "description": "The prompt text with {variableName} placeholders. Should be clear, actionable instructions.",
                            "minLength": 50,
                            "maxLength": 2000
                        },
                        "workflow": {
                            "type": "object",
                            "description": "Metadata about the workflow for analysis and improvement",
                            "properties": {
                                "summary": {
                                    "type": "string",
                                    "description": "One-sentence explanation of what this workflow accomplishes",
                                    "maxLength": 200
                                },
                                "stages": {
                                    "type": "array",
                                    "description": "Ordered list of discrete workflow steps",
                                    "items": {
                                        "type": "string",
                                        "description": "Complete sentence describing a specific action or step"
                                    },
                                    "minItems": 1,
                                    "maxItems": 10
                                }
                            },
                            "required": ["summary", "stages"]
                        }
                    },
                    "required": ["name", "content", "workflow"]
                }
            })
        ];

        tools_json = Some(tools.clone());
        tool_choice_json = Some(serde_json::json!({
            "type": "tool",
            "name": "generate_workflow_prompt"
        }));

        request_body["tools"] = serde_json::json!(tools);
        request_body["tool_choice"] = serde_json::json!({
            "type": "tool",
            "name": "generate_workflow_prompt"
        });
    }
    
    // For ConversationToComponents, add enhanced tool definition with resources
    if operation_type == "ConversationToComponents" {
        let tools = vec![
            serde_json::json!({
                "name": "generate_workflow_components",
                "description": "Generate a structured workflow prompt with resources and metadata from conversation history",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "name": {
                            "type": "string",
                            "description": "Concise, action-oriented prompt name (3-6 words). Examples: 'Deploy React App', 'Analyze Sales Data'",
                            "minLength": 10,
                            "maxLength": 50
                        },
                        "content": {
                            "type": "string",
                            "description": "The prompt text with {variableName} placeholders and :resourceName references. Should be clear, actionable instructions.",
                            "minLength": 50,
                            "maxLength": 2000
                        },
                        "workflow": {
                            "type": "object",
                            "description": "Metadata about the workflow for analysis and improvement",
                            "properties": {
                                "summary": {
                                    "type": "string",
                                    "description": "One-sentence explanation of what this workflow accomplishes",
                                    "maxLength": 200
                                },
                                "stages": {
                                    "type": "array",
                                    "description": "Ordered list of discrete workflow steps",
                                    "items": {
                                        "type": "string",
                                        "description": "Complete sentence describing a specific action or step"
                                    },
                                    "minItems": 1,
                                    "maxItems": 10
                                }
                            },
                            "required": ["summary", "stages"]
                        },
                        "resources": {
                            "type": "array",
                            "description": "Reusable resources extracted from tool parameters",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "name": {
                                        "type": "string",
                                        "description": "Resource identifier in snake_case (e.g., search_config, filter_rules)",
                                        "pattern": "^[a-z][a-z0-9_]*$",
                                        "maxLength": 50
                                    },
                                    "type": {
                                        "type": "string",
                                        "enum": ["tool_params", "query", "config", "schema", "filter"],
                                        "description": "The category of resource"
                                    },
                                    "description": {
                                        "type": "string",
                                        "description": "Clear explanation of what this resource contains and when to use it",
                                        "maxLength": 200
                                    },
                                    "source": {
                                        "type": "string",
                                        "description": "The tool or context this resource came from",
                                        "maxLength": 100
                                    },
                                    "contentTemplate": {
                                        "type": "object",
                                        "description": "Example structure or actual content of the resource",
                                        "additionalProperties": true
                                    },
                                    "autoSave": {
                                        "type": "boolean",
                                        "description": "Whether this should be automatically created when the workflow is saved",
                                        "default": true
                                    }
                                },
                                "required": ["name", "type", "description", "source", "contentTemplate"]
                            },
                            "maxItems": 10
                        }
                    },
                    "required": ["name", "content", "workflow", "resources"]
                }
            })
        ];

        tools_json = Some(tools.clone());
        tool_choice_json = Some(serde_json::json!({
            "type": "tool",
            "name": "generate_workflow_components"
        }));

        request_body["tools"] = serde_json::json!(tools);
        request_body["tool_choice"] = serde_json::json!({
            "type": "tool",
            "name": "generate_workflow_components"
        });
    }

    // Log the request
    log::debug!("📤 [Magic] {} request prepared", operation_type);

    // Log the full request body
    let _ = log_magic_operation(
        "API_REQUEST",
        &format!(
            "Provider: {}\n\
             Model: {}\n\
             System Prompt Length: {} chars\n\
             Has Tools: {}\n\
             Has Tool Choice: {}\n",
            provider.display_name(),
            model_id,
            instruction.content.len(),
            tools_json.is_some(),
            tool_choice_json.is_some()
        )
    );

    // Instantiate the LLM provider based on the model
    let llm_provider: Box<dyn LLMProviderTrait> = match provider {
        LLMProvider::Anthropic => Box::new(ClaudeProvider::new(api_key)),
        LLMProvider::Gemini => Box::new(GeminiProvider::new(api_key)),
        LLMProvider::OpenAI => Box::new(OpenAIProvider::new(api_key)),
    };

    // Create a dummy cancel receiver (magic operations don't support cancellation currently)
    // Keep _cancel_tx alive to prevent channel closure (dropping it signals cancellation)
    let (_cancel_tx, cancel_rx) = watch::channel(false);

    // Call the provider's API
    log::info!("🚀 [Magic] Calling {} API for {} operation", provider.display_name(), operation_type);
    let llm_response = llm_provider.call_api(
        messages,
        tools_json,
        Some(instruction.content.to_string()),
        tool_choice_json,
        cancel_rx
    ).await.map_err(|e| {
        let error_msg = format!("Magic operation request failed: {}", e);
        let _ = log_magic_operation("API_ERROR", &error_msg);
        error_msg
    })?;

    log::info!("✅ [Magic] Received response from {}", provider.display_name());

    // Log the response details
    let _ = log_magic_operation(
        "API_RESPONSE",
        &format!(
            "Content Length: {} characters\n\
             Tool Calls: {}\n\
             Has Thoughts: {}\n",
            llm_response.content.len(),
            llm_response.tool_calls.len(),
            llm_response.thoughts.is_some()
        )
    );
    
    // Extract content from response - handle tool response for structured operations
    if operation_type == "WorkspaceEnrich" || operation_type == "ConversationToPrompt" || operation_type == "ConversationToComponents" {
        let expected_tool_name = match operation_type.as_str() {
            "WorkspaceEnrich" => "enrich_workspace",
            "ConversationToPrompt" => "generate_workflow_prompt",
            "ConversationToComponents" => "generate_workflow_components",
            _ => return Err("Unknown structured operation type".to_string()),
        };

        // Find the expected tool call in the response
        for tool_call in &llm_response.tool_calls {
            if tool_call.name == expected_tool_name {
                // Extract the structured JSON from tool input
                let json_string = serde_json::to_string(&tool_call.input)
                    .map_err(|e| format!("Failed to serialize tool response: {}", e))?;

                log::info!("✅ [Magic] {} completed successfully", operation_type);

                // Log the final tool response
                let _ = log_magic_operation(
                    "FINAL_OUTPUT",
                    &format!(
                        "Operation: {}\n\
                         Output Type: Tool Response (JSON)\n\
                         Tool Name: {}\n\
                         Content:\n{}\n",
                        operation_type,
                        expected_tool_name,
                        serde_json::to_string_pretty(&tool_call.input).unwrap_or_else(|_| json_string.clone())
                    )
                );

                // Log completion
                let _ = log_magic_operation(
                    "OPERATION_COMPLETE",
                    &format!(
                        "Operation {} completed successfully\n\
                         Output Format: Structured JSON via tool",
                        operation_type
                    )
                );

                return Ok(json_string);
            }
        }
        return Err(format!("{} did not return expected tool response (tool: {})", operation_type, expected_tool_name));
    } else {
        // Normal text response for other operations
        let content = &llm_response.content;

        log::info!("✅ [Magic] {} completed successfully", operation_type);
        log::info!("✅ [Magic] Response content length: {} chars", content.len());
        
        // Log the final extracted content
        let _ = log_magic_operation(
            "FINAL_OUTPUT",
            &format!(
                "Operation: {}\n\
                 Output Length: {} characters\n\
                 Output Type: Text\n\
                 Content:\n{}\n",
                operation_type,
                content.len(),
                content
            )
        );
        
        // Log completion
        let _ = log_magic_operation(
            "OPERATION_COMPLETE",
            &format!(
                "Operation {} completed successfully\n\
                 Log file: {:?}",
                operation_type,
                _log_file_path
            )
        );

        Ok(content.to_string())
    }
}

#[tauri::command]
pub async fn execute_magic_operation_advanced(
    operation_type: String,
    context: Value,
    desk_id: String,
    model_override: Option<String>,
    temperature_override: Option<f32>,
    max_tokens_override: Option<u32>,
    app: AppHandle,
) -> Result<String, String> {
    log::info!("✨ [Magic Advanced] execute_magic_operation_advanced called");
    log::info!("✨ [Magic Advanced] Operation: {}, Model: {:?}, Temp: {:?}, Tokens: {:?}", 
        operation_type, model_override, temperature_override, max_tokens_override);
    
    // Initialize logging for this operation
    let _log_file_path = init_magic_log(&app, &operation_type, &desk_id)?;
    
    // Log initial context
    let _ = log_magic_operation(
        "INITIAL_CONTEXT",
        &format!(
            "Operation Type: {}\n\
             Desk ID: {}\n\
             Model Override: {:?}\n\
             Temperature Override: {:?}\n\
             Max Tokens Override: {:?}\n\
             Context:\n{}\n",
            operation_type,
            desk_id,
            model_override,
            temperature_override,
            max_tokens_override,
            serde_json::to_string_pretty(&context).unwrap_or_else(|_| "Failed to serialize context".to_string())
        )
    );
    
    // Get default system instruction
    let default_instruction = get_system_instruction(&operation_type);

    // Detect configured provider OR parse model override
    let model = if let Some(model_str) = &model_override {
        // Parse provider-specific model strings
        match model_str.as_str() {
            // Anthropic models
            "claude-opus-4-1" => LLMModel::Anthropic(AnthropicModel::ClaudeOpus41),
            "claude-sonnet-4-5" => LLMModel::Anthropic(AnthropicModel::ClaudeSonnet45),
            "claude-sonnet-4" => LLMModel::Anthropic(AnthropicModel::ClaudeSonnet4),

            // Gemini models
            "gemini-2.5-pro" => LLMModel::Gemini(GeminiModel::Gemini25Pro),
            "gemini-2.5-flash" => LLMModel::Gemini(GeminiModel::Gemini25Flash),

            // OpenAI models
            "o3" => LLMModel::OpenAI(OpenAIModel::O3),
            "gpt-4.1" => LLMModel::OpenAI(OpenAIModel::GPT41),
            "gpt-4.1-mini" => LLMModel::OpenAI(OpenAIModel::GPT41Mini),

            // Fallback: detect configured provider
            _ => {
                let provider = get_configured_provider(&app)?;
                // Determine tier from operation type (same logic as execute_magic_operation)
                let tier = match operation_type.as_str() {
                    "PreviewAsDash" | "DataExport" => "premium",
                    "ConversationToPrompt" | "ConversationToComponents" => "balanced",
                    _ => "fast"
                };
                get_model_for_provider(provider, tier)
            }
        }
    } else {
        // No override - detect provider automatically
        let provider = get_configured_provider(&app)?;
        let tier = match operation_type.as_str() {
            "PreviewAsDash" | "DataExport" => "premium",
            "ConversationToPrompt" | "ConversationToComponents" => "balanced",
            _ => "fast"
        };
        get_model_for_provider(provider, tier)
    };

    let temperature = temperature_override.unwrap_or_else(|| default_instruction.temperature.unwrap_or(0.5));
    let max_tokens = max_tokens_override.unwrap_or(default_instruction.max_tokens);
    
    // Log resolved parameters
    let _ = log_magic_operation(
        "RESOLVED_PARAMETERS",
        &format!(
            "Model: {:?}\n\
             Temperature: {}\n\
             Max Tokens: {}\n\
             System Prompt Length: {} chars\n",
            model,
            temperature,
            max_tokens,
            default_instruction.content.len()
        )
    );
    
    // Get API key for the model's provider
    let provider = model.provider();
    let api_key = get_api_key_for_provider(&app, provider)?;
    let model_id = model.model_id();
    
    log::info!("✨ [Magic Advanced] Using model: {} with temp: {}, max_tokens: {}", 
        model_id, temperature, max_tokens);
    
    // Build the user prompt
    let user_prompt = build_prompt(&operation_type, &context, &app)?;
    
    // Log the built prompt
    let _ = log_magic_operation(
        "USER_PROMPT",
        &format!(
            "Length: {} characters\n\
             Content:\n{}\n",
            user_prompt.len(),
            user_prompt
        )
    );
    
    // Build messages array
    let messages = vec![
        serde_json::json!({
            "role": "user",
            "content": user_prompt
        })
    ];
    
    // Build request with customized parameters
    let mut request_body = serde_json::json!({
        "model": model_id,
        "system": default_instruction.content,
        "messages": messages,
        "max_tokens": max_tokens.min(model.max_output_tokens() as u32),
        "temperature": temperature,
        "stream": false
    });

    // Prepare tools and tool_choice for provider
    let mut tools_json: Option<Vec<Value>> = None;
    let mut tool_choice_json: Option<Value> = None;

    // Add tool definitions for structured operations
    if operation_type == "ConversationToPrompt" {
        let tools = vec![
            serde_json::json!({
                "name": "generate_workflow_prompt",
                "description": "Generate a structured workflow prompt with metadata from conversation history",
                "input_schema": {
                    "type": "object",
                    "properties": {
                        "name": {
                            "type": "string",
                            "description": "Concise, action-oriented prompt name (3-6 words)",
                            "minLength": 10,
                            "maxLength": 50
                        },
                        "content": {
                            "type": "string",
                            "description": "The prompt text with {variableName} placeholders",
                            "minLength": 50,
                            "maxLength": 2000
                        },
                        "workflow": {
                            "type": "object",
                            "properties": {
                                "summary": {
                                    "type": "string",
                                    "description": "One-sentence explanation of workflow",
                                    "maxLength": 200
                                },
                                "stages": {
                                    "type": "array",
                                    "items": {
                                        "type": "string"
                                    },
                                    "minItems": 1,
                                    "maxItems": 10
                                }
                            },
                            "required": ["summary", "stages"]
                        }
                    },
                    "required": ["name", "content", "workflow"]
                }
            })
        ];

        tools_json = Some(tools.clone());
        tool_choice_json = Some(serde_json::json!({
            "type": "tool",
            "name": "generate_workflow_prompt"
        }));

        request_body["tools"] = serde_json::json!(tools);
        request_body["tool_choice"] = serde_json::json!({
            "type": "tool",
            "name": "generate_workflow_prompt"
        });
    }

    // Log the request
    let _ = log_magic_operation(
        "API_REQUEST",
        &format!(
            "Provider: {}\n\
             Model: {}\n\
             Temperature: {}\n\
             Max Tokens: {}\n\
             Has Tools: {}\n\
             Has Tool Choice: {}\n",
            provider.display_name(),
            model_id,
            temperature,
            max_tokens,
            tools_json.is_some(),
            tool_choice_json.is_some()
        )
    );

    // Instantiate the LLM provider based on the model
    let llm_provider: Box<dyn LLMProviderTrait> = match provider {
        LLMProvider::Anthropic => Box::new(ClaudeProvider::new(api_key)),
        LLMProvider::Gemini => Box::new(GeminiProvider::new(api_key)),
        LLMProvider::OpenAI => Box::new(OpenAIProvider::new(api_key)),
    };

    // Create a dummy cancel receiver (magic operations don't support cancellation currently)
    // Keep _cancel_tx alive to prevent channel closure (dropping it signals cancellation)
    let (_cancel_tx, cancel_rx) = watch::channel(false);

    // Call the provider's API
    log::info!("🚀 [Magic Advanced] Calling {} API for {} operation", provider.display_name(), operation_type);
    let llm_response = llm_provider.call_api(
        messages,
        tools_json,
        Some(default_instruction.content.to_string()),
        tool_choice_json,
        cancel_rx
    ).await.map_err(|e| {
        let error_msg = format!("Magic operation request failed: {}", e);
        let _ = log_magic_operation("API_ERROR", &error_msg);
        error_msg
    })?;

    log::info!("✅ [Magic Advanced] Received response from {}", provider.display_name());

    // Log the response details
    let _ = log_magic_operation(
        "API_RESPONSE",
        &format!(
            "Content Length: {} characters\n\
             Tool Calls: {}\n\
             Has Thoughts: {}\n",
            llm_response.content.len(),
            llm_response.tool_calls.len(),
            llm_response.thoughts.is_some()
        )
    );

    // Extract content based on operation type
    if operation_type == "WorkspaceEnrich" || operation_type == "ConversationToPrompt" || operation_type == "ConversationToComponents" {
        let expected_tool_name = match operation_type.as_str() {
            "WorkspaceEnrich" => "enrich_workspace",
            "ConversationToPrompt" => "generate_workflow_prompt",
            "ConversationToComponents" => "generate_workflow_components",
            _ => return Err("Unknown structured operation".to_string()),
        };

        // Find the expected tool call in the response
        for tool_call in &llm_response.tool_calls {
            if tool_call.name == expected_tool_name {
                // Extract the structured JSON from tool input
                let json_string = serde_json::to_string(&tool_call.input)
                    .map_err(|e| format!("Failed to serialize: {}", e))?;

                let _ = log_magic_operation(
                    "FINAL_OUTPUT",
                    &format!("Tool Response (JSON):\n{}\n",
                        serde_json::to_string_pretty(&tool_call.input).unwrap_or_else(|_| json_string.clone()))
                );

                return Ok(json_string);
            }
        }
        return Err(format!("{} did not return expected tool response (tool: {})", operation_type, expected_tool_name));
    } else {
        // Normal text response
        let content = &llm_response.content;

        let _ = log_magic_operation(
            "FINAL_OUTPUT",
            &format!("Text Response:\n{}\n", content)
        );

        Ok(content.to_string())
    }
}

#[tauri::command]
pub fn get_magic_logs_directory(app: AppHandle) -> Result<String, String> {
    let app_dir = app.path().app_data_dir()
        .map_err(|e| format!("Failed to get app data directory: {}", e))?;
    
    let log_dir = app_dir.join("magic_logs");
    
    // Create directory if it doesn't exist
    if !log_dir.exists() {
        fs::create_dir_all(&log_dir)
            .map_err(|e| format!("Failed to create magic_logs directory: {}", e))?;
    }
    
    Ok(log_dir.to_string_lossy().to_string())
}