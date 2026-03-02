<div align="center">

# 🏆 Innovision

### *Your Competitive Programming Kingdom*

[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.io](https://img.shields.io/badge/Socket.io-4.x-010101?logo=socket.io)](https://socket.io/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Innovision** is a full-stack competitive programming platform where you practice problems, battle opponents 1v1 in real-time, compete in rated contests, and level up with AI-powered mock interviews — all in one place.

[🐛 Report Bug](https://github.com/jayeshpandey01/code_editor/issues) · [✨ Request Feature](https://github.com/jayeshpandey01/code_editor/issues)

</div>

---

## 📋 Table of Contents

- [✨ Features](#-features)
- [🤖 AI & LLM Integrations](#-ai--llm-integrations)
- [🏗️ Architecture](#️-architecture)
- [📁 Project Structure](#-project-structure)
- [🛠️ Tech Stack](#️-tech-stack)
- [⚡ Quick Start](#-quick-start)
- [🔧 Environment Variables](#-environment-variables)
- [📜 Available Scripts](#-available-scripts)
- [🔌 API Reference](#-api-reference)
- [🧩 Key Modules](#-key-modules)
- [🚀 Deployment](#-deployment)
- [🤝 Contributing](#-contributing)

---

## ✨ Features

### 🎯 Competitive Programming
| Feature | Details |
|---|---|
| **Problem Library** | Browse problems by difficulty (Easy/Medium/Hard), tags, company filter |
| **Problem of the Day** | Fresh daily challenge with coin rewards |
| **Bookmarks** | Save problems to your personal list |
| **Submission History** | Language, runtime, memory, and status tracking per user |

### ⚔️ Live Game Modes

**1v1 Code Battle (`/game`)**
- Real-time matchmaking via Socket.io
- Select difficulty → get auto-matched with an opponent
- Both players receive the same problem; first to pass all test cases wins
- ELO rating change shown on result screen (K-factor: 40)
- Live opponent progress bar (test cases passed) during the match
- Game timer with auto-timeout; reconnection support

**Rapid Fire (`/rapidfire`)**
- Speed MCQ + short coding questions
- Separate ELO rating ladder (`rapidFireRating`)
- Leaderboard with W/L/D form indicators

**Contests (`/contest`)**
- Scheduled timed contests with multi-problem sets
- ELO-based `contestRating` updated automatically every 60 seconds by the backend scheduler
- Leaderboard per contest; editorial viewable after contest ends

### 💻 Code Editor
- **Dual Editor**: CodeMirror 6 (primary) + Monaco Editor (alternative)
- **Languages**: C++, Java, Python, JavaScript, C
- **Features**: Syntax highlighting, auto-completion, custom snippets, dark/light themes, font-size preference persisted per user
- **Run & Submit**: Powered by **Judge0** via RapidAPI — cycles through up to 5 API keys under load
- **Console Output**: Displays stdout, expected output, diff, and error messages
- **Anti-Cheat**: Tab-switch and paste detection flagged during contest/game modes

### 💬 Real-Time Chat
- Global and private chat rooms
- Socket.io-powered with persistent message history (`ChatRoom`, `Message` models)
- Chat modal available on Home page and inside the Code Editor

### 📚 Discussion & Community
- TipTap-powered rich-text discussion threads (supports code blocks, tables, images, links)
- Announcement system with admin-controlled priority levels
- Subject Document library (upload and browse study materials)

### 👤 User Profiles & Progression
- **Three ELO ladders**: `gameRating`, `contestRating`, `rapidFireRating` (all start at 1200)
- **Coin economy**: Earn coins (problem-solving, POTD, battles); spend in Redeem store
- **Badges & Achievements** with timestamps
- **Recent form**: Last 5 game results (W/L/D) across all game types
- **Submission calendar** and topic-wise progress breakdown
- **Preferences**: preferred language, editor theme, font size, dark mode — all stored server-side

### 🛡️ Admin Dashboard
- Create/edit/delete problems with test cases and code templates
- Manage contests (start time, end time, problems, participants)
- Announcement creation with priority and type
- User management, banning, and moderation

---

## 🤖 AI & LLM Integrations

CodeThrone uses **two different AI backends** for different purposes:

### 1. Local Ollama — `llama3.2:1b` (Problem Solving Hints)
**Endpoint**: `POST /api/gemini` (despite the name, this calls local Ollama)

The in-editor AI assistant uses a **locally-running Ollama instance** with the `llama3.2:1b` model. It follows a strict **5-Level Progressive Hint Framework** to preserve the learner's cognitive struggle:

| Level | Trigger | What the AI Provides |
|---|---|---|
| 0 — Silent | Default | Clarifying questions only. No hints. |
| 1 — Concept Hint | User asks once | Key observation, relevant concept, pattern hint |
| 2 — Directional | Asks twice | High-level strategy, algorithm category |
| 3 — Structured | Asks three times | Step-wise logic breakdown, key formulas |
| 4 — Give Up | Explicit "Give Up" | Full pseudocode + complexity analysis (NO actual code) |

The same Ollama backend powers:
- **Code Evaluation** (`POST /api/gemini/evaluate-code`): Scores submissions on algorithm quality, time/space complexity, logic, edge case handling, and explanation quality. Returns JSON with improvement suggestions.
- **Peer Review Judge** (`POST /api/gemini/evaluate-review`): Detects low-effort, spammy, or shallow peer feedback and scores review quality.

> **Note**: Ollama must be running locally at `http://localhost:11434` for these features. Pull the model with: `ollama pull llama3.2:1b`

---

### 2. Google Gemini API — AI Mock Interviews (`/interview`)
**Endpoint**: `POST /api/interview/start`

The Interview page uses **Google Gemini** for full simulated technical interviews:

- **Setup**: Choose role (e.g. Frontend Developer) and years of experience
- **Flow**: Gemini generates questions → user answers (typed or via voice) → Gemini evaluates response with scores for technical accuracy, communication, and depth
- **Voice Input**: Uses the browser's native **Web Speech API** (`SpeechRecognition`) for voice-to-text — continuous mode with auto-restart
- **AI Voice Output**: Browser **Speech Synthesis API** reads out questions aloud; an AI avatar video plays while the AI is speaking
- **Video Presence**: Webcam stream tracked; fraction of interview time with video on contributes to a `videoPresence` score
- **Final Report**: `overallScore`, `recommendation` (Hire/No Hire), technicalSkills, communication, problemSolving, videoPresence breakdowns, strengths and areas for improvement

---

### 3. TalkMate API — LearnAI Tutor (`/learnai`)
The LearnAI page connects to a **separate `talkmateApi` backend service** for personalized AI-driven learning:

- **Student Profile**: Create a profile with name, skill level (Beginner/Intermediate/Advanced), and learning style (Visual/Theoretical/Practical)
- **Roadmap Generation**: Enter any topic → AI generates a structured multi-module curriculum with subtopics and duration estimates
- **3D Avatar Tutor**: Powered by a `TalkingHead` Three.js component that animates while teaching
- **Chat Tutor**: `AIChatTutor` component provides interactive Q&A on the current module
- **Progress Tracking**: Mark modules complete; completion history saved server-side; 100% completion auto-saved to learning history

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│               React Frontend (Vite + TypeScript)        │
│   Pages → Components → Contexts → API Config (Axios)    │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP REST + WebSocket
┌────────────────────────▼────────────────────────────────┐
│             Node.js Backend (Express)                   │
│                                                         │
│  ┌──────────────┐  ┌─────────────┐  ┌───────────────┐  │
│  │  REST Routes │  │  Socket.io  │  │  Schedulers   │  │
│  │ (20 routers) │  │ game/chat/  │  │ contest ELO   │  │
│  │              │  │ rapidfire   │  │ every 60s     │  │
│  └──────────────┘  └─────────────┘  └───────────────┘  │
└──────────┬───────────────┬──────────────────┬───────────┘
           │               │                  │
    ┌──────▼──────┐  ┌─────▼──────┐  ┌───────▼────────┐
    │  MongoDB    │  │  Judge0    │  │  AI Services   │
    │  Atlas      │  │  RapidAPI  │  │ ┌────────────┐ │
    │             │  │  (up to 5  │  │ │Gemini API  │ │
    │  17 Models  │  │  API keys) │  │ │(Interview) │ │
    └─────────────┘  └────────────┘  │ ├────────────┤ │
                                     │ │Local Ollama│ │
                                     │ │llama3.2:1b │ │
                                     │ │(Hints/Eval)│ │
                                     │ ├────────────┤ │
                                     │ │TalkMate API│ │
                                     │ │(LearnAI)   │ │
                                     │ └────────────┘ │
                                     └────────────────┘
```

**Backend keeps itself alive** with a self-ping to `/api/health` every 4 minutes (prevents Render free-tier spin-down).

---

## 📁 Project Structure

```
code_editor/
├── 📂 backend/
│   ├── 📂 models/               # 17 Mongoose schemas
│   │   ├── User.js              # Auth, stats, 3 ELO ratings, coins, form
│   │   ├── Problem.js           # Test cases, tags, companies, templates
│   │   ├── Contest.js           # Problems, participants, ELO tracking
│   │   ├── Game.js              # 1v1 battle rooms, scores, winner
│   │   ├── RapidFireGame.js     # Rapid fire session data
│   │   ├── RapidFireStats.js    # Per-user rapid fire statistics
│   │   ├── Discussion.js        # Forum threads
│   │   ├── ChatRoom.js          # Chat room definitions
│   │   ├── Message.js           # Chat messages with timestamps
│   │   ├── Announcement.js      # Platform announcements
│   │   ├── Redeem.js            # Coin redemption records
│   │   ├── Document.js          # Subject study documents
│   │   ├── MCQQuestion.js       # MCQ bank for rapid fire
│   │   ├── Quiz.js              # Quiz sessions
│   │   ├── ChatHistory.js       # AI interview chat logs
│   │   ├── ProblemOfTheDay.js   # Daily problem schedule
│   │   └── Subject.js           # Subject categories
│   ├── 📂 routes/               # 20 Express routers
│   │   ├── auth.js              # Register, login, Google OAuth
│   │   ├── problems.js          # CRUD + submit + run
│   │   ├── contest.js           # Contest CRUD + leaderboard
│   │   ├── contest-status-updater.js # ELO recalculation scheduler
│   │   ├── game.js              # Game room management
│   │   ├── rapidfire.js         # Rapid fire sessions
│   │   ├── interview.js         # Gemini-powered interview sessions
│   │   ├── gemini.js            # Ollama llama3.2:1b hints & evaluation
│   │   ├── mcq.js               # MCQ bank queries
│   │   ├── profile.js           # User profile updates
│   │   ├── potd.js              # Problem of the Day
│   │   ├── redeem.js            # Coin redemption
│   │   ├── chats.js / chat.js   # Chat room & message APIs
│   │   ├── announcements.js     # Announcements CRUD
│   │   ├── certificates.js      # Certificate generation
│   │   ├── users.js             # Admin user management
│   │   ├── stats.js             # Platform-wide stats
│   │   └── documents.js         # Subject document library
│   ├── 📂 socket/
│   │   ├── game.js              # 1v1 battle socket events
│   │   ├── chat.js              # Chat room socket events
│   │   └── rapidfire.js         # Rapid fire game socket events
│   ├── 📂 middleware/           # JWT auth middleware
│   ├── 📂 services/             # Judge0 execution service
│   └── index.js                 # Server entry + socket setup
│
├── 📂 src/
│   ├── 📂 contexts/
│   │   ├── AuthContext.tsx       # JWT auth state, user object, token
│   │   ├── ThemeContext.tsx      # Dark/light mode toggle
│   │   └── WebSocketContext.tsx  # WebSocket provider for LearnAI
│   ├── 📂 config/
│   │   └── api.ts               # API_URL and SOCKET_URL constants
│   ├── 📂 components/
│   │   ├── CodeMirrorEditor     # Primary code editor (CodeMirror 6)
│   │   ├── TalkingHead          # Three.js 3D avatar for LearnAI
│   │   ├── AIChatTutor          # Chat interface for LearnAI tutor
│   │   ├── Navbar               # Top navigation with auth state
│   │   ├── ProtectedRoute       # Auth guard HOC
│   │   └── Certificate          # Contest winner certificate
│   ├── 📂 pages/
│   │   ├── Home.tsx             # Landing, stats, announcements, contests
│   │   ├── Problems.tsx         # Problem list with filters & tags
│   │   ├── ProblemDetail.tsx    # Split editor + AI hint chat
│   │   ├── Contest.tsx          # Contest lobby
│   │   ├── ContestProblems.tsx  # In-contest editor view
│   │   ├── ContestLeaderboard.tsx
│   │   ├── Game.tsx             # 1v1 battle room + live coding
│   │   ├── GameMain.tsx         # Game lobby + matchmaking
│   │   ├── GameRoom.tsx         # Game room creation/join
│   │   ├── GameLeaderboard.tsx
│   │   ├── RapidFire.tsx        # Rapid fire game mode
│   │   ├── RapidFireLeaderboard.tsx
│   │   ├── Interview.tsx        # Gemini + Voice AI mock interview
│   │   ├── LearnAI.tsx          # 3D avatar AI tutor + roadmap
│   │   ├── TalkMate.tsx         # Conversational AI assistant
│   │   ├── Chat.tsx             # Global real-time chat
│   │   ├── Discussion.tsx       # Forum thread list
│   │   ├── DiscussionDetail.tsx # Thread view with replies
│   │   ├── Profile.tsx          # User stats, history, coins
│   │   ├── Redeem.tsx           # Coin spend store
│   │   ├── Announcements.tsx    # Platform news feed
│   │   ├── Login.tsx / Register.tsx
│   │   ├── OAuthHandler.tsx     # Google OAuth callback handler
│   │   ├── CompanyProblems.tsx  # Problems filtered by company
│   │   ├── SubjectDocuments.tsx # Study document library
│   │   ├── AddDocument.tsx      # Upload study material
│   │   ├── Galaxy.tsx           # Animated galaxy background page
│   │   └── Admin/               # Admin dashboard pages
│   └── 📂 utils/
│       ├── useStudentStore.ts   # Zustand store for LearnAI state
│       └── talkmateApi.ts       # Axios wrapper for TalkMate service
│
├── .env.example                 # All required env vars with placeholders
├── render.yaml                  # Render.com deployment config
├── vite.config.ts
├── tailwind.config.js
└── package.json
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|---|---|---|
| React | 18.3 | UI framework |
| TypeScript | 5.5 | Type-safe development |
| Vite | 6.x | Build tool & dev server |
| Tailwind CSS | 3.4 | Utility-first styling |
| CodeMirror 6 | 6.x | In-browser code editor (primary) |
| Monaco Editor | 0.45 | Alternative rich editor |
| TipTap | 3.x | Rich-text editor for discussions |
| Socket.io Client | 4.8 | Real-time WebSocket communication |
| React Router | v6 | Client-side routing |
| Zustand | 5.x | Lightweight global state (LearnAI) |
| Axios | 1.6 | HTTP client |
| Three.js + OGL | latest | 3D avatar rendering (TalkingHead) |
| GSAP | 3.x | Animations and transitions |
| Lucide React | 0.344 | Icon library |
| React Hot Toast | 2.5 | Notification toasts |

### Backend
| Technology | Version | Purpose |
|---|---|---|
| Node.js + Express | latest | HTTP server & REST API |
| MongoDB + Mongoose | latest | Database & ODM |
| Socket.io | 4.x | Real-time events (game, chat, rapidfire) |
| Passport.js | latest | Authentication strategies |
| JWT | latest | Stateless auth tokens |
| Google OAuth 2.0 | latest | Social sign-in |
| bcryptjs | latest | Password hashing |
| Judge0 (RapidAPI) | CE | Sandboxed code execution |
| Google Gemini API | latest | AI mock interviews |
| Ollama (local) | llama3.2:1b | Problem hints + code evaluation |
| Cloudinary | latest | Image upload & storage |

---

## ⚡ Quick Start

### Prerequisites
- **Node.js** >= 18.x
- **MongoDB** (local or [Atlas](https://www.mongodb.com/atlas))
- **Judge0 API Key** — [RapidAPI](https://rapidapi.com/judge0-official/api/judge0-ce)
- **Google Gemini API Key** — [AI Studio](https://aistudio.google.com/app/apikey) *(for Interview feature)*
- **Ollama** *(optional, for in-editor AI hints)*
  ```bash
  # Install Ollama then pull the model
  ollama pull llama3.2:1b
  ```

---

### 1. Clone the Repository
```bash
git clone https://github.com/jayeshpandey01/code_editor.git
cd code_editor
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Install Dependencies
```bash
# Root (Frontend)
npm install

# Backend
cd backend && npm install && cd ..
```

### 4. Seed the Database *(Optional)*
```bash
# Seeds 10 starter problems into MongoDB
node backend/seed-sample-problems.js
```

### 5. Run Development Servers

Open **two terminals**:

```bash
# Terminal 1 — Backend (http://localhost:5000)
npm run backend

# Terminal 2 — Frontend (http://localhost:5173)
npm run dev
```

---

## 🔧 Environment Variables

Copy `.env.example` to `.env` and fill in all values:

| Variable | Required | Description |
|---|---|---|
| `PORT` | ✅ | Backend port (e.g. `5000`) |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Secret for signing JWT tokens |
| `GOOGLE_CLIENT_ID` | ✅ | Google OAuth app client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | Google OAuth app secret |
| `GEMINI_API_KEY` | ✅ | Google Gemini key (used by Interview backend) |
| `VITE_GEMINI_API_KEY` | ✅ | Gemini key exposed to frontend via Vite |
| `JUDGE0_API_KEY` | ✅ | Primary Judge0 RapidAPI key |
| `JUDGE0_API_KEY_1` … `_5` | ⚠️ | Extra keys for load balancing Judge0 requests |
| `CLOUDINARY_CLOUD_NAME` | ⚠️ | Cloudinary cloud name (document/avatar uploads) |
| `CLOUDINARY_API_KEY` | ⚠️ | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | ⚠️ | Cloudinary API secret |
| `NODE_ENV` | ✅ | `development` or `production` |

> ⚠️ **Never commit your real `.env` file.** It's already in `.gitignore`.

---

## 📜 Available Scripts

All scripts run from the **project root**:

| Script | Command | Description |
|---|---|---|
| Dev Frontend | `npm run dev` | Vite dev server on port 5173 |
| Dev Backend | `npm run backend` | Express + Nodemon on port 5000 |
| Build | `npm run build` | Production bundle → `/dist` |
| Preview | `npm run preview` | Preview production build locally |
| Lint | `npm run lint` | ESLint across the codebase |
| Clear Cache | `npm run clear-cache` | Remove Vite cache + `/dist` |

---

## 🔌 API Reference

All endpoints are prefixed with `http://localhost:5000/api/`

### Auth
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/register` | Register with email + password |
| `POST` | `/auth/login` | Login, returns JWT |
| `GET` | `/auth/google` | Start Google OAuth flow |
| `GET` | `/auth/me` | Returns authenticated user |

### Problems
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/problems` | List problems (filter by tag/difficulty/company) |
| `GET` | `/problems/:id` | Problem detail with test cases |
| `POST` | `/problems/:id/run` | Run code against sample cases via Judge0 |
| `POST` | `/problems/:id/submit` | Submit solution; updates user stats |

### Contests
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/contests` | List all contests |
| `GET` | `/contests/:id` | Contest detail + problems |
| `POST` | `/contests/:id/register` | Register for a contest |
| `GET` | `/contests/:id/leaderboard` | Contest leaderboard |

### Game (1v1 Battle)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/game/create` | Create a game room |
| `POST` | `/game/join` | Join by room code or matchmake |
| `GET` | `/game/:id` | Fetch game state |
| `POST` | `/game/:id/submit` | Submit code in an active game |

### AI Endpoints
| Method | Endpoint | Model | Purpose |
|---|---|---|---|
| `POST` | `/gemini` | Ollama `llama3.2:1b` | Progressive problem hints |
| `POST` | `/gemini/evaluate-code` | Ollama `llama3.2:1b` | Code quality scoring |
| `POST` | `/gemini/evaluate-review` | Ollama `llama3.2:1b` | Peer feedback scoring |
| `POST` | `/interview/start` | Google Gemini | Start AI interview session |
| `POST` | `/interview/answer` | Google Gemini | Submit answer, get evaluation |
| `GET` | `/interview/report/:id` | — | Get final interview report |

### Other
| Base Path | Purpose |
|---|---|
| `/api/rapidfire` | Rapid fire game sessions |
| `/api/mcq` | MCQ question bank |
| `/api/chat` / `/api/chats` | Chat rooms and messages |
| `/api/discussion` | Forum threads and replies |
| `/api/announcements` | Platform announcements |
| `/api/redeem` | Coin redemption |
| `/api/potd` | Problem of the Day |
| `/api/profile` | User profile updates |
| `/api/certificates` | Certificate generation |
| `/api/documents` | Subject document library |
| `/api/stats` | Global platform statistics |
| `/api/health` | Server health check |

---

## 🧩 Key Modules

### 📊 ELO Rating System
Three independent ELO ladders, all starting at 1200:
- `gameRating` — 1v1 coding battles (K=40)
- `contestRating` — weekly contests (K=40, recalculated by backend scheduler every 60s)
- `rapidFireRating` — rapid fire mode (K=40)

Each post-game result displays the exact rating delta. Form tracker records the last 5 results (W/L/D) across all game types.

### ⚙️ Judge0 Code Execution
Submissions are forwarded to Judge0 (self-hosted or RapidAPI CE). The backend rotates through up to 5 API keys (`JUDGE0_API_KEY_1` … `_5`) to handle concurrent load. Supported languages: **C, C++, Java, Python, JavaScript**.

### 🎙️ AI Interview Engine
The Interview module (`Interview.tsx`) orchestrates:
1. **Google Gemini** (backend `interview.js` route) — generates and evaluates questions
2. **Web Speech API** — continuous voice-to-text transcription in the browser
3. **Speech Synthesis API** — text-to-speech for AI questions
4. **MediaDevices API** — webcam stream for video presence scoring

No third-party speech services are required — all voice features use native browser APIs.

### 🧠 Ollama Hint System
When a user asks for help in the problem editor, the request goes to `/api/gemini` which calls `http://localhost:11434/api/chat` (local Ollama). The system prompt enforces the 5-level hint ladder — the AI is explicitly forbidden from giving executable code at any level below "Give Up".

### 💰 Coin Economy
- Earn coins: solve problems, complete POTD (+10 coins), win games/contests
- Spend coins: redeem in the store (`/redeem`) for badges, themes, or perks
- All coin transactions recorded in the `Redeem` model with reason and timestamp

---

## 🚀 Deployment

CodeThrone is pre-configured for **[Render](https://render.com)** via `render.yaml`.

### Render (Recommended)
1. Push repo to GitHub
2. Connect to Render → it auto-detects `render.yaml` (service name: `codestar-fullstack`)
3. Build: `npm install && npm run build && cd backend && npm install`
4. Start: `node backend/index.js` (serves frontend `/dist` as static files in production)
5. Set all env vars in the Render dashboard

> **Keep-alive**: The backend pings its own `/api/health` endpoint every 4 minutes to prevent Render free-tier sleep.

### Manual
```bash
npm install
cd backend && npm install && cd ..
npm run build          # Frontend → /dist
NODE_ENV=production node backend/index.js
```

---

## 🤝 Contributing

1. Fork the repo
2. Create a branch: `git checkout -b feature/your-feature`
3. Follow coding conventions: TypeScript, functional components, Tailwind CSS
4. Run `npm run lint` before committing
5. Open a Pull Request with a clear description

**Commit style**: Use [Conventional Commits](https://www.conventionalcommits.org/) — e.g. `feat: add MCQ timer`, `fix: socket reconnect on game rejoin`

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with ❤️ by the Innovision Team**

⭐ Star the repo if you find it useful!

</div>
