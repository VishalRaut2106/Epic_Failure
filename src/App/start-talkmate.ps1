#!/usr/bin/env pwsh
# TalkMateAI Complete Startup Script

Write-Host "🚀 Starting TalkMateAI..." -ForegroundColor Cyan
Write-Host ""

# Check if we're in the right directory
if (-not (Test-Path "server/main.py")) {
    Write-Host "❌ Error: Please run this script from the project root directory" -ForegroundColor Red
    Write-Host "   Expected to find: server/main.py" -ForegroundColor Yellow
    exit 1
}

# Kill any existing processes on ports 8000 and 3000
Write-Host "🧹 Cleaning up existing processes..." -ForegroundColor Yellow

# Port 8000 (Server)
$port8000 = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
if ($port8000) {
    $processIds = $port8000 | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($pid in $processIds) {
        try {
            $proc = Get-Process -Id $pid -ErrorAction SilentlyContinue
            if ($proc) {
                Write-Host "  Killing process $pid ($($proc.ProcessName)) on port 8000" -ForegroundColor Gray
                Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
            }
        } catch {
            Write-Host "  Could not kill process $pid" -ForegroundColor Gray
        }
    }
}

# Port 3000 (Client)
$port3000 = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
if ($port3000) {
    $processIds = $port3000 | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($pid in $processIds) {
        try {
            $proc = Get-Process -Id $pid -ErrorAction SilentlyContinue
            if ($proc) {
                Write-Host "  Killing process $pid ($($proc.ProcessName)) on port 3000" -ForegroundColor Gray
                Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
            }
        } catch {
            Write-Host "  Could not kill process $pid" -ForegroundColor Gray
        }
    }
}

Write-Host "  Waiting for ports to be released..." -ForegroundColor Gray
Start-Sleep -Seconds 3

# Verify ports are free
$port8000Check = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
$port3000Check = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue

if ($port8000Check) {
    Write-Host "❌ Port 8000 is still in use!" -ForegroundColor Red
    Write-Host "   Please close any applications using port 8000 and try again" -ForegroundColor Yellow
    exit 1
}

if ($port3000Check) {
    Write-Host "❌ Port 3000 is still in use!" -ForegroundColor Red
    Write-Host "   Please close any applications using port 3000 and try again" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Ports are free" -ForegroundColor Green
Write-Host ""

# Check dependencies
Write-Host "🔍 Checking dependencies..." -ForegroundColor Yellow

# Check uv
try {
    $uvVersion = uv --version 2>&1
    Write-Host "  ✅ uv: $uvVersion" -ForegroundColor Green
} catch {
    Write-Host "  ❌ uv is not installed" -ForegroundColor Red
    Write-Host "     Install with: pip install uv" -ForegroundColor Yellow
    exit 1
}

# Check node
try {
    $nodeVersion = node --version 2>&1
    Write-Host "  ✅ node: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "  ❌ Node.js is not installed" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "🎯 Starting TalkMateAI Server and Client..." -ForegroundColor Cyan
Write-Host ""
Write-Host "📝 Instructions:" -ForegroundColor Yellow
Write-Host "   1. Wait for 'All models initialized successfully' message" -ForegroundColor Gray
Write-Host "   2. Open http://localhost:3000/test to verify connection" -ForegroundColor Gray
Write-Host "   3. Then open http://localhost:3000 to use the app" -ForegroundColor Gray
Write-Host "   4. Press Ctrl+C in BOTH terminals to stop" -ForegroundColor Gray
Write-Host ""

# Start server in new window
Write-Host "🖥️  Starting SERVER in new window..." -ForegroundColor Cyan
$serverPath = Join-Path $PWD "server"
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$serverPath'; Write-Host '🚀 TalkMateAI Server' -ForegroundColor Cyan; Write-Host ''; npm run dev"

# Wait a bit for server to start
Write-Host "   Waiting for server to initialize..." -ForegroundColor Gray
Start-Sleep -Seconds 5

# Start client in new window
Write-Host "🖥️  Starting CLIENT in new window..." -ForegroundColor Cyan
$clientPath = Join-Path $PWD "client"
Start-Process pwsh -ArgumentList "-NoExit", "-Command", "cd '$clientPath'; Write-Host '🚀 TalkMateAI Client' -ForegroundColor Cyan; Write-Host ''; npm run dev"

Write-Host ""
Write-Host "✅ TalkMateAI is starting!" -ForegroundColor Green
Write-Host ""
Write-Host "📍 URLs:" -ForegroundColor Yellow
Write-Host "   Server:  http://127.0.0.1:8000" -ForegroundColor Gray
Write-Host "   Client:  http://localhost:3000" -ForegroundColor Gray
Write-Host "   Test:    http://localhost:3000/test" -ForegroundColor Gray
Write-Host ""
Write-Host "⏳ Please wait 30-60 seconds for models to load..." -ForegroundColor Yellow
Write-Host ""
Write-Host "Press any key to exit this window (servers will keep running)..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
