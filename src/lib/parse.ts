// Parsers for the onboarding and choice screens (SPEC-onboarding "Parsing").
import type { Lang, LevelId, SubjectId } from '../content/types';
import { matchesAny, prepare, yesNoFromLexicon } from './checker';
import { normalize } from './normalize';

/* ---------------- Name ---------------- */

const NAME_FILLERS = new Set(
  [
    'my', 'name', "name's", 'names', 'is', 'i', 'am', "i'm", 'im', 'this', "it's", 'its', 'hello', 'hi', 'hey', 'namaste', 'called',
    'मेरा', 'नाम', 'है', 'मैं', 'हूँ', 'हूं', 'नमस्ते',
    'mera', 'naam', 'hai', 'main', 'mai',
    'నా', 'పేరు', 'నేను', 'నమస్తే', 'హలో',
    'माझं', 'माझे', 'माझ', 'नाव', 'आहे', 'मी', 'नमस्कार',
  ].map(normalize),
);
// A second word is only kept if it looks like part of the name.
const NAME_STOP = new Set(
  ['and', 'aur', 'from', 'in', 'class', 'se', 'mein', 'और', 'से', 'में', 'आणि', 'मध्ये', 'మరియు', 'క్లాస్'].map(normalize),
);

function capitaliseLatin(word: string): string {
  return /^[a-z]/i.test(word) ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

/** "my name is Ravi" → "Ravi"; "मेरा नाम उर्जा है" → "उर्जा"; "hello" → "" (a miss). */
export function parseName(transcript: string): string {
  const tokens = transcript
    .normalize('NFC')
    .replace(/[‌‍]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[^\p{L}\p{M}\p{N}'\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const kept: string[] = [];
  for (const tok of tokens) {
    const n = normalize(tok);
    if (!n || NAME_FILLERS.has(n)) {
      if (kept.length) break; // a filler after the name ends it ("Ravi hai")
      continue;
    }
    if (kept.length === 1 && (NAME_STOP.has(n) || /\d/.test(n))) break;
    if (/^\d+$/.test(n)) continue;
    kept.push(capitaliseLatin(tok.replace(/^'+|'+$/g, '')));
    if (kept.length === 2) break;
  }
  return kept.join(' ');
}

/* ---------------- Class ---------------- */

const CLASS_WORDS: Record<number, string[]> = {
  6: ['six', 'sixth', 'छठी', 'छठवीं', 'छह', 'छठ', 'सहावी', 'सहा', 'ఆరవ', 'ఆరో', 'ఆరు'],
  7: ['seven', 'seventh', 'सातवीं', 'सात', 'सातवी', 'ఏడవ', 'ఏడో', 'ఏడు'],
  8: ['eight', 'eighth', 'आठवीं', 'आठ', 'आठवी', 'ఎనిమిదవ', 'ఎనిమిదో', 'ఎనిమిది'],
  9: ['nine', 'ninth', 'नौवीं', 'नवीं', 'नौ', 'नववी', 'नऊ', 'తొమ్మిదవ', 'తొమ్మిదో', 'తొమ్మిది'],
  10: ['ten', 'tenth', 'दसवीं', 'दस', 'दहावी', 'दहा', 'పదవ', 'పదో', 'పది'],
};
const OUT_OF_RANGE_WORDS = [
  'one', 'first', 'two', 'second', 'three', 'third', 'four', 'fourth', 'five', 'fifth', 'eleven', 'eleventh', 'twelve', 'twelfth',
  'पहली', 'दूसरी', 'तीसरी', 'चौथी', 'पांचवीं', 'पाँचवीं', 'ग्यारहवीं', 'बारहवीं', 'पाचवी', 'अकरावी', 'बारावी',
].map(normalize);
const CLASS_LOOKUP = new Map<string, number>();
for (const [cls, list] of Object.entries(CLASS_WORDS)) for (const w of list) CLASS_LOOKUP.set(normalize(w), Number(cls));

export interface ClassParse {
  cls: number | null;
  /** Heard a class, but outside 6–10 (→ class.range). */
  outOfRange: boolean;
}

export function parseClassDetail(transcript: string): ClassParse {
  const { words } = prepare(transcript);
  let outOfRange = false;
  for (const w of words) {
    const digits = /^(\d+)/.exec(w); // "10th", "10वीं", "10వ" → 10
    if (digits) {
      const n = Number(digits[1]);
      if (n >= 6 && n <= 10) return { cls: n, outOfRange: false };
      if (n >= 1 && n <= 12) outOfRange = true;
      continue;
    }
    const cls = CLASS_LOOKUP.get(w);
    if (cls) return { cls, outOfRange: false };
    if (OUT_OF_RANGE_WORDS.includes(w)) outOfRange = true;
  }
  return { cls: null, outOfRange };
}

/** Class 6–10, or null. */
export function parseClass(transcript: string): number | null {
  return parseClassDetail(transcript).cls;
}

/* ---------------- Yes / No ---------------- */

export function parseYesNo(transcript: string): 'yes' | 'no' | null {
  return yesNoFromLexicon(transcript);
}

/* ---------------- Choice screens ---------------- */

const LANG_WORDS: Record<Lang, string[]> = {
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'हिंदि', 'హిందీ'],
  en: ['english', 'इंग्लिश', 'अंग्रेजी', 'ఇంగ్లీష్', 'ఇంగ్లిష్', 'इंग्रजी'],
  te: ['telugu', 'తెలుగు', 'तेलुगु', 'तेलगू', 'तेलुगू'],
  mr: ['marathi', 'मराठी', 'మరాఠీ'],
};

export function parseLanguage(transcript: string): Lang | null {
  const p = prepare(transcript);
  for (const lang of ['hi', 'en', 'te', 'mr'] as Lang[]) if (matchesAny(p, LANG_WORDS[lang])) return lang;
  return null;
}

const SUBJECT_WORDS: [SubjectId, string[]][] = [
  // social first: "social science" also contains "science"
  ['sst', ['social', 'सामाजिक', 'सोशल', 'సాంఘిక', 'సోషల్', '=sst', 'samajik', 'history', 'geography', 'इतिहास', 'भूगोल']],
  ['maths', ['maths', 'math', 'गणित', 'గణిత', 'ganit', 'मैथ', 'मॅथ', 'మ్యాథ్స్', 'మాథ్స్']],
  ['science', ['science', 'विज्ञान', 'సైన్స్', 'విజ్ఞాన', 'vigyan', 'साइंस', 'सायन्स', 'सायंस']],
];

export function parseSubject(transcript: string): SubjectId | null {
  const p = prepare(transcript);
  for (const [id, list] of SUBJECT_WORDS) if (matchesAny(p, list)) return id;
  return null;
}

const MODE_WORDS: ['learn' | 'practise', string[]][] = [
  ['practise', ['practise', 'practice', 'प्रैक्टिस', 'प्रॅक्टिस', 'प्रेक्टिस', 'सराव', 'ప్రాక్టీస్', 'abhyas', 'अभ्यास']],
  ['learn', ['learn', 'सीख', 'నేర్చు', 'शिक', 'seekh', 'sikh', 'लर्न', 'లెర్న్']],
];

export function parseMode(transcript: string): 'learn' | 'practise' | null {
  const p = prepare(transcript);
  for (const [id, list] of MODE_WORDS) if (matchesAny(p, list)) return id;
  return null;
}

const LEVEL_WORDS: [LevelId, string[]][] = [
  ['intro', ['intro', 'basic', 'easy', 'beginner', 'शुरुआत', 'सुरुवात', 'మొదలు', 'बेसिक', 'బేసిక్', 'आसान', 'सोप', 'इंट्रो']],
  ['intermediate', ['intermediate', 'medium', 'middle', 'मीडियम', 'मध्यम', 'మధ్యస్థ', 'మీడియం', 'इंटरमीडिएट']],
  ['advanced', ['advanced', 'advance', 'hard', 'difficult', 'board', 'मुश्किल', 'कठीण', 'कठिन', 'కష్ట', 'एडवांस', 'ऍडव्हान्स', 'అడ్వాన్స్']],
];

export function parseLevel(transcript: string): LevelId | null {
  const p = prepare(transcript);
  for (const [id, list] of LEVEL_WORDS) if (matchesAny(p, list)) return id;
  return null;
}

/* Chapter: number, ordinal, or a title keyword. */
const NUMBER_WORDS: Record<string, number> = {
  one: 1, first: 1, two: 2, second: 2, three: 3, third: 3, four: 4, fourth: 4, five: 5, fifth: 5,
  six: 6, sixth: 6, seven: 7, seventh: 7, eight: 8, eighth: 8, nine: 9, ninth: 9, ten: 10, tenth: 10,
  eleven: 11, eleventh: 11, twelve: 12, twelfth: 12, thirteen: 13, thirteenth: 13, fourteen: 14, fourteenth: 14,
  दसवां: 10, दसवाँ: 10, दसवें: 10, दसवा: 10, दहावा: 10, दहावी: 10, పదవ: 10, పదో: 10,
};
const NUMBER_LOOKUP = new Map<string, number>(Object.entries(NUMBER_WORDS).map(([k, v]) => [normalize(k), v]));
for (const [k, v] of CLASS_LOOKUP) if (!NUMBER_LOOKUP.has(k)) NUMBER_LOOKUP.set(k, v);

/** Keywords that pick a chapter by its content (only the demo topic needs them). */
export const TOPIC_KEYWORDS: Record<string, string[]> = {
  'sky-blue': ['human eye', '=eye', 'sky', 'scatter', 'colourful', 'colorful', 'rainbow', 'आसमान', 'आकाश', 'ఆకాశ', 'ह्यूमन', 'आँख', 'आंख', 'नीला', 'బ్లూ', 'కన్ను'],
};

const TITLE_STOP = new Set(['light', 'their', 'with', 'some', 'related', 'introduction', 'world', 'human', 'effects', 'about']);

export function parseChapter(transcript: string, chapters: { num: number; title: string; topic?: string }[]): number | null {
  const p = prepare(transcript);
  for (const c of chapters) if (c.topic && TOPIC_KEYWORDS[c.topic] && matchesAny(p, TOPIC_KEYWORDS[c.topic])) return c.num;
  const nums = new Set(chapters.map((c) => c.num));
  for (const w of p.words) {
    const d = /^(\d+)/.exec(w);
    const n = d ? Number(d[1]) : NUMBER_LOOKUP.get(w);
    if (n && nums.has(n)) return n;
  }
  for (const c of chapters) {
    const keys = normalize(c.title)
      .split(' ')
      .filter((w) => w.length >= 5 && !TITLE_STOP.has(w));
    if (keys.some((k) => p.words.some((w) => w.startsWith(k.slice(0, Math.max(5, k.length - 2)))))) return c.num;
  }
  return null;
}

/* Spoken commands on result / exam / summary screens. */
export const COMMANDS = {
  next: ['next', 'aage', 'agla', 'आगे', 'अगला', 'पुढे', 'पुढच', 'తర్వాత', 'తరువాత', 'continue', 'ok next'],
  goOver: ['go over', 'again', 'explain', 'phir se', 'फिर से', 'समझाओ', 'पुन्हा', 'समजून', 'మళ్ళీ', 'వివరించు'],
  save: ['save', 'सेव', 'सेव्ह', 'సేవ్', 'notes', 'नोट्स'],
  sayAgain: ['say again', 'say it again', 'again', 'फिर से', 'दोबारा', 'पुन्हा', 'మళ్ళీ'],
  done: ['done', 'bye', 'finish', 'stop', 'हो गया', 'बस', 'बाय', 'झालं', 'झाले', 'संपल', 'అయిపోయింది', 'బై', 'చాలు'],
  hear: ['hear', 'read', 'repeat', 'सुनाओ', 'सुनो', 'ऐक', 'విను', 'చదువు'],
  play: ['play', 'चलाओ', 'सुनाओ', 'ऐकव', 'ప్లే'],
};

export function parseCommand<K extends keyof typeof COMMANDS>(transcript: string, allowed: K[]): K | null {
  const p = prepare(transcript);
  for (const k of allowed) if (matchesAny(p, COMMANDS[k])) return k;
  return null;
}
