# Frontend-Backend Connectivity Fix

## Quick Fix Steps

### 1. Stop Both Server and Client

**Server Terminal:**
```powershell
# Press Ctrl+C to stop
```

**Client Terminal:**
```powershell
# Press Ctrl+C to stop
```

### 2. Clear Any Stuck Processes

```powershell
# Kill any Python processes on port 8000
Get-Process python | Where-Object {$_.Id -in (Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue).OwningProcess} | Stop-Process -Force

# Kill any Node processes on port 3000
Get-Process node | Where-Object {$_.Id -in (Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue).OwningProcess} | Stop-Process -Force
```

### 3. Restart Server (Terminal 1)

```powershell
cd C:\Users\piyus\Downloads\apps\server
npm run dev
```

**Wait for this message:**
```
INFO: All models initialized successfully
INFO: Application startup complete.
INFO: Uvicorn running on http://0.0.0.0:8000
```

### 4. Restart Client (Terminal 2)

```powershell
cd C:\Users\piyus\Downloads\apps\client
npm run dev
```

**Wait for:**
```
✓ Ready in Xms
- Local: http://localhost:3000
```

### 5. Test Connection

Open your browser to: **http://localhost:3000/test**

This test page will show:
- ✅ HTTP Server status
- ✅ WebSocket connection status
- 📨 Real-time messages

Click "Connect WebSocket" and verify it shows "connected".

### 6. Use Main App

Once the test page shows both connections are working:
1. Go to **http://localhost:3000**
2. Click "Start Voice Control"
3. Should connect immediately (no "Connecting..." stuck state)

## Common Issues and Fixes

### Issue 1: "Connecting..." Forever

**Cause:** WebSocket can't reach server

**Fix:**
1. Check server is running: Look for "Application startup complete" in server terminal
2. Check server logs for WebSocket connection attempts
3. Try the test page: http://localhost:3000/test
4. Check firewall isn't blocking port 8000

### Issue 2: WebSocket Closes Immediately

**Cause:** Server error during connection

**Fix:**
1. Check server terminal for error messages
2. Look for "Client test-client connected" message
3. If you see errors, restart the server

### Issue 3: "RuntimeError: Unexpected ASGI message"

**Cause:** Server trying to send after connection closed

**Fix:** Already fixed in the code with `safe_send()` function. Restart server to apply.

### Issue 4: IPv4 vs IPv6 Mismatch

**Cause:** Client using IPv6 (::1), server using IPv4 (127.0.0.1)

**Fix:** The `.env.local` file now forces IPv4 (127.0.0.1)

## Verification Commands

### Check Server is Running
```powershell
Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue | Select-Object State
```
Should show: `State: Listen`

### Check Client is Running
```powershell
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object State
```
Should show: `State: Listen`

### Test HTTP Endpoint
```powershell
curl http://127.0.0.1:8000/stats
```
Should return JSON with server stats

### Test WebSocket (PowerShell)
```powershell
$ws = New-Object System.Net.WebSockets.ClientWebSocket
$uri = [System.Uri]::new("ws://127.0.0.1:8000/ws/test-client")
$cts = New-Object System.Threading.CancellationTokenSource
$ws.ConnectAsync($uri, $cts.Token).Wait()
Write-Host "WebSocket State: $($ws.State)"
$ws.CloseAsync([System.Net.WebSockets.WebSocketCloseStatus]::NormalClosure, "", $cts.Token).Wait()
```
Should show: `WebSocket State: Open`

## Environment Variables

The client now uses `.env.local` for configuration:

```env
NEXT_PUBLIC_WS_URL=ws://127.0.0.1:8000/ws/test-client
```

To change the server URL, edit `client/.env.local` and restart the client.

## Server Configuration

Server listens on:
- **Host:** 0.0.0.0 (all interfaces)
- **Port:** 8000
- **WebSocket Path:** /ws/{client_id}

Client connects to:
- **URL:** ws://127.0.0.1:8000/ws/test-client

## Debugging Tips

### Enable Verbose Logging

**Client (Browser Console):**
Press F12 and check Console tab for:
- "Attempting to connect to WebSocket: ..."
- "✅ WebSocket connected successfully"
- "WebSocket message received: ..."

**Server (Terminal):**
Look for:
- "Client test-client connected"
- "INFO: connection open"
- Any error messages

### Network Tab

In browser (F12 → Network tab):
1. Filter by "WS" (WebSocket)
2. Look for connection to `ws://127.0.0.1:8000/ws/test-client`
3. Check status (should be "101 Switching Protocols")
4. View messages being sent/received

## Success Indicators

When everything is working:

**Server Terminal:**
```
INFO: Application startup complete.
INFO: 127.0.0.1:xxxxx - "WebSocket /ws/test-client" [accepted]
INFO: Client test-client connected
INFO: connection open
```

**Client Browser Console:**
```
Attempting to connect to WebSocket: ws://127.0.0.1:8000/ws/test-client
✅ WebSocket connected successfully
Server confirmed connection. Client ID: test-client
```

**UI:**
- Server indicator: 🟢 Green
- Microphone indicator: 🟢 Green (when started)
- "Start Voice Control" button is enabled (not grayed out)

## Still Having Issues?

1. Check both terminals for error messages
2. Try the test page: http://localhost:3000/test
3. Verify firewall/antivirus isn't blocking connections
4. Make sure no other applications are using ports 3000 or 8000
5. Try restarting your computer (clears all network states)

## Contact Information

If issues persist, provide:
1. Server terminal output (last 50 lines)
2. Browser console output (F12 → Console)
3. Network tab showing WebSocket connection attempt
4. Output of verification commands above
