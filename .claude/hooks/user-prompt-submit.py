#!/usr/bin/env python3
"""User prompt submit hook - updates session file with each user prompt."""

import json
import sys
from pathlib import Path
from datetime import datetime


def truncate_prompt(prompt, max_length=200):
    """Truncate long prompts for logging."""
    if len(prompt) > max_length:
        return prompt[:max_length-3] + "..."
    return prompt


def main():
    try:
        # Read hook input from stdin
        input_data = json.loads(sys.stdin.read())
        
        # Extract data
        session_id = input_data.get("session_id", "unknown")
        prompt = input_data.get("prompt", "")
        model_info = input_data.get("model", {})
        
        # Setup directories
        sessions_dir = Path(".claude/data/sessions")
        logs_dir = Path("logs")
        
        # Ensure directories exist
        sessions_dir.mkdir(parents=True, exist_ok=True)
        logs_dir.mkdir(parents=True, exist_ok=True)
        
        # Session file path
        session_file = sessions_dir / f"{session_id}.json"
        
        # Load existing session or create minimal one
        if session_file.exists():
            with open(session_file, "r") as f:
                session_data = json.load(f)
        else:
            # Create minimal session if doesn't exist
            session_data = {
                "session_id": session_id,
                "agent_name": "Claude Code",
                "created_at": datetime.now().isoformat(),
                "prompts": [],
                "responses": [],
                "model": model_info.get("display_name", "Claude"),
                "metadata": {}
            }
        
        # Add prompt to history if not empty
        if prompt.strip():
            # Add to prompts array
            session_data["prompts"].append(prompt)
            
            # Keep only last 20 prompts for performance
            session_data["prompts"] = session_data["prompts"][-20:]
            
            # Update metadata
            session_data["last_updated"] = datetime.now().isoformat()
            session_data["prompt_count"] = len(session_data["prompts"])
            
            # Update model info if provided
            if model_info:
                session_data["model"] = model_info.get("display_name", session_data.get("model", "Claude"))
            
            # Determine agent name based on prompts (can be customized)
            if any(word in prompt.lower() for word in ["code", "implement", "debug", "fix"]):
                session_data["agent_name"] = "Coder"
            elif any(word in prompt.lower() for word in ["analyze", "explain", "review"]):
                session_data["agent_name"] = "Analyst"
            elif any(word in prompt.lower() for word in ["test", "verify", "check"]):
                session_data["agent_name"] = "Tester"
            elif prompt.startswith("/"):
                session_data["agent_name"] = "Commander"
            else:
                session_data["agent_name"] = "Assistant"
        
        # Save updated session file
        with open(session_file, "w") as f:
            json.dump(session_data, f, indent=2)
        
        # Log to user_prompt_submit.json for debugging
        log_file = logs_dir / "user_prompt_submit.json"
        log_entry = {
            "timestamp": datetime.now().isoformat(),
            "session_id": session_id,
            "prompt": truncate_prompt(prompt, 200),
            "prompt_number": session_data.get("prompt_count", 0),
            "agent_name": session_data.get("agent_name", "Claude Code")
        }
        
        # Load existing logs or create new
        if log_file.exists():
            with open(log_file, "r") as f:
                logs = json.load(f)
        else:
            logs = []
        
        logs.append(log_entry)
        logs = logs[-100:]  # Keep last 100 entries
        
        with open(log_file, "w") as f:
            json.dump(logs, f, indent=2)
        
        # Also maintain a chat.json with the latest conversation
        chat_file = logs_dir / "chat.json"
        chat_data = {
            "session_id": session_id,
            "timestamp": datetime.now().isoformat(),
            "current_prompt": prompt,
            "prompt_count": session_data.get("prompt_count", 0),
            "agent_name": session_data.get("agent_name", "Claude Code"),
            "recent_prompts": session_data.get("prompts", [])[-5:]  # Last 5 prompts
        }
        
        with open(chat_file, "w") as f:
            json.dump(chat_data, f, indent=2)
        
        # Pass through input unchanged (hooks must be transparent)
        print(json.dumps(input_data))
        
    except Exception as e:
        # On error, still pass through input
        print(json.dumps(input_data if 'input_data' in locals() else {}))
        sys.stderr.write(f"user-prompt-submit hook error: {e}\n")
    
    sys.exit(0)


if __name__ == "__main__":
    main()