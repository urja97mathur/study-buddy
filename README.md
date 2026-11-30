# Study Buddy

**Learn a concept by explaining it out loud, in your own language.**

Study Buddy is a voice-first study companion for Indian students in Classes 6–10, many of them the first in their family to study in English. The student explains an idea to Buddy, a friendly older-sibling character, in **Hindi, English, Telugu, Marathi or a mix**. Buddy checks the explanation against a few key ideas, asks about what's missing, explains when they're stuck, and then helps them say it as an **English exam answer**.

**Live demo:** https://study-buddy-two-lemon.vercel.app (open in Chrome and allow the microphone; add `?demo=1` to unlock all Learn levels)

Built for the Scaler HackOS × Wispr hackathon (education theme). The prototype has one fully working topic: **Class 10 Science, Ch 10: "Why is the sky blue?"** (scattering of light). Its three levels have 5 subconcepts, 5 check questions and 9 practice questions, all in 4 languages.

![Onboarding: language, name, class, mode](docs/screenshots/onboarding.png)
![Learn: explain loop, check result, exam answer, session summary](docs/screenshots/learn.png)
![Hindi practice, the explain loop asking "but why blue?", and typing mode in a browser without voice](docs/screenshots/languages.png)

## Run it

### Docker (recommended)

```bash
docker compose up --build
```

Open **http://localhost:3000**. No `.env` file and no keys are needed: the whole flow runs on the offline checker.

### Local (Node 20+)

```bash
npm install
npm run build && npm start        # production build on http://localhost:3000
# or, for development with hot reload:
npm run dev                       # Vite on http://localhost:5173, API on :3000
npm test                          # checker, parser and learn-loop tests (Vitest)
```

### Optional: AI check

```bash
cp .env.example .env              # then set ANTHROPIC_API_KEY=...
docker compose up --build
```

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | Server port |
| `ANTHROPIC_API_KEY` | *(empty)* | Turns on the AI check. Without it the app uses the offline checker only. |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` | Model for the AI check |

### Vercel

The repo deploys to Vercel as is: `vercel.json` builds the Vite app to `dist/`, and `api/health.js` / `api/evaluate.js` run the same API code as the Express server. Set `ANTHROPIC_API_KEY` in the project's environment variables to turn on the AI check there.

## Browser note

- **Use Chrome** (desktop or Android). Voice input uses the browser's Web Speech API, which Chrome supports; Firefox and Safari don't fully support it.
- **Allow the microphone** when asked. If you blocked it, tap the lock icon in the address bar → Site settings → Microphone → Allow.
- **Secure origin required.** `http://localhost:3000` counts as secure, so Docker on your own machine works. A deployed link must be **HTTPS**; on plain `http://<LAN-IP>` Chrome won't open the mic.
- No voice support, or mic blocked? Study Buddy switches to **typing mode**, and every step works by typing or tapping.
- Buddy's voice uses the phone's built-in text-to-speech. If the phone has no voice for a language (some phones lack Telugu or Marathi), Buddy's lines are shown as text only.

## How it works

### The flow

1. **Onboarding** (10 screens, one task each, tap *or* speak): Welcome → Language → Mic permission → Name → Hi {name} → Class → Subject → Chapter → Learn or Practise → Level (Practise only). Returning students skip straight to Subject, and a "Not you?" link resets the profile.
2. **Learn** (one level per session; levels unlock in order):
   - **Explain loop:** Buddy asks the student to explain a subconcept. Coverage of the key ideas builds up across turns. Buddy says one thing they got right and asks about the first missing idea. If the student says "I don't know" / "पता नहीं" / "తెలియదు", or misses the same idea after 2 follow-ups, Buddy explains while the visual animates, gives one more try, then moves on and marks those ideas as *shaky*. It never traps a child in a loop.
   - **Check question** → result screen with a tick per key idea and a **Go over it** replay.
   - **Exam answer:** the student says it in English, and Buddy shows "your words, written neatly" with exam terms in bold. It can be saved to notes.
   - **3 practice questions:** if an answer misses an idea, Buddy says what they got right and that something is still missing (*"Good, you said: … But something is missing. Tell me the full answer once more."*), then listens once more and checks both answers together. This is different from the mic not catching them, which gets *"Sorry, I didn't catch that. Can you say it again?"*.
   - **Summary:** what they covered, what's still shaky, and a **playable parent update** (a preview; nothing is sent).
3. **Practise:** pick any level → 3 questions with the same think-aloud retry → score.

