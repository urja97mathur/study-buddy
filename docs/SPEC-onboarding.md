# Onboarding and choice screens

Principles: one task per screen, everything works by tap **or** voice, no Next buttons, and Buddy never speaks before the student has chosen a language. All text comes from `content/strings.json` (keys shown in `code`).

## First visit vs returning

- **First visit:** screens 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 (→ 10 if Practise).
- **Returning student** (profile saved in `localStorage` key `sb.profile` = `{ lang, name, cls }`): 1 → 5 → 7 → 8 → 9 (→ 10). The language, name and class are remembered.
- A small "Not you?" link on screen 5 (returning only) clears the profile and restarts at screen 2.

## 1 · Welcome (`Main.dc.html`)

- Buddy appears (pop-in, ~300ms) and waves (`wave` mood). No text, no button, **no sound** (browsers block audio before the first tap, and we don't know the language yet).
- Auto-advances after **2 seconds**.

## 2 · Language (`Language.dc.html`)

- Greeting bubbles as in the design: `नमस्ते!`, `Hello!`, `నమస్కారం!` (static text, not spoken).
- Four tiles, each in its own script: **हिंदी · English · తెలుగు · मराठी**.
- **Tap a tile:** Buddy says the language name in that language, then `language.confirm` ("Let's talk in Hindi!"). This tap is the first user gesture, so audio is allowed from now on. Advance.
- **Voice:** the mic listens with `en-IN`. Accept any of: hindi / हिंदी / हिन्दी · english / इंग्लिश / ఇంగ్లీష్ · telugu / తెలుగు / तेलुगु · marathi / मराठी. Not recognised → `err.pickLang`.
- Sets `lang` (`hi` | `en` | `te` | `mr`). From here on, all Buddy speech and screen text use this language; recognition uses its code (`hi-IN`, `en-IN`, `te-IN`, `mr-IN`).

## 3 · Mic permission (`MicAccess.dc.html`)

- Buddy (`listen` mood, hand to ear) says `mic.ask` ("I want to hear you. Tap Allow.").
- Big button **Allow** calls `navigator.mediaDevices.getUserMedia({ audio: true })` (then stops the tracks) to trigger the browser prompt.
- **Granted:** advance.
- **Denied, or error:** show `mic.blocked` with a short illustration of the lock/site-settings icon, plus a **Type instead** button that enables typing mode for the whole session and advances.
- **No SpeechRecognition support** (non-Chrome): skip this screen, show `err.noVoice` once on screen 4, enable typing mode.
- If permission was already granted (Permissions API says `granted`), skip this screen.

## 4 · Your name (`Name.dc.html`)

- Buddy: `name.ask` ("What's your name?"). The mic opens automatically **once** after Buddy finishes speaking; afterwards the student taps the mic.
- Parse the transcript to a name (see "Parsing" below). Show `name.heard` ("I heard") and the name big, plus two buttons: **✅ `name.thatsMe`** and **🔁 `name.sayAgain`**.
- Saying "yes / haan / हाँ / అవును / हो" confirms; "no / नहीं / కాదు / नाही" = say again.
- After **2 misses** (empty result, low confidence, or "say again" twice), show a text field `name.typeIt`.
- This screen doubles as the mic test: if it works, voice works for the rest of the app.
- Save the name exactly as heard (in the script it came in, e.g. `उर्जा`, `రవి`, `Urja`). Capitalise Latin names.

## 5 · Hi {name} (`Hello.dc.html`)

- Buddy waves; text `hello.title` ("Hi Urja!") and `hello.sub` ("Let's learn together."). Buddy says the title.
- Auto-advance after **1.5s** (or when the speech ends, whichever is later).

## 6 · Class (`Class.dc.html`)

- Buddy: `class.ask`. Five tiles, 6–10 (label `class.label` + number).
- Voice: parse class from transcript (digits, ordinals, Hindi/Marathi/Telugu words; see "Parsing"). Out of range (1–5, 11–12) → `class.range`.
- Tap or recognised voice → highlight → Buddy says `class.confirm` ("Class 10, got it!") → advance. A wrong class can be fixed with the back arrow.

## 7 · Subject (`Subject.dc.html`)

- Header chip: `Class {cls}`. Buddy: `subject.ask`.
- Three tiles: **Maths, Science, Social Science** (`subject.maths`, `subject.science`, `subject.sst`). English is not in the prototype.
- Voice keywords: maths/math/गणित/గణితం · science/विज्ञान/సైన్స్/విజ్ఞాన · social/सामाजिक/सोशल/సాంఘిక/social science/sst.
- One subject per session.

## 8 · Topic (`Topic.dc.html`)

- Header chip: `Class {cls} · {subject}`. Buddy: `topic.ask` ("Pick a chapter.").
- Chapter list from `content/curriculum.json` for that class and subject: NCERT chapter numbers and titles, grouped under section headings (Science: Physics / Chemistry / Biology; Social Science: History / Geography / Political Science / Economics).
- **Only chapters with `"topic"` set in curriculum.json are active.** In the prototype that is Class 10 Science, Ch 10 "The Human Eye and the Colourful World" → topic `sky-blue`. Other chapters show a small `topic.soon` badge; tapping one makes Buddy say `topic.onlyThis`.
- Class 10 Maths shows its real chapter list, all "coming soon". For any class/subject with no list in curriculum.json, show no list: Buddy says `topic.tryClass10` and the screen shows one shortcut tile to the demo chapter (`demoShortcut`).
- Voice: "chapter 10" / "10" / "दसवां चैप्टर" or a title keyword ("human eye", "sky", "scattering", "आसमान", "ఆకాశం", "आकाश") selects the chapter.
- Chapter titles stay in English (they match the textbook); Buddy reads them in English.

## 9 · Mode (`Mode.dc.html`)

- Header chip: `Ch 10 · The Human Eye and the Colourful World`. Buddy: `mode.ask` ("Learn it, or practise it?").
- Two tiles: **Learn** (`mode.learnSub`: "Explain it to Buddy") and **Practise** (`mode.practiseSub`: "Answer questions").
- Voice: learn/सीख/నేర్చు/शिक · practise/practice/प्रैक्टिस/सराव/ప్రాక్టీస్.
- Learn → Learn mode at the first level not yet completed (see SPEC-learn-practise). Practise → screen 10.

## 10 · Level (`Level.dc.html`, Practise only)

- Buddy: `level.ask` ("How tricky should it be?"). Three tiles: **Intro** ("Start with the basics"), **Intermediate** ("A step up"), **Advanced** ("Board-exam style questions").
- In **Practise**, all levels are always open; the student picks freely.
- Voice: intro/basic/शुरुआत/सुरुवात/మొదలు · intermediate/medium/मीडियम/मध्यम/మధ్యస్థ · advanced/hard/मुश्किल/कठीण/కష్టం.

## Parsing (implement in `src/lib/parse.ts`, covered by tests)

Normalise every transcript first: lowercase, Unicode NFC, strip nukta (U+093C), ZWJ/ZWNJ (U+200C/U+200D), punctuation (keep letters, combining marks, digits, apostrophes), convert Devanagari (०–९) and Telugu (౦–౯) digits to ASCII.

**Name.** Remove filler words (my, name, is, i, am, i'm, this, it's, hello, hi, namaste · मेरा, नाम, है, मैं, हूँ, हूं, नमस्ते · mera, naam, hai, main · నా, పేరు, నేను, నమస్తే, హలో · माझं, माझे, नाव, आहे, मी, नमस्कार). Take the first one or two remaining words. Empty → miss.

**Class.** Accept digits 6–10 (also "10th", "10वीं", "10వ" → strip trailing letters after the digits) and these words:

| Class | en | hi | mr | te |
|---|---|---|---|---|
| 6 | six, sixth | छठी, छठवीं, छह | सहावी, सहा | ఆరవ, ఆరో, ఆరు |
| 7 | seven, seventh | सातवीं, सात | सातवी, सात | ఏడవ, ఏడో, ఏడు |
| 8 | eight, eighth | आठवीं, आठ | आठवी, आठ | ఎనిమిదవ, ఎనిమిదో, ఎనిమిది |
| 9 | nine, ninth | नौवीं, नवीं, नौ | नववी, नऊ | తొమ్మిదవ, తొమ్మిదో, తొమ్మిది |
| 10 | ten, tenth | दसवीं, दस | दहावी, दहा | పదవ, పదో, పది |

**Yes / No.** Yes: yes, yeah, yep, ok, okay, correct, right, haan, han, हाँ, हां, सही, ठीक, ओके, हो (Marathi), బరాబర్, అవును, సరే, ఓకే. No: no, nope, wrong, nahi, nahin, नहीं, नही, गलत, नाही (Marathi), కాదు, లేదు, తప్పు. Check No before Yes ("नहीं, सही नहीं" is a no).

Test cases for all three are in `tests/transcripts.json` (`parse` section).

## Errors that apply on every voice screen

See SPEC-learn-practise §7 (noise, silence, mic blocked, unsupported browser, typing fallback).
