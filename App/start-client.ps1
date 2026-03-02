#!/usr/bin/env pwsh
# TalkMateAI Client Startup Script

Write-Host "🚀 Starting TalkMateAI Client..." -ForegroundColor Cyan

# Check if we're in the right directory
if (-not (Test-Path "client/package.json")) {
    Write-Host "❌ Error: Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

# Kill any existing processes on port 3000
Write-Host "🧹 Cleaning up existing processes..." -ForegroundColor Yellow
$existingProcesses = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
if ($existingProcesses) {
    $processIds = $existingProcesses | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($pid in $processIds) {
        try {
            Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
            Write-Host "  Killed process $pid" -ForegroundColor Gray
        } catch {
            Write-Host "  Could not kill process $pid" -ForegroundColor Gray
        }
    }
    Start-Sleep -Seconds 2
}

# Navigate to client directory
Set-Location client

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
    npm install
}

# Start the client
Write-Host ""
Write-Host "🎯 Starting client on http://localhost:3000" -ForegroundColor Cyan
Write-Host "   Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host ""

npm run dev
