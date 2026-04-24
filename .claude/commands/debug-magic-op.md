---
name: look_bts
description: Look Behind The Scenes - Analyze dashboard generation logs and debug issues
---

Analyze the dashboard generation logs to understand what's happening behind the scenes. This command investigates the complete flow from input to output.

## Usage
Type `/look_bts` to analyze the most recent dashboard generation, or `/look_bts <conversation_id>` for a specific conversation.

## What This Command Does

1. **Locates Dashboard Logs**: Finds the dashboard_logs directory at `~/Library/Application Support/com.openluigi.app/dashboard_logs/`

2. **Analyzes Log Files**: For the most recent (or specified) dashboard generation, examines:
   - `*_genui_style.md` - The GenUI output style instructions sent to the LLM
   - `*_conversation_context.md` - The conversation history used as input
   - `*_prompt.txt` - The actual prompt sent to the LLM
   - `*_system_prompt.txt` - The complete system prompt with GenUI instructions
   - `*_raw_llm_response.txt` - The raw response from Claude
   - `*_raw_llm_json.json` - The full JSON response including metadata
   - `*_extracted_html.html` - The final extracted HTML

3. **Identifies Issues**: Looks for common problems:
   - Missing HTML tags in response
   - Incorrect formatting (markdown instead of HTML)
   - Truncated responses
   - GenUI instructions not being followed
   - Code block wrapping issues

4. **Generates Report**: Returns a structured analysis with:
   - Summary of what was found
   - Issues identified
   - Specific problems in the LLM response
   - Recommendations for fixes

## Debug Context

We're debugging the dashboard generation system that:
1. Takes a conversation from the Open Luigi app
2. Loads the GenUI output style from `/output-styles/genui.md`
3. Appends GenUI instructions to the system prompt
4. Sends the conversation context to Claude with instructions to generate a complete HTML dashboard
5. Extracts the HTML from Claude's response
6. Displays it in an iframe preview

The GenUI style should instruct Claude to:
- Generate complete HTML5 documents
- Include embedded CSS styling
- Use specific color palettes and modern design
- Create self-contained dashboards with no external dependencies

## Expected Output Structure

The subagent should return a report like:
```
DASHBOARD GENERATION ANALYSIS REPORT
====================================

Conversation ID: [ID]
Timestamp: [When generated]
Log Files Found: [List of files]

SYSTEM PROMPT ANALYSIS:
- GenUI instructions present: Yes/No
- Instructions length: X characters
- Key directives found: [List]

LLM RESPONSE ANALYSIS:
- Response size: X characters
- Contains HTML: Yes/No
- HTML structure: Complete/Partial/Missing
- Code blocks found: Yes/No
- Response format: HTML/Markdown/Mixed

ISSUES IDENTIFIED:
1. [Specific issue with evidence]
2. [Another issue if found]

EXTRACTED HTML:
- Successfully extracted: Yes/No
- HTML size: X characters
- Valid HTML5: Yes/No
- Self-contained: Yes/No

RECOMMENDATIONS:
- [Specific fix suggestion]
- [Another recommendation]
```

This helps us understand if:
- The GenUI instructions are being properly sent
- Claude is following the instructions
- The HTML extraction is working correctly
- Any specific issues are causing dashboard generation failures