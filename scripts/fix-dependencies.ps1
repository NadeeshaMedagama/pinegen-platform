# Fix script for @parcel/watcher platform-specific dependency issues (Windows PowerShell)
# This script ensures all platform-specific binaries are properly installed

Write-Host "🔧 Fixing @parcel/watcher dependency issue..." -ForegroundColor Cyan
Write-Host ""

# Step 1: Remove existing node_modules and lock file
Write-Host "📦 Step 1: Removing existing node_modules and package-lock.json..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force "node_modules"
}
if (Test-Path "package-lock.json") {
    Remove-Item -Force "package-lock.json"
}
Write-Host "✅ Cleaned up existing dependencies" -ForegroundColor Green
Write-Host ""

# Step 2: Clear npm cache (optional but recommended)
Write-Host "🧹 Step 2: Clearing npm cache..." -ForegroundColor Yellow
npm cache clean --force
Write-Host "✅ Cache cleared" -ForegroundColor Green
Write-Host ""

# Step 3: Reinstall dependencies with optional packages
Write-Host "📥 Step 3: Installing dependencies (this may take a few minutes)..." -ForegroundColor Yellow
npm install
Write-Host ""

# Step 4: Verify @parcel/watcher installation
Write-Host "🔍 Step 4: Verifying @parcel/watcher installation..." -ForegroundColor Yellow
if (Test-Path "node_modules/@parcel/watcher") {
    Write-Host "✅ @parcel/watcher found" -ForegroundColor Green
    
    # Check for platform-specific binary
    $platform = node -p "process.platform"
    $arch = node -p "process.arch"
    Write-Host "   Platform: $platform"
    Write-Host "   Architecture: $arch"
    
    if ((Test-Path "node_modules/@parcel/watcher-darwin-arm64") -or 
        (Test-Path "node_modules/@parcel/watcher-darwin-x64") -or 
        (Test-Path "node_modules/@parcel/watcher-win32-x64") -or 
        (Test-Path "node_modules/@parcel/watcher-linux-x64")) {
        Write-Host "✅ Platform-specific binary found" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Platform-specific binary not found, but this might be okay" -ForegroundColor Yellow
    }
} else {
    Write-Host "❌ @parcel/watcher not found - installation may have failed" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "✨ Done! Try running 'npm run dev' now." -ForegroundColor Green
Write-Host ""
Write-Host "If you still encounter issues, try:" -ForegroundColor Cyan
Write-Host "  1. Make sure you're using Node.js 18+ (run: node --version)"
Write-Host "  2. Try: npm rebuild @parcel/watcher"
Write-Host "  3. Try: npm install --force"

