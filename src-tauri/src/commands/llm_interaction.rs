use anyhow::{Result, anyhow};
use serde_json::{json, Value};
use tauri::{AppHandle, State, Emitter};
use chrono;
use rand;
use std::sync::{Arc, Mutex};
use std::collections::HashMap;
use tokio::sync::watch;
use base64::Engine;

use crate::commands::settings::{get_api_key_for_provider, get_active_model};
use crate::commands::tool_execution::{ToolExecutionManager, validate_tool_calls, get_all_results};
use crate::commands::chat::{save_chat_message_item, ChatMessageItem, get_next_sequence, get_desk_by_id};
use crate::db::get_connection;
use rusqlite::params;
use crate::llm::{ToolResultForApi, LLMProvider, ClaudeProvider, GeminiProvider, OpenAIProvider};
use crate::mcp::MCPRegistry;
use crate::models::{LLMModel, LLMProvider as LLMProviderEnum};
use crate::models::interaction_events::{
    InteractionEvent, LLMContentEvent, LLMThoughtsEvent, InteractionCompleteEvent, 
    InteractionErrorEvent, InteractionErrorType, ToolExecutionTracker, ToolExecutionStatus,
    InteractionCancelledEvent,
};

/// Global state for managing active interactions and their cancellation
pub struct InteractionState {
    pub active_interactions: Arc<Mutex<HashMap<i64, watch::Sender<bool>>>>,
}

impl InteractionState {
    pub fn new() -> Self {
        Self {
            active_interactions: Arc::new(Mutex::new(HashMap::new())),
        }
    }
}

/// Main orchestration layer for LLM interaction chains
pub struct InteractionOrchestrator {
    llm_provider: Box<dyn LLMProvider>,
    tool_manager: ToolExecutionManager,
    desk_id: String,
    conversation_id: i64,
    interaction_round: u32,
    cancel_receiver: watch::Receiver<bool>,
    current_assistant_message_id: Option<String>,
}

/// Individual round within an interaction chain
#[derive(Debug, Clone)]
pub struct InteractionRound {
    pub tool_trackers: Vec<ToolExecutionTracker>,
    pub conversation_complete: bool,
}

