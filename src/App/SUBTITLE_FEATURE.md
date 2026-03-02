# Subtitle Feature

## Overview

Real-time subtitles display what you're saying and what the AI is responding with, making conversations easier to follow.

## Features

- **User Speech**: Blue bubbles on the right showing your transcribed speech
- **AI Responses**: Gray bubbles on the left showing AI responses
- **Real-time Updates**: Subtitles appear as speech is processed
- **Auto-scroll**: Automatically scrolls to show latest subtitles
- **Timestamps**: Each subtitle shows when it was spoken
- **Chat-style Layout**: Familiar messaging interface

## How It Works

1. **You speak** → Whisper transcribes → Blue subtitle appears
2. **AI processes** → SmolVLM2 generates response → Gray subtitle appears
3. **AI speaks** → Kokoro TTS converts to speech → Avatar lip-syncs

## Subtitle Display

```
┌─────────────────────────────────────┐
│  Subtitles                          │
├─────────────────────────────────────┤
│                                     │
│  🤖 AI  10:30:15                   │
│  ┌─────────────────────────────┐   │
│  │ Hello! How can I help you?  │   │
│  └─────────────────────────────┘   │
│                                     │
│                  👤 You  10:30:20  │
│   ┌─────────────────────────────┐  │
│   │ What's the weather today?   │  │
│   └─────────────────────────────┘  │
│                                     │
│  🤖 AI  10:30:25                   │
│  ┌─────────────────────────────┐   │
│  │ I can help with that...     │   │
│  └─────────────────────────────┘   │
│                                     │
└─────────────────────────────────────┘
```

## Location

Subtitles appear below the talking avatar on the left side of the screen.

## Styling

- **User (You)**: Blue background (#3b82f6)
- **AI**: Gray background (#374151)
- **Background**: Semi-transparent black with blur effect
- **Max Height**: 192px (scrollable)
- **Auto-scroll**: Smooth scroll to latest message

## Technical Details

### Client-Side (React)

The `Subtitles` component exposes global functions:

```typescript
// Add completed user subtitle
window.addUserSubtitle(text: string)

// Add completed AI subtitle
window.addAISubtitle(text: string)

// Set current speaking subtitle (animated)
window.setCurrentSubtitle(text: string, speaker: 'user' | 'ai')

// Clear all subtitles
window.clearSubtitles()
```

### Server-Side (Python)

The server sends subtitle messages via WebSocket:

```python
# User speech transcription
await safe_send({"transcription": "user speech text"})

# AI response
await safe_send({"ai_response": "AI response text"})
```

### WebSocket Messages

```json
// User speech
{
  "transcription": "Hello, how are you?"
}

// AI response
{
  "ai_response": "I'm doing well, thank you!"
}
```

## Usage Tips

1. **Clear Speech**: Speak clearly for accurate transcription
2. **Pause Between Sentences**: Helps with segmentation
3. **Check Subtitles**: Verify transcription accuracy
4. **Scroll History**: Review past conversation

## Troubleshooting

### Subtitles Not Appearing

1. **Check WebSocket**: Ensure connection is active (green indicator)
2. **Check Console**: Open browser console (F12) for errors
3. **Restart Client**: Refresh the page
4. **Check Server**: Verify server is sending messages

### Incorrect Transcription

1. **Adjust Microphone**: Increase volume in Windows settings
2. **Reduce Noise**: Close windows, turn off fans
3. **Speak Clearly**: Enunciate words
4. **Lower Threshold**: Adjust energy threshold in settings

### Subtitles Out of Sync

1. **Check Latency**: High latency may cause delays
2. **Restart Both**: Restart server and client
3. **Check GPU**: Ensure GPU is being used for processing

## Future Enhancements

Potential improvements:
- Export conversation history
- Search through subtitles
- Translation to other languages
- Sentiment indicators
- Confidence scores
- Edit/correct transcriptions
- Save conversation logs

## Accessibility

The subtitle feature improves accessibility by:
- Providing text alternative to audio
- Helping users with hearing impairments
- Allowing review of conversation
- Supporting language learners
- Enabling use in noisy environments

## Privacy

All subtitles are:
- Processed locally on your machine
- Not sent to external servers
- Not saved permanently (unless you export)
- Cleared when you refresh the page
