# Study Buddy · handoff pack for Claude Code

Everything Claude Code needs to build the hackathon prototype.

## How to use

1. Unzip this into an empty folder (this becomes your repo).
2. Create an empty **public** GitHub repo and put its URL into `PROMPT.md` (last step).
3. Open Claude Code in the folder and paste the contents of `PROMPT.md`.

## What's inside

| Path | What |
|---|---|
| `CLAUDE.md` | Project brief, stack, hackathon rules, build order. Claude Code reads this automatically. |
| `PROMPT.md` | The first message to paste into Claude Code. |
| `docs/SPEC-onboarding.md` | The 10 setup screens: behaviour, voice, parsing. |
| `docs/SPEC-learn-practise.md` | Learn mode, Practise mode, the answer checker, the optional AI check, errors. |
| `docs/SPEC-ui.md` | Design tokens, Buddy, mic button, screen-to-design map, visuals. |
| `content/strings.json` | All UI text in English, Hindi, Telugu, Marathi. |
| `content/curriculum.json` | Classes, subjects, NCERT chapter lists. |
| `content/topics/sky-blue.json` | The working topic: 5 subconcepts, 5 check questions, 9 practice questions, all in 4 languages. |
| `content/lexicon.json` | Keywords the offline checker matches, in 4 languages. |
| `tests/transcripts.json` | 31 checker cases, 6 stuck cases and parser cases the build must pass. |
| `design/` | Your approved screens from the design canvas. |

## Decisions baked in

- **Onboarding:** Welcome wave → Language → Mic permission → Name → Hi {name} → Class → Subject → Topic → Mode → Level (Practise only). Returning students skip straight to Subject.
- **Languages:** Hindi, English, Telugu, Marathi.
- **Curriculum:** NCERT only. Subjects are Maths, Science and Social Science (English is left out of the prototype).
- **Topic:** Class 10 Science, Ch 10, "Why is the sky blue?" This is the only working topic.
- **Learn mode:** levels unlock in order. Each subconcept goes explain → check question, then the level ends with exam answer → 3 practice questions → summary.
- **Practise mode:** any level, 3 questions each, with a think-aloud retry on wrong answers.
- **Voice and checking:** voice uses the browser, so no keys are needed. Checking uses keyword rules, and AI (Anthropic) is an optional add-on when a key is set.
- **Parent update:** a playable preview only, since onboarding no longer collects a parent number. It never claims to have sent anything.
