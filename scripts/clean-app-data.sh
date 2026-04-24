#!/bin/bash

# Open Luigi - Clean App Data Script
# Removes all application data and installed app

set -e

DEV_DATA_DIR="$HOME/Library/Application Support/com.openluigi.app"
PROD_DATA_DIR="$HOME/Library/Application Support/Open Luigi"
INSTALLED_APP="/Applications/Open Luigi.app"

echo "🧹 Open Luigi - Clean App Data"
echo "======================================"
echo ""

# Check what exists
DEV_DATA_EXISTS=false
PROD_DATA_EXISTS=false
APP_EXISTS=false

if [ -d "$DEV_DATA_DIR" ]; then
    DEV_DATA_EXISTS=true
    echo "📁 Dev data found: $DEV_DATA_DIR"
    du -sh "$DEV_DATA_DIR" 2>/dev/null || echo "   (Unable to calculate size)"
fi

if [ -d "$PROD_DATA_DIR" ]; then
    PROD_DATA_EXISTS=true
    echo "📁 Production data found: $PROD_DATA_DIR"
    du -sh "$PROD_DATA_DIR" 2>/dev/null || echo "   (Unable to calculate size)"
fi

if [ -d "$INSTALLED_APP" ]; then
    APP_EXISTS=true
    echo "📦 Installed app found: $INSTALLED_APP"
fi

if [ "$DEV_DATA_EXISTS" = false ] && [ "$PROD_DATA_EXISTS" = false ] && [ "$APP_EXISTS" = false ]; then
    echo "✅ No app data or installed app found. Nothing to clean."
    exit 0
fi

echo ""
echo "⚠️  WARNING: This will permanently delete:"
if [ "$DEV_DATA_EXISTS" = true ]; then
    echo "   - Dev app data (database, settings, MCP configs)"
fi
if [ "$PROD_DATA_EXISTS" = true ]; then
    echo "   - Production app data (database, settings, MCP configs)"
fi
if [ "$APP_EXISTS" = true ]; then
    echo "   - Installed application"
fi
echo ""
read -p "Continue? (y/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Cancelled"
    exit 1
fi

# Remove dev data
if [ "$DEV_DATA_EXISTS" = true ]; then
    echo "🗑️  Removing dev app data..."
    rm -rf "$DEV_DATA_DIR"
    echo "✅ Dev app data removed"
fi

# Remove production data
if [ "$PROD_DATA_EXISTS" = true ]; then
    echo "🗑️  Removing production app data..."
    rm -rf "$PROD_DATA_DIR"
    echo "✅ Production app data removed"
fi

# Remove installed app
if [ "$APP_EXISTS" = true ]; then
    echo "🗑️  Removing installed app..."
    rm -rf "$INSTALLED_APP"
    echo "✅ Installed app removed"
fi

echo ""
echo "✨ Cleanup complete!"
