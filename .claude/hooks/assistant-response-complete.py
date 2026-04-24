#!/usr/bin/env python3
"""Assistant response complete hook - tracks completed AI responses."""

import json
import sys
from pathlib import Path
from datetime import datetime


def main():
    try:
        # Read hook input from stdin
        input_data = json.loads(sys.stdin.read())
        
        # Extract data
        session_id = input_data.get("session_id", "unknown")
        response = input_data.get("response", "")
        model_info = input_data.get("model", {})
        
        # Setup directories
        sessions_dir = Path(".claude/data/sessions")
        logs_dir = Path("logs")
        
        # Ensure directories exist
        sessions_dir.mkdir(parents=True, exist_ok=True)
        logs_dir.mkdir(parents=True, exist_ok=True)
        
        # Session file path
        session_file = sessions_dir / f"{session_id}.json"
        
        # Load existing session
        if session_file.exists():
            with open(session_file, "r") as f:
                session_data = json.load(f)
            
            # Track response statistics
            if "responses" not in session_data:
                session_data["responses"] = []
            
            # Add response metadata (not full text to save space)
            response_meta = {
                "timestamp": datetime.now().isoformat(),
                "length": len(response),
                "has_code": "```" in response,
                "has_commands": any(cmd in response for cmd in ["bash", "python", "npm", "git"]),
                "model": model_info.get("display_name", "Claude")
            }
            
            session_data["responses"].append(response_meta)
            session_data["responses"] = session_data["responses"][-20:]  # Keep last 20
            
            # Update session metadata
            session_data["last_response_at"] = datetime.now().isoformat()
            session_data["response_count"] = len(session_data["responses"])
            session_data["total_interactions"] = len(session_data.get("prompts", [])) + len(session_data["responses"])
            
            # Calculate session statistics
            if session_data["responses"]:
                code_responses = sum(1 for r in session_data["responses"] if r.get("has_code", False))
                session_data["stats"] = {
                    "code_responses": code_responses,
                    "total_responses": len(session_data["responses"]),
                    "avg_response_length": sum(r.get("length", 0) for r in session_data["responses"]) // len(session_data["responses"])
                }
            
            # Save updated session file
            with open(session_file, "w") as f:
                json.dump(session_data, f, indent=2)
            
            # Log response completion
            log_file = logs_dir / "assistant_response_complete.json"
            log_entry = {
                "timestamp": datetime.now().isoformat(),
                "session_id": session_id,
                "response_length": len(response),
                "has_code": "```" in response,
                "interaction_number": session_data.get("total_interactions", 0)
            }
            
            if log_file.exists():
                with open(log_file, "r") as f:
                    logs = json.load(f)
            else:
                logs = []
            
            logs.append(log_entry)
            logs = logs[-100:]  # Keep last 100 entries
            
            with open(log_file, "w") as f:
                json.dump(logs, f, indent=2)
        
        # Pass through input unchanged
        print(json.dumps(input_data))
        
    except Exception as e:
        # On error, still pass through input
        print(json.dumps(input_data if 'input_data' in locals() else {}))
        sys.stderr.write(f"assistant-response-complete hook error: {e}\n")
    
    sys.exit(0)


if __name__ == "__main__":
    main()