impl InteractionOrchestrator {
    /// Create a new interaction orchestrator
    pub fn new(
        model: LLMModel,
        api_key: String,
        app_handle: AppHandle,
        desk_id: String,
        conversation_id: i64,
        cancel_receiver: watch::Receiver<bool>,
    ) -> Self {
        let llm_provider: Box<dyn LLMProvider> = match model.provider() {
            LLMProviderEnum::Anthropic => Box::new(ClaudeProvider::new(api_key)),
            LLMProviderEnum::Gemini => Box::new(GeminiProvider::new(api_key)),
            LLMProviderEnum::OpenAI => Box::new(OpenAIProvider::new(api_key)),
        };
        
        Self {
            llm_provider,
            tool_manager: ToolExecutionManager::new(app_handle, conversation_id),
            desk_id,
            conversation_id,
            interaction_round: 0,
            cancel_receiver,
            current_assistant_message_id: None,
        }
    }

    
    /// Execute a complete LLM interaction chain
    pub async fn execute_interaction_chain(
        &mut self,
        user_content: String,
        conversation_history: Vec<Value>,
        mcp_registry: &MCPRegistry,
        image_blocks: Vec<Value>,  // New parameter for image content blocks
    ) -> Result<InteractionCompleteEvent> {
        log::debug!("Starting interaction chain for desk: {} with {} images", self.desk_id, image_blocks.len());
        
        let mut rounds = Vec::new();
        let mut current_history = conversation_history;
        
        // Build the user message content - either string or array with images
        let message_content = if image_blocks.is_empty() {
            // Simple string content
            json!(user_content)
        } else {
            // Array of content blocks: text + images
            let mut content_blocks = vec![json!({
                "type": "text",
                "text": user_content
            })];
            // Add all image blocks
            for image_block in image_blocks {
                content_blocks.push(image_block);
            }
            json!(content_blocks)
        };
        
        // Add the new user message to the conversation history
        current_history.push(serde_json::json!({
            "role": "user",
            "content": message_content
        }));
        let mut total_tools_executed = 0;

        // Get available tools for this desk
        let namespaced_tools = mcp_registry.get_namespaced_tools(&self.desk_id).await
            .map_err(|e| anyhow!("Failed to get tools: {}", e))?;
        
        let tools = if !namespaced_tools.is_empty() {
            Some(self.llm_provider.convert_tools(&namespaced_tools))
        } else {
            None
        };

        // Get desk to fetch system prompt
        let desk = get_desk_by_id(&self.desk_id, &self.tool_manager.app_handle)
            .map_err(|e| anyhow!("Failed to get desk: {}", e))?
            .ok_or_else(|| anyhow!("Desk not found: {}", self.desk_id))?;

        let system_prompt = desk.system_prompt.filter(|s| !s.trim().is_empty());
        
        // Execute interaction rounds until completion
        loop {
            self.interaction_round += 1;
            log::debug!("Starting interaction round {}", self.interaction_round);

            // Call LLM Provider API with cancellation support
            let llm_response = self.llm_provider.call_api(
                current_history.clone(),
                tools.clone(),
                system_prompt.clone(),
                None, // No forced tool choice for regular interactions
                self.cancel_receiver.clone()
            ).await
                .map_err(|e| {
                    log::error!("❌ LLM API call failed in round {}: {}", self.interaction_round, e);
                    e
                })?;

            // Emit content event immediately
            let content_event = LLMContentEvent {
                conversation_id: self.conversation_id,
                content: llm_response.content.clone(),
                interaction_round: self.interaction_round,
                is_final: llm_response.tool_calls.is_empty(),
                thoughts: llm_response.thoughts.clone(),
            };
            self.emit_llm_content_event(content_event).await;

            // Save assistant message if it's final (no tools)
            if llm_response.tool_calls.is_empty() {
                let conn = get_connection(&self.tool_manager.app_handle).map_err(|e| anyhow!(e.to_string()))?;
                let sequence = get_next_sequence(&conn, self.conversation_id).map_err(|e| anyhow!(e.to_string()))?;
                
                save_chat_message_item(
                    ChatMessageItem {
                        item_id: format!("assistant_{}_{}", chrono::Utc::now().timestamp_millis(), self.interaction_round),
                        conversation_id: self.conversation_id,
                        item_type: "assistant".to_string(),
                        sequence,
                        round_number: Some(self.interaction_round as i64),
                        content: Some(llm_response.content.clone()),
                        thoughts: llm_response.thoughts.clone(),
                        tool_name: None,
                        tool_use_id: None,
                        execution_id: None,
                        parameters: None,
                        result: None,
                        error: None,
                        execution_time_ms: None,
                        level: None,
                        file_resource_ids: None,
                        created_at: chrono::Utc::now().to_rfc3339(),
                    },
                    self.tool_manager.app_handle.clone()
                ).map_err(|e| anyhow!("Failed to save assistant message: {}", e))?;
            }

            // Emit thoughts event if different from main content
            if let Some(thoughts) = &llm_response.thoughts {
                let thoughts_event = LLMThoughtsEvent {
                    conversation_id: self.conversation_id,
                    thoughts: thoughts.clone(),
                    interaction_round: self.interaction_round,
                };
                self.emit_llm_thoughts_event(thoughts_event).await;
            }

            let has_tools = !llm_response.tool_calls.is_empty();
            let mut tool_trackers = Vec::new();

            // Execute tools if present
            if has_tools {
                // Save assistant message with tools before execution
                let conn = get_connection(&self.tool_manager.app_handle).map_err(|e| anyhow!(e.to_string()))?;
                let sequence = get_next_sequence(&conn, self.conversation_id).map_err(|e| anyhow!(e.to_string()))?;
                
                let assistant_message_id = format!("assistant_{}_{}", chrono::Utc::now().timestamp_millis(), self.interaction_round);
                self.current_assistant_message_id = Some(assistant_message_id.clone());
                
                save_chat_message_item(
                    ChatMessageItem {
                        item_id: assistant_message_id,
                        conversation_id: self.conversation_id,
                        item_type: "assistant".to_string(),
                        sequence,
                        round_number: Some(self.interaction_round as i64),
                        content: Some(llm_response.content.clone()),
                        thoughts: llm_response.thoughts.clone(),
                        tool_name: None,
                        tool_use_id: None,
                        execution_id: None,
                        parameters: None,
                        result: None,
                        error: None,
                        execution_time_ms: None,
                        level: None,
                        file_resource_ids: None,
                        created_at: chrono::Utc::now().to_rfc3339(),
                    },
                    self.tool_manager.app_handle.clone()
                ).map_err(|e| anyhow!("Failed to save assistant message with tools: {}", e))?;

                // Convert provider ToolCall to models ToolCall
                let model_tool_calls: Vec<crate::models::ToolCall> = llm_response.tool_calls.iter().map(|tc| {
                    crate::models::ToolCall {
                        id: tc.id.clone(),
                        name: tc.name.clone(),
                        input: tc.input.clone(),
                    }
                }).collect();
                
                // Validate tool calls first
                validate_tool_calls(&model_tool_calls)
                    .map_err(|e| anyhow!("Invalid tool calls: {}", e))?;

                // Execute tools in parallel with cancellation support
                match self.tool_manager.execute_tools_parallel(
                    model_tool_calls.clone(),
                    &self.desk_id,
                    mcp_registry.clone(),
                    self.cancel_receiver.clone(),
                ).await {
                    Ok(trackers) => {
                        tool_trackers = trackers;
                    }
                    Err(e) => {
                        if e.to_string().contains("cancelled") {
                            log::debug!("Tool execution cancelled in round {}", self.interaction_round);
                            
                            // Count how many tools were actually cancelled
                            let cancelled_tools = tool_trackers.iter()
                                .filter(|t| t.error_message.as_deref() == Some("Cancelled by user"))
                                .count() as u32;
                            
                            // Emit cancellation event with accurate count
                            self.emit_interaction_cancelled_event(cancelled_tools).await;
                            
                            return Err(e);
                        } else {
                            log::error!("❌ Tool execution failed in round {}: {}", self.interaction_round, e);
                            return Err(e);
                        }
                    }
                }

                total_tools_executed += tool_trackers.len();
                
                // Save tool execution results to database
                for tracker in &tool_trackers {
                    let conn = get_connection(&self.tool_manager.app_handle).map_err(|e| anyhow!(e.to_string()))?;
                    let sequence = get_next_sequence(&conn, self.conversation_id).map_err(|e| anyhow!(e.to_string()))?;
                    
                    let (result_json, error_msg) = match tracker.status {
                        ToolExecutionStatus::Success => (
                            tracker.result_data.as_ref().map(|data| serde_json::to_string(data).unwrap_or_default()),
                            None
                        ),
                        ToolExecutionStatus::Error => (None, tracker.error_message.clone()),
                    };
                    
                    save_chat_message_item(
                        ChatMessageItem {
                            item_id: format!("tool_exec_{}", tracker.execution_id),
                            conversation_id: self.conversation_id,
                            item_type: "tool_execution".to_string(),
                            sequence,
                            round_number: Some(self.interaction_round as i64),
                            content: None,
                            thoughts: None,
                            tool_name: Some(tracker.tool_name.clone()),
                            tool_use_id: Some(tracker.tool_use_id.clone()),
                            execution_id: Some(tracker.execution_id.clone()),
                            parameters: Some(serde_json::to_string(&tracker.parameters).unwrap_or_default()),
                            result: result_json,
                            error: error_msg,
                            execution_time_ms: Some(tracker.execution_time_ms as i64),
                            level: None,
                            file_resource_ids: None,
                            created_at: chrono::Utc::now().to_rfc3339(),
                        },
                        self.tool_manager.app_handle.clone()
                    ).map_err(|e| anyhow!("Failed to save tool execution: {}", e))?;
                }

                // Add assistant's response with tool calls to conversation  
                let assistant_content_blocks = self.llm_provider.reconstruct_content(
                    &llm_response.content, 
                    &llm_response.tool_calls
                );
                
                // Wrap content blocks in a proper message structure
                current_history.push(serde_json::json!({
                    "role": "assistant",
                    "content": assistant_content_blocks
                }));

                // Add tool results to conversation
                let tool_results: Vec<ToolResultForApi> = get_all_results(&tool_trackers);
                let tool_result_content: Vec<serde_json::Value> = convert_tool_results_for_api(&tool_results);
                
                current_history.push(serde_json::json!({
                    "role": "user",
                    "content": tool_result_content
                }));
                
                // Clear the assistant message ID after tools complete
                self.current_assistant_message_id = None;
            } else {
                // No tools needed, conversation is complete
                current_history.push(serde_json::json!({
                    "role": "assistant",
                    "content": llm_response.content
                }));
            }

            // Create round record
            let round = InteractionRound {
                tool_trackers: tool_trackers.clone(),
                conversation_complete: !has_tools,
            };
            rounds.push(round);

            // Check if conversation is complete
            if !has_tools {
                log::debug!("Interaction chain complete after {} rounds", self.interaction_round);
                break;
            }

            // Prevent infinite loops
            if self.interaction_round >= 15 {
                log::warn!("⚠️ Interaction chain terminated after 15 rounds to prevent infinite loops");
                break;
            }
        }

        // Create tool summaries from all rounds
        let mut all_tool_summaries = Vec::new();
        for round in &rounds {
            for tracker in &round.tool_trackers {
                all_tool_summaries.push(tracker.to_summary());
            }
        }

        // Emit completion event
        let completion_event = InteractionCompleteEvent {
            conversation_id: self.conversation_id,
            total_rounds: self.interaction_round,
            total_tools_executed: total_tools_executed as u32,
            conversation_complete: rounds.last()
                .map(|r| r.conversation_complete)
                .unwrap_or(true),
            tool_summary: all_tool_summaries.clone(),
        };

        self.emit_interaction_complete_event(completion_event.clone()).await;

        // Log summary
        let success_count = all_tool_summaries.iter().filter(|s| matches!(s.status, ToolExecutionStatus::Success)).count();
        let error_count = all_tool_summaries.iter().filter(|s| matches!(s.status, ToolExecutionStatus::Error)).count();
        crate::logging::log_interaction_complete(
            self.interaction_round as i64,
            total_tools_executed as u32,
            success_count,
            error_count
        );

        Ok(completion_event)
    }

