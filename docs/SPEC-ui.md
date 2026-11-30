# UI spec

The approved design lives in `design/` as Design Component files (`*.dc.html`), one per screen, 390×844. Live canvas: https://claude.ai/artifact/DJjLPNg9MsjVSewUQ8CMM7

**These files are a visual reference, not runnable code.** They rely on a design-tool runtime (`<x-dc>`, `{{holes}}`, `DCLogic`). Read them for exact layout, spacing, colours, sizes, copy and SVG artwork, then rebuild each screen as a React component. Copy SVG markup directly where you can (Buddy, icons, the sky visual).

## Screen → design file

| # | Screen | File |
|---|---|---|
| 1 | Welcome (Buddy waves) | `Main.dc.html` |
| 2 | Language | `Language.dc.html` |
| 3 | Mic permission | `MicAccess.dc.html` |
| 4 | Your name | `Name.dc.html` |
| 5 | Hi {name} | `Hello.dc.html` |
| 6 | Class | `Class.dc.html` |
| 7 | Subject | `Subject.dc.html` |
| 8 | Topic (chapter list) | `Topic.dc.html` |
| 9 | Mode (Learn / Practise) | `Mode.dc.html` |
| 10 | Level (Practise only) | `Level.dc.html` |
| 11 | Learn (core loop) | `Learn.dc.html` |
| 12a | Check question / practice question | `Check.dc.html` |
| 12b | Check result | `CheckResult.dc.html` |
| 13 | Exam answer | `ExamAnswer.dc.html` |
| 14 | Session summary | `Summary.dc.html` |
| — | Buddy character, 6 moods | `Buddy.dc.html`, `BuddyStates.dc.html` |
| — | Mic button | `MicButton.dc.html` |

## Tokens (taken from the design files; verify against them)

```css
--blue-600: #2F6FE4;   /* primary: buttons, Buddy's shirt, selected tiles */
--blue-700: #1F55B8;   /* primary pressed / headings accent */
--blue-750: #1F4FB0;   /* tick / success text */
--navy-900: #0F2A5C;   /* main text */
--slate-600: #4A5F85;  /* secondary text */
--sky-300: #8DB6F0;    /* decorative sparkles, sound waves */
--sky-200: #C7DDF7;    /* borders, tile outlines */
--sky-100: #E3F0FF;    /* tinted cards, Buddy's bubble */
--sky-50:  #F2F7FE;    /* page tint */
--white:   #FFFFFF;
/* recording state only */
--rec-600: #D9661F;  --rec-800: #A84A12;  --rec-100: #FFE6D5;  --rec-50: #FFF4EC;
```

- **Fonts:** `Baloo 2` (Latin + Devanagari) with `Baloo Tammudu 2` for Telugu, from Google Fonts, weights 400–800. Stack: `'Baloo 2', 'Baloo Tammudu 2', system-ui, sans-serif`. When the language is Telugu, put `Baloo Tammudu 2` first.
- **Radii:** tiles and cards 22–24px, small chips 15px.
- **Type sizes:** big numerals (class tiles) 46px; screen questions ~26–28px; body 17–19px. Nothing under 15px.
- **Light theme only.**

## Buddy

A kid-like character (see `Buddy.dc.html`): brown skin, dark hair, blue shirt. One SVG with parts shown or hidden per mood. Port it as `<Buddy mood size />`.

| Mood | When |
|---|---|
| `wave` | Welcome, Hi {name} |
| `talk` | While Buddy is speaking (TTS playing) |
| `listen` | While the mic is open |
| `think` | While processing an answer (brief, ~600ms minimum so it's visible) |
| `happy` | All key ideas covered, correct answer |
| `encourage` | Partly right, "almost", moving on after a miss |

Add light motion: a gentle wave loop for `wave`, a mouth toggle (~4×/sec) for `talk`. Respect `prefers-reduced-motion`.

## Mic button

From `MicButton.dc.html`: a large round button centred at the bottom with a caption under it ("Tap or say it" by default; screen-specific captions in strings).

- **Idle:** blue (`--blue-600`), white mic icon.
- **Listening:** orange (`--rec-600`) with pulsing rings, caption "Listening…". Buddy switches to `listen`.
- **Processing:** idle colours, disabled, Buddy `think`.
- **Disabled:** when the screen has no voice step.

A small keyboard icon next to the mic appears only after 2 failed voice attempts, or if speech recognition is unsupported. It opens a text input that feeds the same handler.

## Layout rules

- Mobile first: design at 390×844, fluid down to 360px wide. On desktop, centre a 430px column on a `--sky-50` page.
- One task per screen. A choice advances immediately (150ms highlight, then slide transition ~250ms).
- Buddy sits at the top of choice screens and in the visual area of the Learn screen.
- A small back arrow top-left on every screen after Language (not on Welcome, Hi {name}).
- Tap targets ≥ 48px.

## Learn screen visuals

The design shows the visual for "Why is the sky blue?" (`Learn.dc.html`). Build one simple SVG visual per subconcept, in the same style and palette:

| id | Shows | Animates when stuck |
|---|---|---|
| `prism` | A white beam entering a prism, fanning out into 7 colours | The fan spreads out |
| `dust-beam` | A window, a sunbeam, dust specks in the beam | Specks sparkle, little arrows bounce off |
| `sky-scatter` | As in the design: sunlight hitting air, blue arrows bouncing everywhere, red passing through | Blue arrows multiply across the sky |
| `sunset-path` | Earth, a short noon path vs a long sunset path through the atmosphere | Blue drops out along the long path, red arrives |
| `cloud-space` | Left: big droplet sending out white. Right: Earth's air vs black space above | The two halves light up in turn |

Visuals stay still until Buddy explains (stuck / hint), then animate for ~3 seconds.
