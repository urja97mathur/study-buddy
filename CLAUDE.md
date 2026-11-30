# Study Buddy

A voice-first study companion for Indian students in Classes 6–10, many of them the first in their family to study in English. The student learns a concept by **explaining it out loud** to Buddy, in their own language or a mix (Hindi, English, Telugu, Marathi). Buddy checks the explanation against a few key ideas, asks about what's missing, explains when they're stuck, and turns their understanding into an English exam answer.

This repo is a **hackathon prototype** (Scaler HackOS × Wispr, education theme). Submission deadline: **30 Nov 2026, 11:59 pm IST**. Build a working prototype, not a full product.

## Read these first

| File | What it covers |
|---|---|
| `docs/SPEC-onboarding.md` | The 10 setup and choice screens, in order, with behaviour |
| `docs/SPEC-learn-practise.md` | Learn mode, Practise mode, the answer checker, exam answer, summary, error handling |
| `docs/SPEC-ui.md` | Design tokens, Buddy character, mic button, how to use the design files |
| `content/strings.json` | All UI text in en / hi / te / mr |
| `content/curriculum.json` | Classes, subjects, chapter lists (NCERT) |
| `content/topics/sky-blue.json` | The one fully working topic: subconcepts, key ideas, prompts, hints, questions |
| `content/lexicon.json` | Multilingual keyword groups the checker matches against |
| `tests/transcripts.json` | Test cases the checker must pass |
| `design/*.dc.html` | The approved screen designs (reference only, see SPEC-ui) |

When the specs and the design disagree on layout or look, **the design wins**. When they disagree on behaviour, **the spec wins**.

## Hard requirements (the build is rejected if any fail)

1. **Public GitHub repo.**
2. **`docker-compose.yml`** at the root. `docker compose up --build` starts the app.
3. App served on **port 3000** (`ports: - "3000:3000"`). Opening `http://localhost:3000` shows the app's first screen, not a default server page.
4. **Starts and shows its main screen with no secret keys.** Every feature that needs a key must degrade gracefully and show a small "key not set" note. The core loop must work fully offline from keys (it does: voice uses the browser, checking uses keyword rules).
5. **`.env.example`** with placeholder values. The app must start with no `.env` file.
6. Our own code, well over 300 lines, written during the hackathon. No starter template with light edits.

## Stack

- **Frontend:** Vite + React + TypeScript. Mobile-first single page, max width 430px, centred on desktop.
- **Server:** Node 20 + Express. Serves the built frontend and two API routes:
  - `GET /api/health` → `{ ok: true, ai: boolean }` (`ai` is true only when `ANTHROPIC_API_KEY` is set)
  - `POST /api/evaluate` → optional AI check (see SPEC-learn-practise §6). Returns `501 { error: "key not set" }` without a key.
- **Voice in:** browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`). Language codes `hi-IN`, `en-IN`, `te-IN`, `mr-IN`. No keys.
- **Voice out:** browser `speechSynthesis`, picking a voice that matches the language. If the phone has no voice for that language, show the text only (no error).
- **Answer checking:** client-side keyword rules from `content/lexicon.json` (works offline). The AI check, when a key is set, is added on top: union of both results.
- **Storage:** `localStorage` only (profile, progress, saved notes), wrapped in try/catch.
- **Tests:** Vitest. `npm test` runs `tests/transcripts.json` through the checker and the name/class/yes-no parsers.

Voice recognition needs Chrome (desktop or Android) and a secure origin. `http://localhost:3000` counts as secure, so Docker locally works. A deployed link must be HTTPS.

## Docker

- Multi-stage `Dockerfile`: build the frontend, then a slim runtime that runs the Express server.
- `docker-compose.yml`: one service, `ports: - "3000:3000"`, `env_file` optional (`required: false`), `PORT=3000` default.
- Server reads `PORT` (default 3000) and `ANTHROPIC_API_KEY` (optional).

`.env.example`:
```
PORT=3000
# Optional. Without it the app uses the offline keyword checker.
ANTHROPIC_API_KEY=
ANTHROPIC_MODEL=claude-haiku-5-5
```

## Build order (check each phase works before moving on)

1. **Scaffold:** Vite React TS app, Express server, Dockerfile, compose, `.env.example`, `/api/health`. Verify `docker compose up --build` serves a placeholder on :3000.
2. **Design system:** tokens, fonts, `Buddy` component (6 moods), `MicButton` (idle / listening / processing), screen shell. Port SVG and colours exactly from `design/`.
3. **Voice layer:** `useSpeech` hook (listen with silence timers, confidence, errors) and `speak()` with voice fallback. A small debug page at `/#debug` that shows raw transcripts helps testing.
4. **Checker + parsers + tests:** implement `content/lexicon.json` matching, name/class/yes-no parsing. `npm test` must pass every case in `tests/transcripts.json`.
5. **Onboarding:** screens 1–10 per SPEC-onboarding.
6. **Learn mode:** subconcept loop, visuals, check questions, check result, exam answer, summary.
7. **Practise mode:** level picker, 3 questions per level, results.
8. **Optional AI check:** `/api/evaluate` with Anthropic, merged with rules.
9. **Finish:** README (what it is, how to run, how it works, what needs a key), push to GitHub, optional deploy.

## Conventions

- All user-facing text comes from `content/strings.json` or topic JSON. No hard-coded English in components.
- One task per screen. Choices move forward immediately; no Next buttons.
- Every choice can be tapped **or** spoken.
- Keep components small; put flow logic in a reducer/state machine (`src/flow/`).
- Don't fake things. If something isn't implemented (e.g. sending the parent update), the UI says "ready" or "preview", never "sent".
