# LinguaBridge

**LinguaBridge** is a multilingual AI language learning studio built with React, Express, PostgreSQL, Firebase Authentication, and the Google Gemini API. It pairs an interactive AI tutor with speech transcription, native-style audio pronunciation, contextual translation, dynamically generated lessons and quizzes, a personal vocabulary bank, and progress analytics.

---

## Features

- **Interactive AI Tutor (`/tutor`)**
  - Natural, proficiency-aware conversation in your target language powered by Gemini (`gemini-4-hydrogen`).
  - Automatic inline grammar, spelling, and phrasing corrections alongside clear explanations in your native language.
  - Contextual example sentences and extracted key vocabulary with phonetic guides saved per language.
- **Voice Input & Audio Pronunciation**
  - Microphone recording transcribed via Gemini speech-to-text (`gemini-3.5-transcribe`).
  - On-demand audio playback via Gemini Text-to-Speech (`gemini-3.8-flash-lite-tts`) with language-matched voices (`Kore`, `Puck`, `Zephyr`, `Charon`, `Fenrir`).
- **Contextual Translator (`/translate`)**
  - Nuanced translations with phonetic pronunciation guides, literal word-by-word meanings, usage notes, formal/casual alternatives, and saved translation history.
- **Structured Lessons & Quizzes (`/lessons`)**
  - 12 curated modules across **Vocabulary**, **Grammar**, **Common Phrases**, and **Daily Conversations** at **Beginner**, **Intermediate**, and **Advanced** levels.
  - Lesson content (overview, 5 study items, 4-line dialogue, cultural note, and 4-question multiple-choice quiz) is generated dynamically for your native/target language pair.
- **Vocabulary Bank & Progress Analytics (`/dashboard`, `/progress`, `/profile`)**
  - Tracks daily learning streaks, activity points, completed lessons, quiz accuracy, and saved vocabulary with mastery toggles.
- **Authentication & Onboarding (`/auth`, `/onboarding`)**
  - Supports email/password accounts (scrypt hashing + HMAC-SHA256 JWT sessions) and Google Sign-In via Firebase Auth.
  - Guided onboarding to set native language, target language, proficiency level, and daily study goal.

---

## Supported Languages

LinguaBridge supports learning and translating across 12 languages:

| Language | Native Name | Code | BCP-47 | TTS Voice |
| :--- | :--- | :--- | :--- | :--- |
| English | English | `en` | `en-US` | Kore |
| Spanish | Español | `es` | `es-ES` | Puck |
| French | Français | `fr` | `fr-FR` | Zephyr |
| German | Deutsch | `de` | `de-DE` | Charon |
| Italian | Italiano | `it` | `it-IT` | Kore |
| Portuguese | Português | `pt` | `pt-PT` | Fenrir |
| Japanese | 日本語 | `ja` | `ja-JP` | Kore |
| Korean | 한국어 | `ko` | `ko-KR` | Zephyr |
| Mandarin Chinese | 中文 | `zh` | `zh-CN` | Kore |
| Hindi | हिन्दी | `hi` | `hi-IN` | Puck |
| Arabic | العربية | `ar` | `ar-SA` | Charon |
| Dutch | Nederlands | `nl` | `nl-NL` | Fenrir |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, React Router 7, Tailwind CSS v4, Lucide React, Motion, Recharts
- **Backend:** Node.js, Express 4 (`server.ts`, served alongside Vite middleware in development or static `dist/` in production)
- **Database:** PostgreSQL with Drizzle ORM (`drizzle-orm`, `pg`, `drizzle-kit`)
- **AI Services:** Google Gen AI SDK (`@google/genai`)
- **Auth:** Firebase Client SDK & Firebase Admin SDK (`firebase`, `firebase-admin`), plus local scrypt + JWT auth

---

## Project Structure

```text
linguabridge/
├── server.ts                     # Express API server & Vite/static entry point (port 3000)
├── index.html                    # HTML shell and Google Fonts metadata
├── vite.config.ts                # Vite + Tailwind v4 config & asset copy hook
├── package.json                  # Dependencies and npm scripts
├── .env.example                  # Sample environment variables
├── firebase-applet-config.json   # Firebase project config (gitignored; required for Google Auth)
└── src/
    ├── App.tsx                   # Client routes and onboarding/auth route guards
    ├── main.tsx                  # React entry point
    ├── index.css                 # Global styles
    ├── assets/images/            # Studio illustrations and editorial imagery
    ├── components/               # Shared UI shell and AudioPlayerButton
    ├── context/                  # AuthContext (session state & token management)
    ├── data/curriculum.ts        # Supported languages and 12-module lesson catalog
    ├── db/
    │   ├── schema.ts             # Drizzle PostgreSQL schema (7 tables + relations)
    │   ├── index.ts              # pg Pool & Drizzle client initialization
    │   ├── repository.ts         # Data-access helpers for users, lessons, vocab, chat, progress
    │   └── drizzle.config.ts     # Drizzle Kit configuration
    ├── lib/
    │   ├── gemini.ts             # Gemini tutor, translator, lesson generator, STT & TTS
    │   ├── firebase.ts           # Firebase web client initialization
    │   └── firebase-admin.ts     # Firebase Admin SDK initialization
    ├── middleware/auth.ts        # JWT/Firebase Bearer token verification & password hashing
    └── pages/                    # Landing, Auth, Onboarding, Dashboard, Tutor, Translator, Lessons, Progress, Profile
```