    /// Emit LLM content received event
    async fn emit_llm_content_event(&self, event: LLMContentEvent) {
        let interaction_event = InteractionEvent::LlmContentReceived(event);
        if let Err(e) = self.tool_manager.app_handle.emit("llm-content-received", &interaction_event) {
            log::error!("Failed to emit LLM content event: {}", e);
        }
    }

    /// Emit LLM thoughts received event
    async fn emit_llm_thoughts_event(&self, event: LLMThoughtsEvent) {
        let interaction_event = InteractionEvent::LlmThoughtsReceived(event);
        if let Err(e) = self.tool_manager.app_handle.emit("llm-thoughts-received", &interaction_event) {
            log::error!("Failed to emit LLM thoughts event: {}", e);
        }
    }

    /// Emit interaction complete event
    async fn emit_interaction_complete_event(&self, event: InteractionCompleteEvent) {
        let interaction_event = InteractionEvent::InteractionComplete(event);
        if let Err(e) = self.tool_manager.app_handle.emit("interaction-complete", &interaction_event) {
            log::error!("Failed to emit interaction complete event: {}", e);
        }
    }

    /// Emit interaction error event
    async fn emit_interaction_error_event(&self, error: String, error_type: InteractionErrorType, context: Option<String>) {
        // Save system error message to database
        if let Ok(conn) = get_connection(&self.tool_manager.app_handle) {
            if let Ok(sequence) = get_next_sequence(&conn, self.conversation_id) {
                let _ = save_chat_message_item(
                    ChatMessageItem {
                        item_id: format!("system_{}", chrono::Utc::now().timestamp_millis()),
                        conversation_id: self.conversation_id,
                        item_type: "system".to_string(),
                        sequence,
                        round_number: Some(self.interaction_round as i64),
                        content: Some(error.clone()),
                        thoughts: None,
                        tool_name: None,
                        tool_use_id: None,
                        execution_id: None,
                        parameters: None,
                        result: None,
                        error: None,
                        execution_time_ms: None,
                        level: Some("error".to_string()),
                        file_resource_ids: None,
                        created_at: chrono::Utc::now().to_rfc3339(),
                    },
                    self.tool_manager.app_handle.clone()
                );
            }
        }

        let error_event = InteractionErrorEvent {
            conversation_id: self.conversation_id,
            error,
            error_type,
            interaction_round: self.interaction_round,
            context,
        };
        let interaction_event = InteractionEvent::InteractionError(error_event);
        if let Err(e) = self.tool_manager.app_handle.emit("interaction-error", &interaction_event) {
            log::error!("Failed to emit interaction error event: {}", e);
        }
    }
    
