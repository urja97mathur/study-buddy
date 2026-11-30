// Typed access to everything in content/. All user-facing text comes through here.
import stringsJson from '../../content/strings.json';
import curriculumJson from '../../content/curriculum.json';
import skyBlue from '../../content/topics/sky-blue.json';
import type { Curriculum, Lang, Localized, Topic } from './types';

export * from './types';

type StringTable = Record<string, Record<Lang, string | string[]>>;
const strings = stringsJson as unknown as StringTable;

export const LANGS: Lang[] = ['hi', 'en', 'te', 'mr'];
export const SPEECH_CODE: Record<Lang, string> = { hi: 'hi-IN', en: 'en-IN', te: 'te-IN', mr: 'mr-IN' };

export type Vars = Record<string, string | number>;

export function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Look up a UI string. Arrays (e.g. buddy.praise) pick `variant` modulo length. */
export function t(key: string, lang: Lang, vars?: Vars, variant = 0): string {
  const entry = strings[key];
  if (!entry) {
    if (import.meta.env?.DEV) console.warn(`[strings] missing key ${key}`);
    return key;
  }
  const raw = entry[lang] ?? entry.en;
  const text = Array.isArray(raw) ? raw[((variant % raw.length) + raw.length) % raw.length] : raw;
  return fill(text, vars);
}

export function variants(key: string, lang: Lang): number {
  const raw = strings[key]?.[lang];
  return Array.isArray(raw) ? raw.length : 1;
}

/** Pick a field from topic JSON in the student's language (falls back to English). */
export function loc(field: Localized | undefined, lang: Lang): string {
  if (!field) return '';
  return field[lang] || field.en;
}

export const curriculum = curriculumJson as unknown as Curriculum;

const TOPICS: Record<string, Topic> = { 'sky-blue': skyBlue as unknown as Topic };

export function getTopic(id: string): Topic | undefined {
  return TOPICS[id];
}
