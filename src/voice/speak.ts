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

/** Best voice for a language, or null when the device has none (then we stay silent). */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
  const code = norm(SPEECH_CODE[lang]);
  const exact = voices.filter((v) => norm(v.lang) === code);
  if (exact.length) return exact.find((v) => /google/i.test(v.name)) || exact[0];
  const prefix = voices.filter((v) => norm(v.lang).startsWith(lang + '-') || norm(v.lang) === lang);
  if (!prefix.length) return null;
  if (lang === 'en') {
    for (const c of ['en-in', 'en-gb', 'en-us']) {
      const v = prefix.find((x) => norm(x.lang) === c);
      if (v) return v;
    }
  }
  return prefix[0];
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
      u.rate = lang === 'en' ? 0.95 : 0.92;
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

/** Queue a line. Resolves when it has been spoken (or skipped). */
export function speak(text: string, lang: Lang): Promise<boolean> {
  const gen = generation;
  const p = chain.then(() => speakOne(text, lang, gen));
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