---

## Prerequisites

- **Node.js** (v20+ recommended)
- **PostgreSQL** database instance
- **Google Gemini API key**
- **Firebase project config** (`firebase-applet-config.json`) if using Google Sign-In

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a `.env` file in the project root (`dotenv` loads `.env` automatically). You can start from `.env.example` and add your PostgreSQL and auth settings:

```env
# Google Gemini API
GEMINI_API_KEY="your-gemini-api-key"

# PostgreSQL connection (used by src/db/index.ts)
SQL_HOST="localhost"
SQL_DB_NAME="linguabridge"
SQL_USER="your_db_user"
SQL_PASSWORD="your_db_password"

# PostgreSQL admin credentials (used by drizzle-kit via src/db/drizzle.config.ts)
SQL_ADMIN_USER="your_db_admin_user"
SQL_ADMIN_PASSWORD="your_db_admin_password"

# Optional: Secret for signing local email/password JWTs (ephemeral random secret if omitted)
JWT_SECRET="your-random-secret-key"

# Optional: Hosted application URL
APP_URL="http://localhost:3000"
```

> **Note:** `src/lib/firebase.ts` and `src/lib/firebase-admin.ts` import `firebase-applet-config.json` from the repository root (this file is listed in `.gitignore`). Ensure it is present with your Firebase `projectId` and web client configuration if you use Google Sign-In.

### 3. Push the database schema

Apply the Drizzle schema (`users`, `chat_messages`, `lesson_progress`, `quiz_attempts`, `vocabulary_bank`, `translation_history`, `activity_logs`) to PostgreSQL:

```bash
npx drizzle-kit push --config=src/db/drizzle.config.ts
```

### 4. Run the development server

```bash
npm run dev
```

The Express API and Vite frontend run together on `http://localhost:3000`.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Express + Vite development server on port `3000` (`tsx server.ts`) |
| `npm run build` | Build the Vite production bundle into `dist/` and copy `src/assets` |
| `npm run start` | Serve the production build with Express (`NODE_ENV=production tsx server.ts`) |
| `npm run preview` | Preview the built frontend with Vite (`vite preview`) |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove `dist` and `server.js` |

---

## API Overview

All `/api/*` routes except `/api/health`, `/api/auth/register`, and `/api/auth/login` require an `Authorization: Bearer <token>` header (either a local session JWT or a Firebase ID token).

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check (`{ status: "ok" }`) |
| `/api/auth/register` | `POST` | Register a new email/password account |
| `/api/auth/login` | `POST` | Sign in with email and password |
| `/api/auth/me` | `GET` | Fetch (or sync Firebase) authenticated user profile |
| `/api/profile` | `PUT` | Update display name, languages, level, daily goal, onboarding |
| `/api/progress` | `GET` | Fetch streaks, activity stats, lessons, quizzes, and vocab summary |
| `/api/tutor/history` | `GET` / `DELETE` | Load or clear tutor conversation history for the active target language |
| `/api/tutor/chat` | `POST` | Send a message to the AI Tutor and receive reply, correction, examples, and vocabulary |
| `/api/speech/transcribe` | `POST` | Transcribe base64 audio into text via Gemini |
| `/api/speech/tts` | `POST` | Synthesize WAV pronunciation audio for a given text and language |
| `/api/translate` | `POST` | Translate text with phonetics, literal meaning, usage notes, and alternatives |
| `/api/translate/history` | `GET` | Retrieve saved translation history |
| `/api/lessons` | `GET` | List catalog lessons with completion and quiz status |
| `/api/lessons/:lessonId` | `GET` | Get (or generate & cache) structured lesson content and quiz |
| `/api/lessons/:lessonId/complete` | `POST` | Mark a lesson complete and add learned words |
| `/api/lessons/:lessonId/quiz` | `POST` | Record a lesson quiz attempt |
| `/api/vocabulary` | `GET` / `POST` | List or add words to the user's vocabulary bank |
| `/api/vocabulary/:id` | `PATCH` | Toggle mastered status on a vocabulary item |
