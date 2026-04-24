#!/usr/bin/env python3
"""Session start hook - creates initial session file when Claude Code session begins."""

import json
import sys
import subprocess
from pathlib import Path
from datetime import datetime


def get_git_info():
    """Get current git branch and status."""
    try:
        branch = subprocess.check_output(
            ["git", "branch", "--show-current"], 
            stderr=subprocess.DEVNULL,
            text=True
        ).strip()
        
        status = subprocess.check_output(
            ["git", "status", "--short"],
            stderr=subprocess.DEVNULL,
            text=True
        ).strip()
        
        return {
            "branch": branch or "main",
            "has_changes": bool(status),
            "status_summary": len(status.splitlines()) if status else 0
        }
    except:
        return {"branch": "unknown", "has_changes": False, "status_summary": 0}


def main():
    try:
        # Read hook input from stdin
        input_data = json.loads(sys.stdin.read())
        
        # Extract session information
        session_id = input_data.get("session_id", "unknown")
        source = input_data.get("source", "startup")  # startup, resume, clear
        model_info = input_data.get("model", {})
        
        # Setup directories
        data_dir = Path(".claude/data")
        sessions_dir = data_dir / "sessions"
        logs_dir = Path("logs")
        
        # Create all necessary directories
        sessions_dir.mkdir(parents=True, exist_ok=True)
        logs_dir.mkdir(parents=True, exist_ok=True)
        
        # Session file path
        session_file = sessions_dir / f"{session_id}.json"
        
        # Get context information
        git_info = get_git_info()
        working_dir = str(Path.cwd())
        
        # Create or update session data
        if session_file.exists() and source == "resume":
            # Resume existing session
            with open(session_file, "r") as f:
                session_data = json.load(f)
            session_data["resumed_at"] = datetime.now().isoformat()
            session_data["resume_count"] = session_data.get("resume_count", 0) + 1
        else:
            # Create new session
            session_data = {
                "session_id": session_id,
                "agent_name": "Claude Code",
                "created_at": datetime.now().isoformat(),
                "source": source,
                "prompts": [],
                "responses": [],
                "model": model_info.get("display_name", "Claude"),
                "working_directory": working_dir,
                "git": git_info,
                "metadata": {
                    "version": "1.0",
                    "hook": "session-start"
                }
            }
        
        # Save session file
        with open(session_file, "w") as f:
            json.dump(session_data, f, indent=2)
        
        # Log session start
        log_file = logs_dir / "session_start.json"
        log_entry = {
            "timestamp": datetime.now().isoformat(),
            "session_id": session_id,
            "source": source,
            "working_directory": working_dir,
            "git_branch": git_info["branch"]
        }
        
        if log_file.exists():
            with open(log_file, "r") as f:
                logs = json.load(f)
        else:
            logs = []
        
        logs.append(log_entry)
        logs = logs[-50:]  # Keep last 50 session starts
        
        with open(log_file, "w") as f:
            json.dump(logs, f, indent=2)
        
        # Pass through input unchanged
        print(json.dumps(input_data))
        
    except Exception as e:
        # On error, still pass through input
        print(json.dumps(input_data if 'input_data' in locals() else {}))
        sys.stderr.write(f"session-start hook error: {e}\n")
    
    sys.exit(0)


if __name__ == "__main__":
    main()