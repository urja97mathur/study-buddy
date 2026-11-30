# Learn mode, Practise mode and the answer checker

The prototype has one working topic: **Why is the sky blue? (scattering of light)**, Class 10 Science, Ch 10. All its content is in `content/topics/sky-blue.json`. Build everything data-driven so a second topic is just another JSON file.

## 1 · Topic structure

```
topic
 ├─ levels: intro → intermediate → advanced
 │    └─ subconcepts (intro: 2, intermediate: 2, advanced: 1)
 │         ├─ prompt          what Buddy asks the student to explain
 │         ├─ ideas[]         2–3 key ideas, each with keyword rules + a follow-up question
 │         ├─ hint            Buddy's short explanation when the student is stuck
 │         ├─ visual          id of the SVG visual (SPEC-ui)
 │         └─ check           one quick check question with its own ideas
 ├─ examQuestions[level]      the "say it like the exam" question for each level
 └─ practice[level]          3 practice questions per level, each with ideas
```

Every text field has `en`, `hi`, `te`, `mr`. Questions are **shown in English** on the card (that's the exam language) and **spoken by Buddy in the student's language**; the card shows the student's language underneath in smaller text when it isn't English.

## 2 · Learn mode

A Learn session covers **one level**. Levels unlock in order: intro first; intermediate after intro is complete; advanced after intermediate. Progress is saved in `localStorage` (`sb.progress.sky-blue`). Learn starts at the first incomplete level. Add `?demo=1` to the URL to unlock all levels (for judges and the demo video); show a level picker in Learn mode when demo is on.

### 2a · The explain loop (one subconcept) on `Learn.dc.html`

1. Buddy says the subconcept `prompt` (mood `talk`). The visual sits still in the top half. Progress dots at the top: one per subconcept in this level.
2. The student taps the mic and explains. The live transcript shows under `learn.youSaying` ("You're saying").
3. On final transcript → Buddy `think` → run the checker (§5) → merge newly covered ideas into this subconcept's covered set (coverage accumulates across turns).
4. **All ideas covered** → Buddy `happy`, says a short praise (`buddy.praise`, rotate between variants) → go to the check question (2b).
5. **Some ideas missing** → Buddy names one thing they got right, in a single line (`buddy.gotIt` + the idea's short label), then asks the **follow-up** of the first missing idea. Back to step 2.
6. **Stuck** → if the transcript matches a stuck phrase (lexicon `STUCK`), or the same idea is still missing after **2** follow-ups: Buddy says the `hint` while the visual animates, then `buddy.tryAgain` ("Now try telling me again."). Back to step 2.
7. **After a hint, one more try.** If ideas are still missing, Buddy says `buddy.moveOn` (mood `encourage`), marks the missing ideas as **shaky**, and moves to the check question anyway. Never trap a child in a loop.

Max turns per subconcept: 6 (safety net; then move on as in step 7).

### 2b · Check question (`Check.dc.html` → `CheckResult.dc.html`)

- Card: `check.counter` ("Question 1 of 2", counting subconcepts in this level), `check.takeTime`, the question, a **Hear it** button (Buddy reads it in the student's language).
- The student answers by voice. Run the checker on the question's ideas.
- Result screen: `result.all` / `result.some` ("Almost! You got 2 of 3.") / `result.none`, and the list **Key ideas in your answer** with a tick or an empty circle per idea. Missing ideas get `result.notYet`.
- Buttons: **Go over it** (Buddy says the hint for this subconcept, visual animates, then returns to this result screen) and **Next** (next subconcept, or the exam answer after the last one).
- Missing ideas in the check are added to **shaky**.

### 2c · Exam answer (`ExamAnswer.dc.html`)

After the last subconcept of the level:

1. Buddy says `exam.ask` ("Now say it the way you'd write it in your exam, in English.") and shows the level's `examQuestion`.
2. Recognition switches to **`en-IN`** for this one turn.
3. Show **`exam.title`**, `exam.sub` ("Your words, written neatly."), `Q. {question}`, and the cleaned answer:
   - **Without AI:** the student's own transcript, cleaned: capitalise the first letter of each sentence, end with a full stop, remove fillers ("um", "uh", "like", "so basically" at the start), and **bold** any term from `topic.examTerms` that appears.
   - **With AI** (key set): send the transcript to `/api/evaluate` with `mode: "exam"`; it returns a tidied exam answer that keeps the student's meaning and wording as far as possible (no new facts). Bold `examTerms` the same way.
4. Buttons **Save to notes** (store in `localStorage` `sb.notes`, show `exam.saved`) and **Say it again**.
5. If the transcript is empty or under 5 words, Buddy says `exam.tooShort` and asks again.

### 2d · Practice (end of level)

The level's 3 practice questions, same screens as the check question (counter "Question 1 of 3"). If an answer misses ideas, before showing the result Buddy names one idea they got (`buddy.gotIt`) and says `practice.thinkAloud` ("But something is missing. Tell me the full answer once more."), or `practice.tryOnce` if they got none, and listens once more; the checker runs on both transcripts combined. Then the result screen.

### 2e · Summary (`Summary.dc.html`)

- `summary.kicker` ("Today's session"), `summary.title` ("Great work today, Urja!").
- **You covered:** subconcept titles where every idea was covered.
- **Still a bit shaky:** the short labels of shaky ideas, plus `summary.next` ("We'll start here next time.").
- **Parent update:** the design says "Your parent has been sent a voice update." The prototype has no parent contact, so **do not claim it was sent**. Show `summary.parent` ("Your parent's update is ready.") with a **▶ Play** button that speaks `summary.parentVoice` in the student's language (filled with name, topic and counts). This is a preview of the real feature.
- Mark the level complete (unlocks the next level). Buttons: `summary.nextLevel` (when there is one) and `summary.done` (back to Mode).

## 3 · Practise mode

- Screen 10 (Level) → that level's 3 practice questions → result after each → a short summary (score + shaky ideas). No explain loop, no locks.
- Same think-aloud retry on a wrong answer (§2d).

## 4 · Buddy's lines inside the loop

All in `content/strings.json` under `buddy.*`. Keep every spoken line under ~25 words; hints under ~45 words. Buddy never says "wrong"; it says "almost" or "let's look at one more thing".

## 5 · The answer checker (offline, keyword rules)

Implement in `src/lib/checker.ts`. Pure functions, fully unit-tested.

**Lexicon.** `content/lexicon.json` maps group names (e.g. `BLUE`, `SCATTER`, `RED`) to keyword lists covering English, romanised Hindi, Hindi and Marathi (Devanagari, including English loanwords as speech recognition writes them, like `ब्लू`, `वेवलेंथ`), and Telugu.

**Idea rules.** Each idea has `match`: a list of alternatives; each alternative is a list of group names that must **all** appear. The idea is covered if **any** alternative is satisfied.

```json
{ "id": "s3-i1", "match": [["BLUE", "MORE"], ["BLUE", "SCATTER"]] }
```

**Matching a keyword against a normalised transcript** (normalisation as in SPEC-onboarding "Parsing"):

- Split the transcript into words on whitespace.
- A keyword with a space (e.g. `white light`) matches as a phrase anywhere in the normalised text.
- A single-word keyword matches a word that **starts with** it (prefix match), so `scatter` matches `scattering` and `कण` matches `कणों`.
- **Whole-word keywords** are written with a leading `=` in the lexicon (e.g. `=no`, `=कम`, `=ना`). They match only a whole word. This stops `कम` (less) matching `कमरे` (room) and `no` matching `now`.
- Matching is case-insensitive and nukta-insensitive.

**Stuck detection.** `STUCK` phrases (any language) anywhere in the transcript → stuck.

**Confidence.** If the recogniser returns a confidence > 0 and < 0.6 for the final result, don't score; Buddy says `err.noisy` and asks again (counts as a miss).

**Tests.** `tests/transcripts.json` has cases for every subconcept, check question and several practice questions in all four languages, including false-positive traps. `npm test` must pass all of them. If a case fails, fix the lexicon or the matcher, never the expected result (unless it's clearly a mistake in the test, then say so in the commit message).

## 6 · Optional AI check (`POST /api/evaluate`)

Only when `ANTHROPIC_API_KEY` is set. The UI shows a tiny line in the footer of the Learn screen: `AI check: on` or `AI check: key not set (offline checker)`.

Request:
```json
{ "mode": "ideas", "lang": "hi", "question": "Why is the sky blue?",
  "transcript": "...", "ideas": [{ "id": "s3-i1", "text": "Air particles scatter blue light much more than red" }] }
```
Response: `{ "covered": ["s3-i1"] }`. For `"mode": "exam"`: `{ "answer": "..." }`.

Server calls the Anthropic Messages API (`https://api.anthropic.com/v1/messages`, header `x-api-key`, `anthropic-version: 2023-06-01`, model from `ANTHROPIC_MODEL`, default `claude-haiku-5-5`), asking for strict JSON. Prompt rules: judge **meaning**, in any language or mix; ignore grammar, accent and spelling; an idea counts only if the student actually expressed it; never add facts in exam mode. Timeout 6s. On any error or timeout, return `{ "covered": [] }` and the client uses the rules alone. **Client result = rules ∪ AI.**

## 7 · Voice behaviour and errors (all screens)

- **Recognition:** `continuous = true`, `interimResults = true`, `lang` = the student's language (exam answer: `en-IN`). Show interim text live.
- **Stop:** 3 seconds of silence after speech, or a second tap on the mic.
- **No speech:** if nothing is heard within 8 seconds, stop; Buddy says `err.silence` ("Take your time. Tap the mic when you're ready."). Counts as a miss.
- **Low confidence:** < 0.6 (and > 0) → `err.noisy` ("It's a bit noisy. Can you come closer and say it again?"). Counts as a miss.
- **Didn't understand** (nothing parseable on a choice screen) → `err.didntGet`. Counts as a miss.
- **2 misses in a row on the same step** → Buddy says `err.typeOffer` and the keyboard icon appears; typed text goes through the same handler. Reset the miss count when a step succeeds.
- **Mic blocked** (`not-allowed`) → `mic.blocked` and typing mode.
- **Unsupported browser** → typing mode from the start, `err.noVoice` shown once.
- **Speech out:** queue utterances; cancel any speech when the student taps the mic. If no voice exists for the language, skip speaking silently (text is always on screen).
- Buddy's mood follows the state: `talk` while speaking, `listen` while recording, `think` while checking.
