use anyhow::Result;
use std::time::Instant;
use tauri::{AppHandle, Emitter};
use tokio::task::JoinSet;
use tokio::sync::watch;

use crate::models::interaction_events::{
    ToolExecutionTracker, ToolExecutionStartedEvent, ToolExecutionCompletedEvent, 
    InteractionEvent,
};
use crate::models::ToolCall;
use crate::mcp::MCPRegistry;

/// Manager for parallel tool execution with real-time status reporting
pub struct ToolExecutionManager {
    pub app_handle: AppHandle,
    pub conversation_id: i64,
}

impl ToolExecutionManager {
    pub fn new(app_handle: AppHandle, conversation_id: i64) -> Self {
        Self { app_handle, conversation_id }
    }

    /// Execute multiple tools in parallel with independent completion timing and cancellation support
    pub async fn execute_tools_parallel(
        &self,
        tool_calls: Vec<ToolCall>,
        desk_id: &str,
        mcp_registry: MCPRegistry,
        mut cancel_receiver: watch::Receiver<bool>,
    ) -> Result<Vec<ToolExecutionTracker>> {
        log::info!("⚡ Starting parallel execution of {} tools for desk: {}", tool_calls.len(), desk_id);

        if tool_calls.is_empty() {
            return Ok(vec![]);
        }

        // Create trackers for all tools
        let mut trackers: Vec<ToolExecutionTracker> = tool_calls
            .into_iter()
            .map(|call| ToolExecutionTracker::new(call.id, call.name, call.input))
            .collect();

        // Emit started events for all tools
        for tracker in &trackers {
            self.emit_tool_started_event(tracker.to_started_event(self.conversation_id)).await;
        }

        // Create a JoinSet for parallel execution
        let mut join_set = JoinSet::new();

        // Start all tool executions in parallel
        for (index, tracker) in trackers.iter().enumerate() {
            let desk_id = desk_id.to_string();
            let tool_name = tracker.tool_name.clone();
            let tool_use_id = tracker.tool_use_id.clone();
            let execution_id = tracker.execution_id.clone();
            let parameters = tracker.parameters.clone();
            let mcp_registry = mcp_registry.clone();
            let _app_handle = self.app_handle.clone();

            join_set.spawn(async move {
                let start = Instant::now();
                log::info!("🔨 Executing tool: {} (id: {})", tool_name, tool_use_id);

                let result = mcp_registry.call_namespaced_tool(&desk_id, &tool_name, parameters).await;
                
                let elapsed = start.elapsed().as_millis() as u64;
                
                let (success, result_data, error_message) = match result {
                    Ok(data) => {
                        log::info!("✅ Tool {} completed in {}ms", tool_name, elapsed);
                        (true, Some(data), None)
                    }
                    Err(e) => {
                        log::error!("❌ Tool {} failed: {}", tool_name, e);
                        (false, None, Some(e.to_string()))
                    }
                };

                // Return the completion data
                (index, execution_id, tool_use_id, tool_name, success, result_data, error_message, elapsed)
            });
        }

        // Collect results as they complete with cancellation support
        let mut completed_count = 0;
        let total_tools = trackers.len();

        loop {
            tokio::select! {
                // Check for cancellation
                _ = cancel_receiver.changed() => {
                    if *cancel_receiver.borrow() {
                        log::info!("🛑 Tool execution cancelled by user, aborting all tasks");
                        
                        // Abort all remaining tasks
                        join_set.abort_all();
                        
                        // Mark incomplete tools as cancelled
                        for (_index, tracker) in trackers.iter_mut().enumerate() {
                            if tracker.execution_time_ms == 0 {  // Not yet completed
                                tracker.mark_completed(false, None, Some("Cancelled by user".to_string()));
                                
                                // Emit cancellation event for this tool
                                let cancelled_event = ToolExecutionCompletedEvent {
                                    conversation_id: self.conversation_id,
                                    tool_execution_id: tracker.execution_id.clone(),
                                    tool_use_id: tracker.tool_use_id.clone(),
                                    tool_name: tracker.tool_name.clone(),
                                    success: false,
                                    result_data: None,
                                    error_message: Some("Cancelled by user".to_string()),
                                    execution_time_ms: tracker.execution_time_ms,
                                    completed_at: std::time::SystemTime::now()
                                        .duration_since(std::time::UNIX_EPOCH)
                                        .unwrap_or_default()
                                        .as_millis() as u64,
                                };
                                
                                self.emit_tool_completed_event(cancelled_event).await;
                            }
                        }
                        
                        return Err(anyhow::anyhow!("Tool execution cancelled by user"));
                    }
                }
                
                // Wait for tool completion
                Some(result) = join_set.join_next() => {
                    match result {
                        Ok((index, execution_id, tool_use_id, tool_name, success, result_data, error_message, elapsed)) => {
                            // Update the tracker
                            if let Some(tracker) = trackers.get_mut(index) {
                                tracker.mark_completed(success, result_data, error_message);
                            }

                            // Emit completion event
                            let completed_event = ToolExecutionCompletedEvent {
                                conversation_id: self.conversation_id,
                                tool_execution_id: execution_id,
                                tool_use_id,
                                tool_name: tool_name.clone(),
                                success,
                                result_data: trackers.get(index).and_then(|t| t.result_data.clone()),
                                error_message: trackers.get(index).and_then(|t| t.error_message.clone()),
                                execution_time_ms: elapsed,
                                completed_at: std::time::SystemTime::now()
                                    .duration_since(std::time::UNIX_EPOCH)
                                    .unwrap_or_default()
                                    .as_millis() as u64,
                            };

                            self.emit_tool_completed_event(completed_event).await;

                            completed_count += 1;
                            log::debug!("🏁 Tool execution progress: {}/{} completed", completed_count, total_tools);

                            // Check if all tools are done
                            if completed_count >= total_tools {
                                break;
                            }
                        }
                        Err(e) => {
                            log::error!("❌ Tool execution task failed: {}", e);
                        }
                    }
                }
                
                // All tasks completed
                else => break
            }
        }

        log::info!("✅ All {} tools completed execution", total_tools);
        Ok(trackers)
    }

    /// Emit tool execution started event
    async fn emit_tool_started_event(&self, event: ToolExecutionStartedEvent) {
        let interaction_event = InteractionEvent::ToolExecutionStarted(event);
        if let Err(e) = self.app_handle.emit("tool-execution-started", &interaction_event) {
            log::error!("Failed to emit tool started event: {}", e);
        }
    }

    /// Emit tool execution completed event
    async fn emit_tool_completed_event(&self, event: ToolExecutionCompletedEvent) {
        let interaction_event = InteractionEvent::ToolExecutionCompleted(event);
        if let Err(e) = self.app_handle.emit("tool-execution-completed", &interaction_event) {
            log::error!("Failed to emit tool completed event: {}", e);
        }
    }

}

/// Helper function to validate tool calls before execution
pub fn validate_tool_calls(tool_calls: &[ToolCall]) -> Result<()> {
    for tool_call in tool_calls {
        if tool_call.id.is_empty() {
            return Err(anyhow::anyhow!("Tool call missing ID"));
        }
        if tool_call.name.is_empty() {
            return Err(anyhow::anyhow!("Tool call missing name"));
        }
        // Additional validation can be added here
    }
    Ok(())
}

/// Helper function to get all tool results (including errors) for API calls
pub fn get_all_results(trackers: &[ToolExecutionTracker]) -> Vec<crate::llm::ToolResultForApi> {
    trackers.iter()
        .map(|tracker| tracker.into())
        .collect()
}