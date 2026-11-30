// Offline answer checker (SPEC-learn-practise §5). Pure functions, no I/O.
import lexiconJson from '../../content/lexicon.json';
import type { Idea } from '../content/types';
import { normalize, words } from './normalize';

export type Lexicon = Record<string, string[]>;

interface Keyword {
  text: string;
  whole: boolean;
  phrase: boolean;
}

/** Pre-normalise every keyword the same way transcripts are normalised. */
export function compileLexicon(raw: Record<string, unknown>): Record<string, Keyword[]> {
  const out: Record<string, Keyword[]> = {};
  for (const [group, list] of Object.entries(raw)) {
    if (group.startsWith('_') || !Array.isArray(list)) continue;
    out[group] = list
      .map((entry: string) => {
        const whole = entry.startsWith('=');
        const text = normalize(whole ? entry.slice(1) : entry);
        return { text, whole, phrase: text.includes(' ') };
      })
      .filter((k) => k.text);
  }
  return out;
}

const LEXICON = compileLexicon(lexiconJson as Record<string, unknown>);

/** A transcript prepared once for many keyword lookups. */
export interface Prepared {
  text: string;
  words: string[];
  wordSet: Set<string>;
}

export function prepare(transcript: string): Prepared {
  const text = normalize(transcript);
  const w = words(text);
  return { text, words: w, wordSet: new Set(w) };
}

export function keywordMatches(p: Prepared, k: Keyword): boolean {
  if (k.whole) return k.phrase ? ` ${p.text} `.includes(` ${k.text} `) : p.wordSet.has(k.text);
  // Phrases match anywhere a word starts; single words match as a word prefix.
  if (k.phrase) return ` ${p.text}`.includes(` ${k.text}`);
  return p.words.some((w) => w.startsWith(k.text));
}

export function groupMatches(p: Prepared, group: string, lexicon = LEXICON): boolean {
  const list = lexicon[group];
  if (!list) {
    throw new Error(`Unknown lexicon group: ${group}`);
  }
  return list.some((k) => keywordMatches(p, k));
}

export function ideaCovered(p: Prepared, idea: Pick<Idea, 'match'>, lexicon = LEXICON): boolean {
  return idea.match.some((alt) => alt.every((g) => groupMatches(p, g, lexicon)));
}

/** Ids of the ideas the transcript covers. */
export function checkIdeas(transcript: string, ideas: Pick<Idea, 'id' | 'match'>[], lexicon = LEXICON): string[] {
  const p = prepare(transcript);
  return ideas.filter((idea) => ideaCovered(p, idea, lexicon)).map((i) => i.id);
}

/** "I don't know" / "पता नहीं" / "తెలియదు"… anywhere in the transcript. */
export function isStuck(transcript: string, lexicon = LEXICON): boolean {
  return groupMatches(prepare(transcript), 'STUCK', lexicon);
}

/** Check No before Yes ("नहीं, सही नहीं" is a no). */
export function yesNoFromLexicon(transcript: string, lexicon = LEXICON): 'yes' | 'no' | null {
  const p = prepare(transcript);
  if (!p.text) return null;
  if (groupMatches(p, 'NO', lexicon)) return 'no';
  if (groupMatches(p, 'YES', lexicon)) return 'yes';
  return null;
}

/** Any keyword from a plain list (used by choice screens). Same matching rules. */
export function matchesAny(transcript: string | Prepared, keywords: string[]): boolean {
  const p = typeof transcript === 'string' ? prepare(transcript) : transcript;
  return compileLexicon({ k: keywords }).k.some((k) => keywordMatches(p, k));
}

export { LEXICON };
