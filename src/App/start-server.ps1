#!/usr/bin/env pwsh
# TalkMateAI Server Startup Script

Write-Host "🚀 Starting TalkMateAI Server..." -ForegroundColor Cyan

# Check if we're in the right directory
if (-not (Test-Path "server/main.py")) {
    Write-Host "❌ Error: Please run this script from the project root directory" -ForegroundColor Red
    exit 1
}

# Kill any existing processes on port 8000
Write-Host "🧹 Cleaning up existing processes..." -ForegroundColor Yellow
$existingProcesses = Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue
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

# Navigate to server directory
Set-Location server

# Check if uv is installed
Write-Host "🔍 Checking dependencies..." -ForegroundColor Yellow
try {
    $uvVersion = uv --version 2>&1
    Write-Host "  ✅ uv is installed: $uvVersion" -ForegroundColor Green
} catch {
    Write-Host "  ❌ uv is not installed. Please install it first:" -ForegroundColor Red
    Write-Host "     pip install uv" -ForegroundColor Yellow
    exit 1
}

# Start the server
Write-Host ""
Write-Host "🎯 Starting server on http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host "   Press Ctrl+C to stop" -ForegroundColor Gray
Write-Host ""

npm run dev
