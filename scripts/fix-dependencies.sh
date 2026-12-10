#!/bin/bash

# Fix script for @parcel/watcher platform-specific dependency issues
# This script ensures all platform-specific binaries are properly installed

echo "🔧 Fixing @parcel/watcher dependency issue..."
echo ""

# Step 1: Remove existing node_modules and lock file
echo "📦 Step 1: Removing existing node_modules and package-lock.json..."
rm -rf node_modules
rm -f package-lock.json
echo "✅ Cleaned up existing dependencies"
echo ""

# Step 2: Clear npm cache (optional but recommended)
echo "🧹 Step 2: Clearing npm cache..."
npm cache clean --force
echo "✅ Cache cleared"
echo ""

# Step 3: Reinstall dependencies with optional packages
echo "📥 Step 3: Installing dependencies (this may take a few minutes)..."
npm install
echo ""

# Step 4: Verify @parcel/watcher installation
echo "🔍 Step 4: Verifying @parcel/watcher installation..."
if [ -d "node_modules/@parcel/watcher" ]; then
    echo "✅ @parcel/watcher found"
    
    # Check for platform-specific binary
    PLATFORM=$(node -p "process.platform")
    ARCH=$(node -p "process.arch")
    echo "   Platform: $PLATFORM"
    echo "   Architecture: $ARCH"
    
    if [ -d "node_modules/@parcel/watcher-darwin-arm64" ] || [ -d "node_modules/@parcel/watcher-darwin-x64" ] || [ -d "node_modules/@parcel/watcher-win32-x64" ] || [ -d "node_modules/@parcel/watcher-linux-x64" ]; then
        echo "✅ Platform-specific binary found"
    else
        echo "⚠️  Platform-specific binary not found, but this might be okay"
    fi
else
    echo "❌ @parcel/watcher not found - installation may have failed"
    exit 1
fi

echo ""
echo "✨ Done! Try running 'npm run dev' now."
echo ""
echo "If you still encounter issues, try:"
echo "  1. Make sure you're using Node.js 18+ (run: node --version)"
echo "  2. Try: npm rebuild @parcel/watcher"
echo "  3. Try: npm install --force"

