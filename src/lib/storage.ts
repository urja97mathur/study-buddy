// localStorage, always wrapped: private mode or blocked storage must never break the app.
import type { Lang, LevelId } from '../content/types';

export interface Profile {
  lang: Lang;
  name: string;
  cls: number;
}

export interface TopicProgress {
  completed: LevelId[];
  /** idea ids still shaky (shown next time) */
  shaky: string[];
}

export interface Note {
  topic: string;
  level: LevelId;
  question: string;
  answer: string;
  at: string;
}

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: carry on in memory */
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

const PROFILE = 'sb.profile';
const progressKey = (topic: string) => `sb.progress.${topic}`;
const NOTES = 'sb.notes';

export function loadProfile(): Profile | null {
  const p = readJSON<Partial<Profile> | null>(PROFILE, null);
  if (!p || !p.lang || !p.name || !p.cls) return null;
  return p as Profile;
}
export const saveProfile = (p: Profile) => writeJSON(PROFILE, p);
export const clearProfile = () => removeKey(PROFILE);

export function loadProgress(topic: string): TopicProgress {
  const p = readJSON<Partial<TopicProgress>>(progressKey(topic), {});
  return { completed: Array.isArray(p.completed) ? p.completed : [], shaky: Array.isArray(p.shaky) ? p.shaky : [] };
}
export const saveProgress = (topic: string, p: TopicProgress) => writeJSON(progressKey(topic), p);

export function addNote(n: Note): void {
  const notes = readJSON<Note[]>(NOTES, []);
  writeJSON(NOTES, [...(Array.isArray(notes) ? notes : []), n]);
}
