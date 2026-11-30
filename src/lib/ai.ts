// Client side of the optional AI check. Every failure falls back to "no extra ideas".
import type { Idea, Lang } from '../content/types';

const TIMEOUT_MS = 7000; // server gives Anthropic 6s

async function post<T>(body: unknown): Promise<T | null> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('/api/evaluate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(id);
  }
}

/** Idea ids the AI judged as covered. Only ids we sent are accepted. */
export async function aiCovered(enabled: boolean, lang: Lang, question: string, transcript: string, ideas: Idea[]): Promise<string[]> {
  if (!enabled || !transcript.trim()) return [];
  const r = await post<{ covered?: unknown }>({
    mode: 'ideas',
    lang,
    question,
    transcript,
    ideas: ideas.map((i) => ({ id: i.id, text: i.label.en })),
  });
  const ids = new Set(ideas.map((i) => i.id));
  return Array.isArray(r?.covered) ? r!.covered.filter((x): x is string => typeof x === 'string' && ids.has(x)) : [];
}

/** Tidied exam answer from the AI, or null (then the offline cleaner is used). */
export async function aiExam(enabled: boolean, question: string, transcript: string): Promise<string | null> {
  if (!enabled || !transcript.trim()) return null;
  const r = await post<{ answer?: unknown }>({ mode: 'exam', lang: 'en', question, transcript });
  return typeof r?.answer === 'string' && r.answer.trim() ? r.answer.trim() : null;
}