Add `?demo=1` to the URL to unlock all Learn levels and show a level picker (for judges and demo videos).

### Voice

- **In:** `SpeechRecognition` / `webkitSpeechRecognition` with `hi-IN`, `en-IN`, `te-IN` or `mr-IN` (always `en-IN` for the exam answer), continuous with live interim text. Listening stops after 3 s of silence or a second tap. If nothing is heard within 8 s, Buddy says "Take your time". Results with confidence below 0.6 get "It's a bit noisy…". After 2 misses in a row a keyboard button appears.
- **Out:** `speechSynthesis`, picking a voice that matches the language. Lines are queued, and tapping the mic cuts Buddy off.
- **`/#debug`** shows raw transcripts, confidence, the normalised text and the device's voice list. Use it to test on a phone.

### The answer checker (offline)

Each key idea has match rules over multilingual keyword groups in [`content/lexicon.json`](content/lexicon.json):

```json
{ "id": "s3-i1", "match": [["BLUE", "MORE"], ["BLUE", "SCATTER"]] }
```

An idea is covered if **any** alternative has **all** its groups present. Transcripts and keywords are normalised the same way: lowercase, NFC, nukta and ZWJ/ZWNJ stripped, punctuation dropped, Devanagari and Telugu digits converted. Single keywords match as word prefixes (`scatter` → `scattering`, `कण` → `कणों`). `=word` means whole word only (so `कम` doesn't match `कमरे`, and `no` doesn't match `now`), and multi-word entries match as phrases.

`npm test` runs every case in [`tests/transcripts.json`](tests/transcripts.json) (31 checker cases in 4 languages including false-positive traps, 6 stuck cases, and 24 name/class/yes-no parser cases) plus tests for the learn loop and the exam-answer cleaner.

### What the optional key adds

With `ANTHROPIC_API_KEY` set, the server's `POST /api/evaluate` asks Claude (Messages API, JSON-schema output, 6 s timeout) to:

- **judge meaning**, not keywords, so paraphrases and code-mixed answers the lexicon misses still count. The result is **rules ∪ AI**, so the AI can only add ideas, never remove what the rules found;
- **tidy the exam answer** into clean English sentences while keeping the student's wording and adding no new facts.

Any error, timeout or refusal falls back silently to the offline result. The Learn screen footer shows `AI check: on` or `AI check: key not set (offline checker)`. `GET /api/health` returns `{ ok, ai }`.

## Project layout

```
content/            strings (4 languages), curriculum, topic JSON, lexicon
src/lib/            normalize, checker, parse, exam-answer cleaner, storage, AI client
src/flow/           navigation reducer, learn-loop decisions (pure, tested)
src/voice/          useSpeech (recognition), speak (TTS queue), useVoiceStep (misses, typing fallback)
src/components/     Buddy (6 moods), MicButton, visuals, shell
src/screens/        onboarding, choices, learn/*, practise
server/             Express: static files, /api/health, /api/evaluate
tests/              transcripts.json + Vitest suites
design/             approved screen designs (reference)
```

Everything is stored in `localStorage` only (`sb.profile`, `sb.progress.sky-blue`, `sb.notes`). There are no accounts and no server-side data.

## What's next

- **Natural Indian voices with [Sarvam AI](https://www.sarvam.ai/).** Buddy currently speaks with the device's built-in voice, which can sound robotic, and some phones have no Telugu or Marathi voice. Because almost every line Buddy says is fixed text (in `content/`), these lines can be **pre-recorded once** with Sarvam's text-to-speech and shipped as audio files. Every student would then hear a natural Indian voice with no key needed at runtime. Lines with the student's name would keep the device voice.
- **Better recognition for Telugu, Marathi and code-mixed speech** with Sarvam's speech-to-text, as an optional server-side upgrade (like the AI check) for a hosted version.
- **More topics:** each chapter is a JSON file of subconcepts, key ideas and lexicon groups, and the app is already data-driven.
- **A real parent update** over WhatsApp or SMS, once onboarding collects a parent's number with consent.

## Limitations (prototype)

- One working topic. Other chapters show "Coming soon", and adding a topic means adding a JSON file and its lexicon groups.
- The keyword checker is deliberately lenient and will miss some paraphrases; that's what the optional AI check is for.
- The parent update is a spoken preview. There is no parent contact and nothing is sent.
- Speech recognition quality for Telugu and Marathi depends on the device and on Chrome's speech service (it needs network access).
