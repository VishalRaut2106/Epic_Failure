# TalkMateAI - Complete Setup Guide

## System Requirements

- **GPU**: NVIDIA GPU with CUDA support (GTX 1650 or better)
  - Your system: NVIDIA GeForce GTX 1650 (4GB VRAM) ✅
- **Python**: 3.10 (specifically, not 3.11+)
- **Node.js**: Latest LTS version
- **Operating System**: Windows 10/11

## Installation Steps

### 1. Install Prerequisites

#### Install uv (Python Package Manager)
```bash
pip install uv
```

### 2. Server Setup (Python Backend)

```bash
cd server
uv sync
```

This installs:
- PyTorch with CUDA 12.4 support
- Whisper (speech-to-text)
- SmolVLM2 (vision-language model)
- Kokoro TTS (text-to-speech)
- FastAPI and WebSocket support

### 3. Client Setup (Next.js Frontend)

```bash
cd client
npm install
```

## Running the Application

### Start the Server (Terminal 1)

```bash
cd server
npm run dev
```

**Expected Output:**
```
INFO: Initializing models on startup...
INFO: Using device for Whisper: cuda:0
INFO: Loading openai/whisper-tiny...
INFO: Whisper model ready for transcription
INFO: Using device for SmolVLM2: cuda
INFO: Loading HuggingFaceTB/SmolVLM2-256M-Video-Instruct...
INFO: SmolVLM2 model ready for multimodal generation
INFO: Initializing Kokoro TTS processor...
INFO: Kokoro TTS processor initialized successfully
INFO: All models initialized successfully
INFO: Application startup complete.
```

Server will be available at: `http://127.0.0.1:8000`

### Start the Client (Terminal 2)

```bash
cd client
npm run dev
```

Client will be available at: `http://localhost:3000`

## GPU Optimization

Your GTX 1650 (4GB VRAM) is configured with:
- **Whisper**: float16 precision for faster inference
- **SmolVLM2**: bfloat16 with eager attention (compatible with Turing architecture)
- **Kokoro TTS**: Optimized for real-time synthesis

### Model Memory Usage
- Whisper Tiny: ~150MB
- SmolVLM2 256M: ~1GB
- Kokoro 82M: ~330MB
- **Total**: ~1.5GB VRAM (leaves 2.5GB for processing)

## Features

1. **Voice Activity Detection**: Automatically detects when you start/stop speaking
2. **Real-time Transcription**: Converts speech to text using Whisper
3. **AI Responses**: Generates contextual responses using SmolVLM2
4. **Text-to-Speech**: Converts responses to natural speech with lip-sync
5. **Camera Integration**: Optional visual context for AI responses
6. **3D Avatar**: Animated talking head with realistic lip movements

## Usage

1. Open `http://localhost:3000` in your browser
2. Click "Start Voice Control" button
3. Allow microphone access when prompted
4. (Optional) Enable camera for visual context
5. Speak naturally - the system detects pauses automatically
6. Watch the avatar respond with synchronized speech

## Troubleshooting

### "Connecting..." Issue

If the client shows "Connecting..." indefinitely:

1. **Check server is running**: Look for "Application startup complete" in server terminal
2. **Verify WebSocket connection**: Server should show "Client test-client connected"
3. **Clear browser cache**: Hard refresh with Ctrl+Shift+R
4. **Check firewall**: Ensure port 8000 is not blocked

### GPU Not Being Used

Check CUDA availability:
```bash
cd server
uv run python -c "import torch; print(f'CUDA available: {torch.cuda.is_available()}'); print(f'Device: {torch.cuda.get_device_name(0) if torch.cuda.is_available() else \"CPU\"}')"
```

Expected output:
```
CUDA available: True
Device: NVIDIA GeForce GTX 1650
```

### Models Not Loading

First run downloads several GB of models:
- Whisper: ~150MB
- SmolVLM2: ~1GB
- Kokoro: ~330MB
- Spacy model: ~13MB

Be patient during first startup (5-10 minutes).

### Audio Not Working

1. Check microphone permissions in browser
2. Verify microphone is working in Windows settings
3. Check browser console for errors (F12)

### Flash Attention Error

If you see "FlashAttention only supports Ampere GPUs or newer":
- This is expected for GTX 1650 (Turing architecture)
- The code automatically falls back to "eager" attention
- Performance is still good for real-time use

## Performance Tips

1. **Close other GPU applications**: Free up VRAM
2. **Use Chrome/Edge**: Better WebSocket performance
3. **Adjust energy threshold**: Lower for quiet environments (Settings panel)
4. **Reduce max speech duration**: Faster responses with shorter segments

## API Endpoints

- `GET /stats`: Server statistics
- `GET /images`: List saved images
- `WebSocket /ws/{client_id}`: Real-time communication

## Configuration

### Voice Detection Settings

Adjust in the UI Settings panel:
- **Energy Threshold**: 0.02 (lower = more sensitive)
- **Pause Duration**: 2.5s (time before sending audio)
- **Min Speech**: 0.8s (minimum speech length)
- **Max Speech**: 15s (maximum before auto-send)

## Known Issues

1. **First response slow**: Models need warmup, subsequent responses are faster
2. **Noise detection**: Whisper may transcribe background noise as text
3. **Memory usage**: Models stay loaded in VRAM for performance

## Support

For issues:
1. Check server terminal for error messages
2. Check browser console (F12) for client errors
3. Verify all models loaded successfully
4. Ensure GPU drivers are up to date

## Architecture

```
Client (Next.js + React)
    ↓ WebSocket
Server (FastAPI + Python)
    ├── Whisper (Speech-to-Text)
    ├── SmolVLM2 (AI Response)
    └── Kokoro TTS (Text-to-Speech)
```

All processing happens on your local GPU for privacy and speed.