    async fn emit_interaction_cancelled_event(&self, cancelled_tools: u32) {
        // Save cancellation message to database
        if let Ok(conn) = get_connection(&self.tool_manager.app_handle) {
            if let Ok(sequence) = get_next_sequence(&conn, self.conversation_id) {
                let _ = save_chat_message_item(
                    ChatMessageItem {
                        item_id: format!("cancel_{}", chrono::Utc::now().timestamp_millis()),
                        conversation_id: self.conversation_id,
                        item_type: "system".to_string(),
                        sequence,
                        round_number: Some(self.interaction_round as i64),
                        content: Some("User cancelled interaction".to_string()),
                        thoughts: None,
                        tool_name: None,
                        tool_use_id: None,
                        execution_id: None,
                        parameters: None,
                        result: None,
                        error: None,
                        execution_time_ms: None,
                        level: None,
                        file_resource_ids: None,
                        created_at: chrono::Utc::now().to_rfc3339(),
                    },
                    self.tool_manager.app_handle.clone()
                );
            }
        }
        
        let event = InteractionCancelledEvent {
            conversation_id: self.conversation_id,
            interaction_round: self.interaction_round,
            cancelled_tools,
        };
        
        let interaction_event = InteractionEvent::InteractionCancelled(event);
        let _ = self.tool_manager.app_handle.emit("interaction-cancelled", &interaction_event);
    }
    
}

