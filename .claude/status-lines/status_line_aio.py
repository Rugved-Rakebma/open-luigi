#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "python-dotenv",
# ]
# ///

import json
import os
import sys
import subprocess
from pathlib import Path
from datetime import datetime

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass  # dotenv is optional


def log_status_line(input_data, status_line_output, error_message=None):
    """Log status line event to logs directory."""
    # Ensure logs directory exists
    log_dir = Path("logs")
    log_dir.mkdir(parents=True, exist_ok=True)
    log_file = log_dir / 'status_line.json'
    
    # Read existing log data or initialize empty list
    if log_file.exists():
        with open(log_file, 'r') as f:
            try:
                log_data = json.load(f)
            except (json.JSONDecodeError, ValueError):
                log_data = []
    else:
        log_data = []
    
    # Create log entry with input data and generated output
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "version": "aio",
        "input_data": input_data,
        "status_line_output": status_line_output,
    }
    
    if error_message:
        log_entry["error"] = error_message
    
    # Append the log entry
    log_data.append(log_entry)
    
    # Write back to file with formatting
    with open(log_file, 'w') as f:
        json.dump(log_data, f, indent=2)


def get_git_branch():
    """Get current git branch if in a git repository."""
    try:
        result = subprocess.run(
            ['git', 'rev-parse', '--abbrev-ref', 'HEAD'],
            capture_output=True,
            text=True,
            timeout=2
        )
        if result.returncode == 0:
            return result.stdout.strip()
    except Exception:
        pass
    return None


def get_git_status():
    """Get git status indicators."""
    try:
        # Check if there are uncommitted changes
        result = subprocess.run(
            ['git', 'status', '--porcelain'],
            capture_output=True,
            text=True,
            timeout=2
        )
        if result.returncode == 0:
            changes = result.stdout.strip()
            if changes:
                lines = changes.split('\n')
                return f"±{len(lines)}"
    except Exception:
        pass
    return ""


def get_session_data(session_id):
    """Get session data including agent name and prompts."""
    session_file = Path(f".claude/data/sessions/{session_id}.json")
    
    if not session_file.exists():
        return None, f"Session file {session_file} does not exist"
    
    try:
        with open(session_file, 'r') as f:
            session_data = json.load(f)
            return session_data, None
    except Exception as e:
        return None, f"Error reading session file: {str(e)}"


def truncate_prompt(prompt, max_length=75):
    """Truncate prompt to specified length."""
    # Remove newlines and excessive whitespace
    prompt = ' '.join(prompt.split())
    
    if len(prompt) > max_length:
        return prompt[:max_length - 3] + "..."
    return prompt


def get_prompt_icon(prompt):
    """Get icon based on prompt type."""
    if prompt.startswith('/'):
        return "⚡"
    elif '?' in prompt:
        return "❓"
    elif any(word in prompt.lower() for word in ['create', 'write', 'add', 'implement', 'build']):
        return "💡"
    elif any(word in prompt.lower() for word in ['fix', 'debug', 'error', 'issue']):
        return "🐛"
    elif any(word in prompt.lower() for word in ['refactor', 'improve', 'optimize']):
        return "♻️"
    else:
        return "💬"


def generate_status_line(input_data):
    """Generate the multi-line status showing context and prompts."""
    lines = []
    
    # Extract basic info
    session_id = input_data.get('session_id', 'unknown')
    model_info = input_data.get('model', {})
    model_name = model_info.get('display_name', 'Claude')
    workspace = input_data.get('workspace', {})
    current_dir = workspace.get('current_dir', '')
    
    # Get session data for agent name and prompts
    session_data, error = get_session_data(session_id)
    
    if error:
        # Fallback to single line if no session data
        parts = []
        parts.append(f"\033[36m[{model_name}]\033[0m")  # Cyan
        
        if current_dir:
            dir_name = os.path.basename(current_dir)
            parts.append(f"\033[38;5;208m📦 {dir_name}\033[0m")  # Orange (256-color)
        
        git_branch = get_git_branch()
        if git_branch:
            git_status = get_git_status()
            git_info = f"🌿 {git_branch}"
            if git_status:
                git_info += f" {git_status}"
            parts.append(f"\033[38;5;70m{git_info}\033[0m")  # Green (256-color)
        
        status_line = " | ".join(parts)
        log_status_line(input_data, status_line, error)
        return status_line
    
    # Extract agent name and prompts
    agent_name = session_data.get('agent_name', 'Agent')
    prompts = session_data.get('prompts', [])
    
    # Build Line 1: Context bar
    parts = []
    
    # Model • Agent format with brighter cyan
    parts.append(f"\033[38;5;81m{model_name}\033[0m • \033[38;5;220m{agent_name}\033[0m")
    
    if current_dir:
        dir_name = os.path.basename(current_dir)
        parts.append(f"\033[38;5;208m📦 {dir_name}\033[0m")  # Orange (256-color)
    
    git_branch = get_git_branch()
    if git_branch:
        git_status = get_git_status()
        git_info = f"🌿 {git_branch}"
        if git_status:
            git_info += f" {git_status}"
        parts.append(f"\033[38;5;70m{git_info}\033[0m")  # Green (256-color)
    
    lines.append(" • ".join(parts))
    
    # Build Line 2: Current prompt (if exists)
    if prompts and len(prompts) > 0:
        current_prompt = prompts[-1]
        icon = get_prompt_icon(current_prompt)
        truncated = truncate_prompt(current_prompt, 75)
        # Build with parts like line 1 - each part with its own color
        prompt_parts = []
        prompt_parts.append(f"\033[0m{icon}\033[0m")  # Icon with reset (full color)
        prompt_parts.append(f"\033[90m{truncated}\033[0m")  # Text in gray
        lines.append(" ".join(prompt_parts))
        
        # Build Line 3: Previous prompt (if exists)
        if len(prompts) > 1:
            prev_prompt = prompts[-2]
            truncated = truncate_prompt(prev_prompt, 70)
            lines.append(f"⎿  \033[90m{truncated}\033[0m")  # Gray
    
    # Join all lines with newline
    status_line = "\n".join(lines)
    
    return status_line


def main():
    try:
        # Read JSON input from stdin
        input_data = json.loads(sys.stdin.read())
        
        # Generate status line
        status_line = generate_status_line(input_data)
        
        # Log the status line event
        log_status_line(input_data, status_line)
        
        # Output the status line (multi-line output)
        print(status_line)
        
        # Success
        sys.exit(0)
        
    except json.JSONDecodeError:
        # Handle JSON decode errors gracefully - output basic status
        print("\033[31m[Agent] [Claude] 📁 Unknown\033[0m")
        sys.exit(0)
    except Exception as e:
        # Handle any other errors gracefully - output basic status
        print(f"\033[31m[Agent] [Claude] 📁 Error: {str(e)}\033[0m")
        sys.exit(0)


if __name__ == '__main__':
    main()