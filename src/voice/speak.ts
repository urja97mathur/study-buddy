// Voice out: browser speechSynthesis with a promise queue.
// If the device has no voice for the language we skip silently (text is always on screen).
import { useSyncExternalStore } from 'react';
import { SPEECH_CODE, type Lang } from '../content';

const synth: SpeechSynthesis | undefined = typeof window !== 'undefined' ? window.speechSynthesis : undefined;

let speaking = false;
const listeners = new Set<() => void>();
function setSpeaking(v: boolean) {
  if (speaking === v) return;
  speaking = v;
  listeners.forEach((l) => l());
}

/** True while Buddy is speaking. Drives the `talk` mood. */
export function useSpeaking(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => speaking,
    () => false,
  );
}

let voicesPromise: Promise<SpeechSynthesisVoice[]> | null = null;
export function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (!synth) return Promise.resolve([]);
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  if (!voicesPromise) {
    voicesPromise = new Promise((resolve) => {
      const done = () => {
        synth.removeEventListener('voiceschanged', done);
        resolve(synth.getVoices());
      };
      synth.addEventListener('voiceschanged', done);
      setTimeout(done, 1500);
    });
  }
  return voicesPromise;
}

const norm = (s: string) => s.toLowerCase().replace('_', '-');

// Novelty/system voices that sound wrong for Buddy (macOS ships many of these).
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;

/** Higher is better: clearer, more natural voices first. Exported for tests. */
export function scoreVoice(v: Pick<SpeechSynthesisVoice, 'name' | 'lang' | 'localService'>, lang: Lang): number {
  const vl = norm(v.lang);
  const code = norm(SPEECH_CODE[lang]);
  if (vl !== code && !vl.startsWith(lang + '-') && vl !== lang) return -1; // wrong language
  let score = vl === code ? 100 : 50;
  if (lang === 'en') score += vl === 'en-in' ? 30 : vl === 'en-gb' ? 12 : vl === 'en-us' ? 8 : 0;
  // Chrome's Google voices sound far more natural than the old system voices (e.g. macOS
  // "Rishi"), so a Google voice in any accent beats a robotic one in the exact accent.
  if (/google/i.test(v.name)) score += 100;
  if (/natural|neural|enhanced|premium|online/i.test(v.name)) score += 20;
  if (NOVELTY.test(v.name)) score -= 80;
  return score;
}

/** Best voice for a language, or null when the device has none (then we stay silent). */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = 0;
  for (const v of voices) {
    const sc = scoreVoice(v, lang);
    if (sc > bestScore) {
      best = v;
      bestScore = sc;
    }
  }
  return best;
}

/**
 * Split a line into sentences. Desktop Chrome stops Google voices after ~15 s, and
 * shorter utterances also give natural pauses between sentences.
 */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?।]+[.!?।]+["'”’)]*|[^.!?।]+$/g) || [text];
  const out: string[] = [];
  for (const raw of parts) {
    const p = raw.trim();
    if (!p) continue;
    // Keep very short bits ("Wow,") with the previous sentence.
    if (out.length && p.length < 12) out[out.length - 1] += ' ' + p;
    else out.push(p);
  }
  return out.length ? out : [text];
}

let generation = 0;
let chain: Promise<unknown> = Promise.resolve();

function speakOne(text: string, lang: Lang, gen: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (!synth || gen !== generation || !text.trim()) return resolve(false);
    loadVoices().then((voices) => {
      if (gen !== generation) return resolve(false);
      const voice = pickVoice(voices, lang);
      if (!voice) return resolve(false);
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      // A touch slower and warmer: Buddy is an older-sibling friend, not an announcer.
      u.rate = lang === 'en' ? 0.95 : 0.9;
      u.pitch = 1.05;
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(safety);
        resolve(ok);
      };
      // Chrome sometimes never fires onend; don't let the flow hang on it.
      const safety = setTimeout(() => finish(true), 2500 + text.length * 110);
      u.onstart = () => setSpeaking(true);
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      synth.speak(u);
    });
  });
}

/** Queue a line (spoken sentence by sentence). Resolves when it has been spoken (or skipped). */
export function speak(text: string, lang: Lang): Promise<boolean> {
  const gen = generation;
  const p = chain.then(async () => {
    let any = false;
    for (const sentence of splitSentences(text)) {
      if (gen !== generation) return false;
      any = (await speakOne(sentence, lang, gen)) || any;
    }
    return any;
  });
  chain = p.then(
    () => {
      if (gen === generation) setSpeaking(false);
    },
    () => setSpeaking(false),
  );
  return p;
}

/** Stop talking now and drop anything queued (e.g. the student tapped the mic). */
export function cancelSpeech() {
  generation++;
  chain = Promise.resolve();
  try {
    synth?.cancel();
  } catch {
    /* ignore */
  }
  setSpeaking(false);
}

export const ttsSupported = Boolean(synth);
