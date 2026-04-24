#!/bin/bash

# Script to list all MCP servers from the Open Luigi database
# Based on database location from docs/database-changes.md

# Detect the platform and set the appropriate database path
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS
    DB_PATH="/Users/$(whoami)/Library/Application Support/com.openluigi.app/open-luigi.db"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    # Linux
    DB_PATH="~/.local/share/com.openluigi.app/open-luigi.db"
elif [[ "$OSTYPE" == "msys" ]] || [[ "$OSTYPE" == "win32" ]]; then
    # Windows (Git Bash/MSYS)
    DB_PATH="$APPDATA/com.openluigi.app/open-luigi.db"
else
    echo "❌ Unsupported operating system: $OSTYPE"
    exit 1
fi

# Check if database exists
if [ ! -f "$DB_PATH" ]; then
    echo "❌ Database not found at: $DB_PATH"
    echo "💡 Make sure you've run the app at least once to create the database"
    exit 1
fi

echo "📍 Database location: $DB_PATH"
echo ""
echo "🔍 MCP Servers in database:"
echo "═══════════════════════════════════════════════════════════════"

# Query the database using sqlite3
sqlite3 "$DB_PATH" << 'EOF'
.headers on
.mode table
.width 5 15 20 15 10 20 20

SELECT 
    id,
    name,
    desk_id,
    transport_type,
    is_active,
    created_at,
    updated_at
FROM mcp_servers
ORDER BY desk_id, created_at;
EOF

echo ""
echo "📊 Server count by desk:"
echo "═══════════════════════════════════════════════════════════════"

sqlite3 "$DB_PATH" << 'EOF'
.headers on
.mode table

SELECT 
    desk_id,
    COUNT(*) as server_count,
    SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_servers
FROM mcp_servers 
GROUP BY desk_id
ORDER BY desk_id;
EOF

echo ""
echo "🔧 Detailed server configurations:"
echo "═══════════════════════════════════════════════════════════════"

sqlite3 "$DB_PATH" << 'EOF'
.headers on
.mode line

SELECT 
    'Server ID: ' || id as '',
    'Name: ' || name as ' ',
    'Desk: ' || desk_id as '  ',
    'Type: ' || transport_type as '   ',
    'Command: ' || COALESCE(command, 'N/A') as '    ',
    'Args: ' || COALESCE(args, 'N/A') as '     ',
    'Environment: ' || COALESCE(env, 'None') as '      ',
    'Working Dir: ' || COALESCE(working_dir, 'N/A') as '       ',
    'Active: ' || CASE WHEN is_active = 1 THEN 'Yes' ELSE 'No' END as '        ',
    'Created: ' || created_at as '         ',
    '────────────────────────────────────────────────────────────────' as '          '
FROM mcp_servers 
ORDER BY desk_id, created_at;
EOF

echo ""
echo "✅ Query complete!"