# SafarStudy

> *“Every journey is a learning opportunity.”*

AI-powered micro-learning companion for commuters and smart destination alerts to help users never miss their stop.

---

## Key Features

1. **AI-Powered Personalised Learning**
   - Upload **PDFs**, **handwritten notes** (images), or enter any **topic / question**.
   - Select your learning goal (**Exam Preparation**, **Coding**, **Aptitude**, or **Interview Preparation**), commute duration (`10`–`45` min), and language (**English**, **हिन्दी**, or **मराठी**).
   - Generates bite-sized lessons, quick revision summaries, interactive flip flashcards, and subject-only MCQ quizzes via **Gemini AI** (with client-side PDF text extraction, open knowledge synthesis, and offline concept bank support).
   - Switch any study pack between **English**, **हिन्दी**, and **मराठी** on demand inside the Study Player (with offline caching per language).

2. **Ask AI Assistant (Bottom-Right)**
   - Floating **Ask** Q&A drawer connected directly to Gemini for multi-turn explanations, coding help, math, comparisons, and study-pack context, with **Listen** audio playback.

3. **Offline Learning Mode (PWA + IndexedDB)**
   - Service Worker app-shell caching and **IndexedDB** (`safarstudy_db`) persistence for lessons, flashcards, quizzes, uploaded files, and saved locations.
   - Search and save any concept directly to your **Offline Pack** from the Offline Vault, and test offline readiness with the built-in **Test Offline Mode** toggle.

4. **Audio-First Study Mode**
   - Reads lessons and summaries aloud via the Web Speech API (`en-IN`, `hi-IN`, `mr-IN`) with adjustable playback speed (`0.85x`–`1.5x`) and voice selection.
   - Hands-free **Audio Flashcards** speak the prompt, pause for recall, chime, and reveal the answer.

5. **Smart Destination Alerts (Pickup → Destination)**
   - Plan routes from **Pickup → Destination** using **Live GPS** detection, multi-source global place search (Photon, OpenStreetMap Nominatim, Open-Meteo, saved stops, or pasted `lat, lng` coordinates / Google Maps links).
   - Multi-modal alerts: on-screen arrival modal, synthesized Web Audio transit chime, browser notifications, and device vibration—plus a **Timer Fallback** and **Demo Simulation Mode**.

6. **Learning Progress Dashboard**
   - Tracks completed lessons, quiz accuracy, flashcards reviewed/mastered, daily streaks, and weekly commute study minutes.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **AI & Knowledge:** Google Gemini REST API (`gemini-2.5-flash` / `2.0-flash` / `2.5-pro`), `pdfjs-dist` (client-side PDF text extraction), Open Knowledge & Translation helpers
- **Offline & Browser APIs:** Service Worker (`public/sw.js`), IndexedDB, Web Speech API, Web Audio API, Geolocation API, Vibration & Notification APIs

---

## Local Setup

```bash
npm install
npm run dev
```

### Optional: Pre-configure Gemini API Key
Copy `.env.example` to `.env` (never committed—ignored by `.gitignore`):

```bash
cp .env.example .env
```

Set `VITE_GEMINI_API_KEY=your_key_here`, or paste your Gemini API key directly inside the app's **Settings** modal, **AI Studio**, or the **Ask** drawer (stored locally in your browser).

### Production Build

```bash
npm run build
```
