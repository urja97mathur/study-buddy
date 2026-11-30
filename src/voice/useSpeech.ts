// Voice in: Web Speech API recognition with silence timers, confidence and error mapping.
import { useCallback, useEffect, useRef, useState } from 'react';
import { cancelSpeech } from './speak';

/* Minimal typings: the Web Speech API is not in lib.dom for every TS version. */
interface SRAlternative { transcript: string; confidence: number }
interface SRResult { isFinal: boolean; length: number; [i: number]: SRAlternative }
interface SREvent { resultIndex: number; results: { length: number; [i: number]: SRResult } }
interface SRErrorEvent { error: string }
interface SR {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: SRErrorEvent) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
}
type SRCtor = new () => SR;

function getCtor(): SRCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const recognitionSupported = Boolean(getCtor());

export const SILENCE_MS = 3000;
export const NO_SPEECH_MS = 8000;

export type ListenOutcome =
  | { kind: 'final'; transcript: string; confidence: number }
  | { kind: 'nospeech' }
  | { kind: 'error'; error: 'not-allowed' | 'network' | 'unsupported' | 'other'; detail?: string };

/**
 * Join final segments. Android Chrome in continuous mode often repeats the whole
 * utterance in each new final segment, so a segment that extends what we have replaces it.
 */
export function joinSegments(segments: string[]): string {
  let acc = '';
  for (const raw of segments) {
    const s = raw.trim();
    if (!s) continue;
    if (!acc) acc = s;
    else if (s.toLowerCase().startsWith(acc.toLowerCase())) acc = s;
    else if (acc.toLowerCase().endsWith(s.toLowerCase())) continue;
    else acc = `${acc} ${s}`;
  }
  return acc;
}

export function useSpeech() {
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState('');
  const [interimText, setInterimText] = useState('');
  const recRef = useRef<SR | null>(null);
  const doneRef = useRef<((o: ListenOutcome) => void) | null>(null);
  const timers = useRef<{ silence?: number; nospeech?: number }>({});
  const data = useRef({ finals: [] as string[], interim: '', conf: [] as number[], heard: false });

  const clearTimers = () => {
    clearTimeout(timers.current.silence);
    clearTimeout(timers.current.nospeech);
  };

  const finish = useCallback((o: ListenOutcome) => {
    clearTimers();
    const cb = doneRef.current;
    doneRef.current = null;
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      rec.onresult = rec.onerror = rec.onend = rec.onspeechstart = null;
      try {
        rec.abort();
      } catch {
        /* already stopped */
      }
    }
    setListening(false);
    cb?.(o);
  }, []);

  const outcomeFromData = useCallback((): ListenOutcome => {
    const d = data.current;
    const text = joinSegments([...d.finals, d.interim]);
    if (!text) return { kind: 'nospeech' };
    const confs = d.conf.filter((c) => c > 0);
    const confidence = confs.length ? confs.reduce((a, b) => a + b, 0) / confs.length : 0;
    return { kind: 'final', transcript: text, confidence };
  }, []);

  /** Open the mic. `onDone` fires exactly once with the outcome. */
  const start = useCallback(
    (lang: string, onDone: (o: ListenOutcome) => void) => {
      cancelSpeech(); // student wants to talk: Buddy stops
      if (recRef.current) finish({ kind: 'error', error: 'other', detail: 'restarted' });
      const Ctor = getCtor();
      if (!Ctor) {
        onDone({ kind: 'error', error: 'unsupported' });
        return;
      }
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      data.current = { finals: [], interim: '', conf: [], heard: false };
      setFinalText('');
      setInterimText('');
      doneRef.current = onDone;
      recRef.current = rec;

      const armSilence = () => {
        clearTimeout(timers.current.silence);
        timers.current.silence = window.setTimeout(() => finish(outcomeFromData()), SILENCE_MS);
      };

      rec.onresult = (e) => {
        const finals: string[] = [];
        const conf: number[] = [];
        let interim = '';
        for (let i = 0; i < e.results.length; i++) {
          const r = e.results[i];
          if (r.isFinal) {
            finals.push(r[0].transcript);
            conf.push(r[0].confidence);
          } else interim += r[0].transcript;
        }
        data.current.finals = finals;
        data.current.conf = conf;
        data.current.interim = interim;
        const f = joinSegments(finals);
        setFinalText(f);
        setInterimText(interim.trim());
        if ((f + interim).trim()) {
          data.current.heard = true;
          clearTimeout(timers.current.nospeech);
          armSilence();
        }
      };
      rec.onspeechstart = () => clearTimeout(timers.current.nospeech);
      rec.onerror = (e) => {
        if (e.error === 'aborted') return;
        if (e.error === 'no-speech') return finish(outcomeFromData());
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed')
          return finish({ kind: 'error', error: 'not-allowed' });
        if (e.error === 'network') return finish({ kind: 'error', error: 'network' });
        finish({ kind: 'error', error: 'other', detail: e.error });
      };
      // Chrome can end on its own (e.g. long pause); hand back whatever we have.
      rec.onend = () => finish(outcomeFromData());

      timers.current.nospeech = window.setTimeout(() => {
        if (!data.current.heard) finish({ kind: 'nospeech' });
      }, NO_SPEECH_MS);

      try {
        rec.start();
        setListening(true);
      } catch (err) {
        finish({ kind: 'error', error: 'other', detail: String(err) });
      }
    },
    [finish, outcomeFromData],
  );

  /** Second tap on the mic: stop and use what was heard so far. */
  const stop = useCallback(() => {
    if (recRef.current) finish(outcomeFromData());
  }, [finish, outcomeFromData]);

  /** Leave the screen: stop without calling back. */
  const abort = useCallback(() => {
    doneRef.current = null;
    if (recRef.current) finish({ kind: 'nospeech' });
  }, [finish]);

  useEffect(() => () => abort(), [abort]);

  const isActive = useCallback(() => recRef.current !== null, []);

  return {
    supported: recognitionSupported,
    listening,
    isActive,
    /** Live text: final words plus the in-progress interim words. */
    finalText,
    interimText,
    start,
    stop,
    abort,
  };
}
