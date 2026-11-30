// Optional AI check (SPEC-learn-practise §6). Only used when ANTHROPIC_API_KEY is set.
// The client always runs the offline keyword checker too and takes the union, so any
// failure here (timeout, bad JSON, refusal, network) just means "no extra ideas".

const API_URL = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com').replace(/\/+$/, '') + '/v1/messages';
const TIMEOUT_MS = 6000;
const LANG_NAMES = { en: 'English', hi: 'Hindi', te: 'Telugu', mr: 'Marathi' };

export function aiEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim());
}

const model = () => (process.env.ANTHROPIC_MODEL || '').trim() || 'claude-haiku-5-5';

const IDEAS_SYSTEM = `You check a school student's spoken explanation against a short list of key ideas.
The student is in Class 6-10 in India and may speak Hindi, English, Telugu, Marathi or a mix (including romanised Hindi, and English science words written in Devanagari or Telugu script by speech recognition).
Rules:
- Judge meaning only. Ignore grammar, accent, spelling, word order and recognition errors.
- An idea counts only if the student actually expressed it. Do not give credit for ideas that are merely implied by the question, or for a different idea.
- Be fair but not generous: a vague answer like "because of scattering" does not cover a specific idea such as "blue light is scattered more than red".
- Return only ids from the list.`;

const EXAM_SYSTEM = `You tidy a school student's spoken answer into a neat written exam answer in English.
Rules:
- Keep the student's meaning and wording as far as possible. Fix grammar, remove fillers and repetition, and split it into clear sentences.
- Never add facts, examples or terms the student did not say. If something is wrong or missing, leave it as the student said it.
- Keep it about the same length as what they said. Plain text, no headings, no bullet points.`;

const IDEAS_SCHEMA = {
  type: 'object',
  properties: { covered: { type: 'array', items: { type: 'string' } } },
  required: ['covered'],
  additionalProperties: false,
};
const EXAM_SCHEMA = {
  type: 'object',
  properties: { answer: { type: 'string' } },
  required: ['answer'],
  additionalProperties: false,
};

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');

/** One Messages API call returning the parsed JSON object, or null on any problem. */
async function callClaude(system, user, schema) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      signal: ctrl.signal,
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY.trim(),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: model(),
        max_tokens: 1024,
        system,
        messages: [{ role: 'user', content: user }],
        // Low effort keeps this fast enough for a 6s budget; the schema guarantees parseable JSON.
        output_config: { effort: 'low', format: { type: 'json_schema', schema } },
      }),
    });
    if (!res.ok) {
      console.warn(`[ai] HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
      return null;
    }
    const data = await res.json();
    if (data.stop_reason === 'refusal' || data.stop_reason === 'max_tokens') {
      console.warn(`[ai] stop_reason ${data.stop_reason}`);
      return null;
    }
    const text = (data.content || []).find((b) => b && b.type === 'text');
    return text ? JSON.parse(text.text) : null;
  } catch (err) {
    console.warn(`[ai] ${err && err.name === 'AbortError' ? 'timeout' : err && err.message}`);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Handle POST /api/evaluate. Always resolves; never throws. */
export async function evaluate(body) {
  const mode = body && body.mode;
  const transcript = str(body && body.transcript, 2000).trim();
  const question = str(body && body.question, 400);

  if (mode === 'exam') {
    if (!transcript) return { status: 200, body: { answer: '' } };
    const out = await callClaude(EXAM_SYSTEM, `Question: ${question}\n\nStudent's spoken answer:\n${transcript}`, EXAM_SCHEMA);
    const answer = out && typeof out.answer === 'string' ? out.answer.trim().slice(0, 2000) : '';
    return { status: 200, body: { answer } };
  }

  if (mode === 'ideas') {
    const ideas = Array.isArray(body.ideas)
      ? body.ideas
          .slice(0, 12)
          .map((i) => ({ id: str(i && i.id, 40), text: str(i && i.text, 300) }))
          .filter((i) => i.id && i.text)
      : [];
    if (!transcript || !ideas.length) return { status: 200, body: { covered: [] } };
    const lang = LANG_NAMES[body.lang] || 'any language';
    const list = ideas.map((i) => `- ${i.id}: ${i.text}`).join('\n');
    const user = `Question: ${question}\nStudent's language: ${lang}\n\nKey ideas:\n${list}\n\nStudent's explanation (speech-recognition transcript):\n${transcript}\n\nWhich key ideas did the student express?`;
    const out = await callClaude(IDEAS_SYSTEM, user, IDEAS_SCHEMA);
    const valid = new Set(ideas.map((i) => i.id));
    const covered = out && Array.isArray(out.covered) ? [...new Set(out.covered.filter((id) => valid.has(id)))] : [];
    return { status: 200, body: { covered } };
  }

  return { status: 400, body: { error: 'mode must be "ideas" or "exam"' } };
}
