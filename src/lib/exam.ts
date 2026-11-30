// "Say it like the exam": tidy the student's own English transcript (no AI, no new facts).

const FILLER_ANYWHERE = /\b(?:um+|uh+|umm+|hmm+|erm|er)\b[,.]?\s*/gi;
const FILLER_START = /^(?:(?:so\s+basically|basically|so|like|okay\s+so|ok\s+so|and\s+so|well)\b[,]?\s*)+/i;

/** Clean a spoken answer: drop fillers, capitalise sentences, end with a full stop. */
export function cleanExamAnswer(transcript: string): string {
  let text = transcript.replace(/\s+/g, ' ').replace(FILLER_ANYWHERE, '').trim();
  if (!text) return '';
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim().replace(FILLER_START, '').trim())
    .filter(Boolean)
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .map((s) => s.replace(/\bi\b/g, 'I'));
  text = sentences.join(' ').replace(/\s+([,.!?])/g, '$1');
  if (!/[.!?]$/.test(text)) text += '.';
  return text;
}

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export interface Segment {
  text: string;
  bold: boolean;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Split text into segments with exam terms bolded (longest term wins, whole words, any case). */
export function boldTerms(text: string, terms: string[]): Segment[] {
  const sorted = [...terms].sort((a, b) => b.length - a.length).map(escape);
  if (!sorted.length || !text) return text ? [{ text, bold: false }] : [];
  const re = new RegExp(`\\b(${sorted.join('|')})\\b`, 'gi');
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i), bold: false });
    out.push({ text: m[0], bold: true });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out;
}
