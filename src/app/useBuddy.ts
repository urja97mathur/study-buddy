// What Buddy is saying on a screen, and how Buddy looks while doing it.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Mood } from '../components/Buddy';
import type { Lang } from '../content';
import { speak, useSpeaking } from '../voice/speak';
import { useApp } from './AppContext';

export function useBuddy(initialLine = '') {
  const { lang } = useApp();
  const [line, setLine] = useState(initialLine);
  const say = useCallback(
    (text: string, speakLang: Lang = lang) => {
      setLine(text);
      return speak(text, speakLang);
    },
    [lang],
  );
  return { line, setLine, say };
}

/** Mood follows state: talk while speaking, listen while recording, think while checking. */
export function useMood(base: Mood, v: { listening?: boolean; processing?: boolean; thinking?: boolean }): Mood {
  const speaking = useSpeaking();
  if (v.listening) return 'listen';
  if (v.processing || v.thinking) return 'think';
  if (speaking) return 'talk';
  return base;
}

/** Run once per mount, even under StrictMode's double effect (no cleanup: use for speech, not timers). */
export function useOnce(fn: () => void) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    fn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Wait for a spoken line, but never longer than `cap` ms, and at least `min` ms. */
export async function settle(p: Promise<unknown>, cap = 4000, min = 150) {
  await Promise.all([Promise.race([p, wait(cap)]), wait(min)]);
}
