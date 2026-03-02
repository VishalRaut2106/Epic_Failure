# TalkMateAI - Voice-Controlled AI Assistant

Real-time voice assistant with speech recognition, AI responses, and animated avatar with lip-sync.

## Quick Start

### Prerequisites
- Python 3.10
- Node.js (latest LTS)
- NVIDIA GPU with CUDA support
- Windows 10/11

### Installation

1. **Install uv (Python package manager)**
   ```powershell
   pip install uv
   ```

2. **Install server dependencies**
   ```powershell
   cd server
   uv sync
   ```

3. **Install client dependencies**
   ```powershell
   cd client
   npm install
   ```

### Running the Application

#### Option 1: Using Startup Scripts (Recommended)

**Terminal 1 - Server:**
```powershell
.\start-server.ps1
```

**Terminal 2 - Client:**
```powershell
.\start-client.ps1
```

#### Option 2: Manual Start

**Terminal 1 - Server:**
```powershell
cd server
npm run dev
```

**Terminal 2 - Client:**
```powershell
cd client
npm run dev
```

### Access the Application

1. **Test Connection:** http://localhost:3000/test
   - Verify both HTTP and WebSocket connections are working
   - Click "Connect WebSocket" to test

2. **Main Application:** http://localhost:3000
   - Click "Start Voice Control"
   - Allow microphone access
   - Start speaking!

## Features

- 🎤 **Voice Activity Detection** - Automatic speech detection
- 🗣️ **Speech-to-Text** - Whisper AI transcription
- 🤖 **AI Responses** - SmolVLM2 language model
- 🔊 **Text-to-Speech** - Kokoro TTS with lip-sync
- 📹 **Camera Integration** - Optional visual context
- 👤 **3D Avatar** - Animated talking head
- 💬 **Real-time Subtitles** - See what you and the AI are saying

## System Requirements

- **GPU**: NVIDIA GTX 1650 or better (4GB+ VRAM)
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 5GB for models
- **Internet**: Required for first-time model download

## Troubleshooting

### Connection Issues

If you see "Connecting..." forever:

1. **Test the connection:**
   ```
   http://localhost:3000/test
   ```

2. **Check server is running:**
   - Look for "Application startup complete" in server terminal
   - Server should be on http://127.0.0.1:8000

3. **Restart both services:**
   - Stop server (Ctrl+C)
   - Stop client (Ctrl+C)
   - Use startup scripts to restart

4. **Clear stuck processes:**
   ```powershell
   # Kill server processes
   Get-Process python | Where-Object {$_.Id -in (Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue).OwningProcess} | Stop-Process -Force
   
   # Kill client processes
   Get-Process node | Where-Object {$_.Id -in (Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue).OwningProcess} | Stop-Process -Force
   ```

### GPU Issues

Check CUDA is available:
```powershell
cd server
uv run python -c "import torch; print(f'CUDA: {torch.cuda.is_available()}'); print(f'GPU: {torch.cuda.get_device_name(0) if torch.cuda.is_available() else \"None\"}')"
```

Expected output:
```
CUDA: True
GPU: NVIDIA GeForce GTX 1650
```

### Audio Issues

1. Check microphone permissions in browser
2. Verify microphone works in Windows settings
3. Check browser console (F12) for errors
4. Try adjusting energy threshold in Settings panel

## Documentation

- **[SETUP_GUIDE.md](SETUP_GUIDE.md)** - Detailed setup instructions
- **[CONNECTIVITY_FIX.md](CONNECTIVITY_FIX.md)** - Connection troubleshooting
- **[server/README.md](server/README.md)** - Server documentation
- **[client/README.md](client/README.md)** - Client documentation

## Configuration

### Server
- Port: 8000
- Host: 0.0.0.0 (all interfaces)
- Models: Whisper Tiny, SmolVLM2 256M, Kokoro 82M

### Client
- Port: 3000
- WebSocket: ws://127.0.0.1:8000/ws/test-client
- Configure in `client/.env.local`

### Voice Detection Settings

Adjust in the UI:
- **Energy Threshold**: 0.02 (sensitivity)
- **Pause Duration**: 2.5s (before sending)
- **Min Speech**: 0.8s (minimum length)
- **Max Speech**: 15s (maximum length)

## Architecture

```
┌─────────────────────────────────────┐
│   Client (Next.js + React)          │
│   - Voice Activity Detection        │
│   - 3D Avatar Rendering             │
│   - Audio Playback                  │
└──────────────┬──────────────────────┘
               │ WebSocket
               ↓
┌─────────────────────────────────────┐
│   Server (FastAPI + Python)         │
│   ├── Whisper (Speech-to-Text)      │
│   ├── SmolVLM2 (AI Response)        │
│   └── Kokoro TTS (Text-to-Speech)   │
└─────────────────────────────────────┘
               │
               ↓
┌─────────────────────────────────────┐
│   NVIDIA GPU (CUDA)                 │
│   - Model Inference                 │
│   - Real-time Processing            │
└─────────────────────────────────────┘
```

## Performance

With GTX 1650 (4GB VRAM):
- **Transcription**: ~1-2 seconds
- **AI Response**: ~2-3 seconds
- **TTS Generation**: ~1 second
- **Total Latency**: ~4-6 seconds

## Privacy

All processing happens locally on your machine:
- ✅ No data sent to external servers
- ✅ No internet required after model download
- ✅ Complete privacy and control

## License

MIT License - See LICENSE file for details

## Support

For issues:
1. Check [CONNECTIVITY_FIX.md](CONNECTIVITY_FIX.md)
2. Check [SETUP_GUIDE.md](SETUP_GUIDE.md)
3. Review server/client terminal logs
4. Check browser console (F12)

## Credits

- **Whisper** - OpenAI
- **SmolVLM2** - HuggingFace
- **Kokoro TTS** - hexgrad
- **TalkingHead** - met4citizen
- **Next.js** - Vercel
- **FastAPI** - Sebastián Ramírez