/// Primary command entry point for LLM interactions
#[tauri::command]
pub async fn execute_llm_interaction(
    content: String,
    file_resource_ids: Vec<String>,
    conversation_id: i64,
    conversation_history: Vec<Value>,
    desk_id: String,
    app: AppHandle,
    mcp_registry: State<'_, MCPRegistry>,
    interaction_state: State<'_, InteractionState>,
) -> Result<InteractionCompleteEvent, String> {
    log::info!("🚀 Executing LLM interaction for desk: {} conversation: {} with {} files",
        desk_id, conversation_id, file_resource_ids.len());

    // Fetch file resources if any - handle text and images differently
    let mut file_text_contents = Vec::new();
    let mut file_image_blocks = Vec::new();
    let mut attached_file_names = Vec::new();

    for resource_id in &file_resource_ids {
        // Get from our simple resources table
        let conn = get_connection(&app).map_err(|e| e.to_string())?;
        
        log::debug!("Looking for resource with ID: {}", resource_id);
        
        // Clean single query
        let resource_result = conn.query_row(
            "SELECT name, resource_type, path, file_type, is_available FROM resources WHERE id = ?1",
            params![resource_id],
            |row| Ok((
                row.get::<_, String>(0)?, // name
                row.get::<_, String>(1)?, // resource_type
                row.get::<_, Option<String>>(2)?, // path
                row.get::<_, Option<String>>(3)?, // file_type
                row.get::<_, bool>(4)? // is_available
            ))
        );
        
        match resource_result {
            Ok((name, resource_type, path, file_type, is_available)) => {
                // Track the file name for logging
                attached_file_names.push(name.clone());
                log::debug!("Found resource: name={}, type={}, path={:?}, file_type={:?}",
                    name, resource_type, path, file_type);
                if resource_type == "file_path" {
                    // Check if file is still available
                    if !is_available {
                        log::warn!("⚠️ File no longer available: {}", name);
                        file_text_contents.push(format!("--- File: {} ---\n[File no longer available at original location]", name));
                        continue;
                    }
                    
                    if let Some(path_str) = path {
                        use std::path::Path;
                        let path = Path::new(&path_str);
                        
                        // Verify file still exists (double check)
                        if !path.exists() {
                            log::warn!("⚠️ File not found: {}", path_str);
                            file_text_contents.push(format!("--- File: {} ---\n[File not found]", name));
                            continue;
                        }
                        
                        // Use stored file_type instead of re-detecting
                        match file_type.as_deref() {
                            Some("image") => {
                                // Read as bytes and base64 encode for Claude
                                match std::fs::read(&path) {
                                    Ok(bytes) => {
                                        use base64::Engine;
                                        let base64_data = base64::engine::general_purpose::STANDARD.encode(&bytes);
                                        
                                        // Use stored mime_type or detect from extension
                                        let mime_type = match path.extension().and_then(|s| s.to_str()).map(|s| s.to_lowercase()).as_deref() {
                                            Some("png") => "image/png",
                                            Some("gif") => "image/gif",
                                            Some("webp") => "image/webp",
                                            _ => "image/jpeg",
                                        };
                                        
                                        // Add as image content block for Claude
                                        file_image_blocks.push(json!({
                                            "type": "image",
                                            "source": {
                                                "type": "base64",
                                                "media_type": mime_type,
                                                "data": base64_data
                                            }
                                        }));
                                        log::debug!("Added image: {} ({})", name, path_str);
                                    }
                                    Err(e) => {
                                        log::warn!("⚠️ Could not read image file {}: {}", path_str, e);
                                        file_text_contents.push(format!("--- File: {} (image could not be read: {}) ---", name, e));
                                    }
                                }
                            }
                            Some("text") => {
                                // Read as text
                                match std::fs::read_to_string(&path) {
                                    Ok(content) => {
                                        log::debug!("Loaded text file: {} ({})", name, path_str);
                                        file_text_contents.push(format!("--- File: {} ---\n{}", name, content));
                                    }
                                    Err(e) => {
                                        log::warn!("⚠️ Could not read text file {}: {}", path_str, e);
                                        file_text_contents.push(format!("--- File: {} (could not be read: {}) ---", name, e));
                                    }
                                }
                            }
                            Some("pdf") => {
                                // PDF files are supported by Claude's Vision API
                                match std::fs::read(&path) {
                                    Ok(bytes) => {
                                        let base64_data = base64::engine::general_purpose::STANDARD.encode(&bytes);
                                        // Add as document content block for Claude Vision API
                                        file_image_blocks.push(json!({
                                            "type": "document",
                                            "source": {
                                                "type": "base64",
                                                "media_type": "application/pdf",
                                                "data": base64_data
                                            }
                                        }));
                                        log::debug!("Added PDF document: {} ({})", name, path_str);
                                    }
                                    Err(e) => {
                                        log::warn!("⚠️ Could not read PDF file {}: {}", path_str, e);
                                        file_text_contents.push(format!("--- File: {} (PDF could not be read: {}) ---", name, e));
                                    }
                                }
                            }
                            Some("data") => {
                                // Data files - read as text but with special handling hint
                                match std::fs::read_to_string(&path) {
                                    Ok(content) => {
                                        log::debug!("Loaded data file: {} ({})", name, path_str);
                                        // Add a hint that this is structured data
                                        let file_ext = path.extension().and_then(|s| s.to_str()).unwrap_or("");
                                        let data_hint = match file_ext {
                                            "csv" => "CSV data",
                                            "tsv" => "TSV data", 
                                            "json" => "JSON data",
                                            _ => "data file"
                                        };
                                        file_text_contents.push(format!("--- File: {} ({}) ---\n{}", name, data_hint, content));
                                    }
                                    Err(e) => {
                                        log::warn!("⚠️ Could not read data file {}: {}", path_str, e);
                                        file_text_contents.push(format!("--- File: {} (could not be read: {}) ---", name, e));
                                    }
                                }
                            }
                            Some("binary") | _ => {
                                // Binary file or unknown type
                                log::debug!("Binary file: {} ({})", name, path_str);
                                file_text_contents.push(format!("--- File: {} ---\n[Binary file - cannot display content]", name));
                            }
                        }
                    }
                } else {
                    log::warn!("⚠️ Resource type '{}' is not 'file_path', skipping", resource_type);
                }
            }
            Err(e) => {
                log::warn!("⚠️ Resource not found in database: {} - Error: {:?}", resource_id, e);
            }
        }
    }

    // Log attached resources summary
    if !attached_file_names.is_empty() {
        log::info!("📎 Attached resources ({}):", attached_file_names.len());
        for (i, name) in attached_file_names.iter().enumerate() {
            if i < 10 {  // Limit to first 10 to avoid spam
                log::info!("  └─ {}", name);
            }
        }
        if attached_file_names.len() > 10 {
            log::info!("  └─ ... and {} more", attached_file_names.len() - 10);
        }
    }

    // Get active model
    let model = get_active_model(app.clone())
        .map_err(|e| {
            log::error!("❌ Failed to get active model: {}", e);
            format!("Failed to get active model: {}", e)
        })?;
    
    // Get appropriate API key based on model's provider
    let api_key = get_api_key_for_provider(&app, model.provider())
        .map_err(|e| {
            log::error!("❌ Failed to get {} API key: {}", model.provider().display_name(), e);
            format!("Failed to get {} API key: {}", model.provider().display_name(), e)
        })?;

    // Add timestamp prefix and file contents to user message
    let now = chrono::Local::now();
    let mut full_content = format!(
        "[{}] - {}",
        now.format("%Y-%m-%d %H:%M:%S"),
        content
    );
    
    // Append text file contents to the message
    if !file_text_contents.is_empty() {
        full_content.push_str("\n\n");
        for file_content in file_text_contents {
            full_content.push_str(&file_content);
            full_content.push_str("\n\n");
        }
    }
    
    let timestamped_content = full_content;
    
    // Store image blocks to pass to orchestrator
    let image_blocks = file_image_blocks;
    
    log::debug!("Added timestamp prefix to user message");
    
    // Save user message to database (with original content, not timestamped)
    {
        let conn = get_connection(&app).map_err(|e| e.to_string())?;
        let sequence = get_next_sequence(&conn, conversation_id).map_err(|e| e.to_string())?;
        
        // Serialize file resource IDs to JSON if any
        let file_resource_ids_json = if !file_resource_ids.is_empty() {
            Some(serde_json::to_string(&file_resource_ids).unwrap_or_else(|_| "[]".to_string()))
        } else {
            None
        };
        
        save_chat_message_item(
            ChatMessageItem {
                item_id: format!("user_{}_{}", chrono::Utc::now().timestamp_millis(), rand::random::<u32>()),
                conversation_id,
                item_type: "user".to_string(),
                sequence,
                round_number: None,
                content: Some(content.clone()),
                thoughts: None,
                tool_name: None,
                tool_use_id: None,
                execution_id: None,
                parameters: None,
                result: None,
                error: None,
                execution_time_ms: None,
                level: None,
                file_resource_ids: file_resource_ids_json,
                created_at: chrono::Utc::now().to_rfc3339(),
            },
            app.clone()
        ).map_err(|e| {
            log::error!("❌ Failed to save user message: {}", e);
            format!("Failed to save user message: {}", e)
        })?;
    }

    // Check if an interaction is already running for this conversation
    {
        let active = interaction_state.active_interactions.lock().unwrap();
        if active.contains_key(&conversation_id) {
            log::warn!("⚠️ Interaction already in progress for conversation: {}", conversation_id);
            return Err("An interaction is already in progress for this conversation. Please wait for it to complete or cancel it first.".to_string());
        }
    }
    
    // Create cancellation channel and register it
    let (cancel_sender, cancel_receiver) = watch::channel(false);
    {
        let mut active = interaction_state.active_interactions.lock().unwrap();
        active.insert(conversation_id, cancel_sender);
    }
    
    // Create orchestrator with the active model (file contents already appended to message)
    let mut orchestrator = InteractionOrchestrator::new(model, api_key, app.clone(), desk_id.clone(), conversation_id, cancel_receiver);

    // Execute interaction chain with timestamped user message and image blocks
    let result = orchestrator.execute_interaction_chain(timestamped_content, conversation_history, &mcp_registry, image_blocks).await;
    
    // Clean up cancellation state
    {
        let mut active = interaction_state.active_interactions.lock().unwrap();
        active.remove(&conversation_id);
    }
    
    match result {
        Ok(completion_event) => {
            log::debug!("Interaction completed successfully for desk: {}", desk_id);
            Ok(completion_event)
        }
        Err(e) => {
            // Check if it was cancelled
            if e.to_string().contains("cancelled") {
                log::debug!("Interaction cancelled for desk: {}", desk_id);
                // Don't emit cancellation event here - orchestrator already emitted it when cancellation was detected
                Err("Interaction cancelled".to_string())
            } else {
                let error_msg = format!("Interaction failed: {}", e);
                log::error!("❌ {}", error_msg);
                
                // Emit error event
                orchestrator.emit_interaction_error_event(
                    e.to_string(),
                    if e.to_string().contains("API") {
                        InteractionErrorType::ApiError
                    } else if e.to_string().contains("tool") {
                        InteractionErrorType::ToolError
                    } else {
                        InteractionErrorType::Unknown
                    },
                    Some(format!("Desk: {}", desk_id)),
                ).await;

                Err(error_msg)
            }
        }
    }
}

