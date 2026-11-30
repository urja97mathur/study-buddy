# Kickoff prompt for Claude Code

Paste everything below the line into Claude Code, opened in this folder.

---

You're building **Study Buddy**, a voice-first study companion, as a hackathon prototype. The submission deadline is tonight, 30 Nov, 11:59 pm IST, so favour a working, polished core over extra features.

Start by reading, in this order: `CLAUDE.md`, `docs/SPEC-onboarding.md`, `docs/SPEC-learn-practise.md`, `docs/SPEC-ui.md`, then skim `content/` and `tests/transcripts.json`. Open a few files in `design/` (start with `Buddy.dc.html`, `Language.dc.html`, `Learn.dc.html`, `CheckResult.dc.html`) to see the approved look. They're design references in a design-tool format: rebuild them as React components, copying SVG and exact colours, spacing and copy.

Then:

1. Give me a short plan (phases from CLAUDE.md "Build order") and any questions that would change what you build. Don't ask about things the specs already decide.
2. Build phase by phase. After each phase, run what's needed to prove it works (`npm test`, `npm run build`, `docker compose up --build` and a request to `http://localhost:3000`), then commit with a clear message.
3. The keyword checker and parsers must pass every case in `tests/transcripts.json`. If a case looks wrong, tell me instead of silently changing it.
4. Hard requirements, check them before you call it done:
   - `docker compose up --build` serves the app on port 3000 with **no `.env` file and no keys**.
   - `.env.example` exists with placeholders.
   - The whole flow works without `ANTHROPIC_API_KEY` (offline checker); with a key, the AI check adds to it.
5. Write a README: what Study Buddy is, a screenshot or two, how to run it (Docker and local), how the voice and checker work, what the optional key adds, and the browser note (Chrome, mic permission, HTTPS or localhost).
6. When everything works, push to my public GitHub repo: `<PASTE YOUR REPO URL HERE>`.

Test the voice flow yourself in Chrome where you can; tell me what you couldn't test (for example speech recognition in a headless browser) so I can check it on my phone.