/// Cancel an active LLM interaction
#[tauri::command]
pub async fn cancel_llm_interaction(
    conversation_id: i64,
    interaction_state: State<'_, InteractionState>,
) -> Result<(), String> {
    log::debug!("Cancelling interaction for conversation: {}", conversation_id);
    
    let active = interaction_state.active_interactions.lock().unwrap();
    if let Some(cancel_sender) = active.get(&conversation_id) {
        let _ = cancel_sender.send(true);
        Ok(())
    } else {
        Err("No active interaction found for this conversation".to_string())
    }
}

/// Convert tool results to the format expected by Claude's API
fn convert_tool_results_for_api(tool_results: &[ToolResultForApi]) -> Vec<serde_json::Value> {
    tool_results.iter().map(|result| {
        // Create content array with text block for Claude API
        let content = if let Some(data) = &result.data {
            vec![serde_json::json!({
                "type": "text",
                "text": serde_json::to_string_pretty(data).unwrap_or_else(|_| "Failed to serialize result".to_string())
            })]
        } else if let Some(error) = &result.error {
            vec![serde_json::json!({
                "type": "text",
                "text": error.clone()
            })]
        } else {
            vec![serde_json::json!({
                "type": "text",
                "text": "No result data"
            })]
        };
        
        serde_json::json!({
            "type": "tool_result",
            "tool_use_id": result.tool_use_id,
            "content": content,
            "is_error": result.error.is_some()
        })
    }).collect()
}
