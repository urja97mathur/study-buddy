// One voice "step" on a screen: open mic → transcript → handler, with the shared
// error behaviour from SPEC-learn-practise §7 (silence, noise, misses, typing fallback).
import { useCallback, useRef, useState } from 'react';
import { SPEECH_CODE, t } from '../content';
import { useApp } from '../app/AppContext';
import type { MicState } from '../components/MicButton';
import { useSpeech, type ListenOutcome } from './useSpeech';

export const LOW_CONFIDENCE = 0.6;

export interface StepResult {
  /** false = nothing usable (counts as a miss; Buddy says `missLine`). */
  ok: boolean;
  /** Override the default "didn't get that" line for a miss; '' = say nothing. */
  missLine?: string;
}

interface Opts {
  /** Buddy says a line (sets bubble text + speaks). */
  say: (text: string) => Promise<unknown> | void;
  /** Handle a transcript (spoken or typed). */
  onText: (text: string, meta: { typed: boolean; confidence: number }) => StepResult | Promise<StepResult>;
  /** Recognition language code override (e.g. 'en-IN' for the exam answer). */
  speechLang?: string;
  /** Skip the low-confidence check (e.g. Learn screen shows noisy text anyway). */
  ignoreConfidence?: boolean;
  /** Mic not usable on this screen right now. */
  disabled?: boolean;
}

export function useVoiceStep({ say, onText, speechLang, ignoreConfidence, disabled }: Opts) {
  const app = useApp();
  const { lang } = app;
  const speech = useSpeech();
  const [processing, setProcessing] = useState(false);
  const [misses, setMisses] = useState(0);
  const [kbdOpen, setKbdOpen] = useState(false);
  const missesRef = useRef(0);
  const busy = useRef(false);
  // Always call the latest handlers, even from a recognition session started earlier.
  const onTextRef = useRef(onText);
  onTextRef.current = onText;
  const sayRef = useRef(say);
  sayRef.current = say;

  const miss = useCallback(
    (line: string) => {
      missesRef.current += 1;
      setMisses(missesRef.current);
      const parts = [line];
      if (missesRef.current >= 2 && !app.typing) parts.push(t('err.typeOffer', lang));
      const text = parts.filter(Boolean).join(' ');
      if (text) void sayRef.current(text);
    },
    [app.typing, lang],
  );

  const resetMisses = useCallback(() => {
    missesRef.current = 0;
    setMisses(0);
  }, []);

  const handle = useCallback(
    async (text: string, typed: boolean, confidence: number) => {
      if (busy.current) return;
      busy.current = true;
      setProcessing(true);
      try {
        const res = await onTextRef.current(text, { typed, confidence });
        if (res.ok) resetMisses();
        else miss(res.missLine ?? t('err.didntGet', lang));
      } finally {
        busy.current = false;
        setProcessing(false);
      }
    },
    [miss, resetMisses, lang],
  );

  const onOutcome = useCallback(
    (o: ListenOutcome) => {
      if (o.kind === 'nospeech') return miss(t('err.silence', lang));
      if (o.kind === 'error') {
        if (o.error === 'not-allowed' || o.error === 'unsupported') {
          app.enableTyping();
          void sayRef.current(t(o.error === 'unsupported' ? 'err.noVoice' : 'mic.blocked', lang));
          return;
        }
        return miss(t('err.didntGet', lang));
      }
      if (!ignoreConfidence && o.confidence > 0 && o.confidence < LOW_CONFIDENCE) return miss(t('err.noisy', lang));
      void handle(o.transcript, false, o.confidence);
    },
    [app, handle, ignoreConfidence, lang, miss],
  );

  const listen = useCallback(() => {
    if (disabled || busy.current || speech.isActive()) return;
    speech.start(speechLang || SPEECH_CODE[lang], onOutcome);
  }, [disabled, lang, onOutcome, speech, speechLang]);

  const onTap = useCallback(() => {
    if (speech.isActive()) speech.stop();
    else listen();
  }, [listen, speech]);

  const typing = app.typing || kbdOpen;
  const micState: MicState = disabled ? 'disabled' : processing ? 'processing' : speech.listening ? 'listening' : 'idle';

  return {
    listen,
    stop: speech.stop,
    abort: speech.abort,
    listening: speech.listening,
    processing,
    misses,
    resetMisses,
    /** Live words while listening. */
    live: [speech.finalText, speech.interimText].filter(Boolean).join(' '),
    finalText: speech.finalText,
    interimText: speech.interimText,
    /** Run the handler with text from anywhere (typed input, tests). */
    submit: (text: string) => handle(text, true, 1),
    micProps: {
      state: micState,
      onTap,
      showKeyboard: !app.typing && misses >= 2,
      typing,
      hideMic: app.typing,
      onOpenKeyboard: () => setKbdOpen(true),
      onSubmitText: (text: string) => void handle(text, true, 1),
      labels: {
        mic: t('a11y.mic', lang),
        micStop: t('a11y.micStop', lang),
        keyboard: t('a11y.keyboard', lang),
        placeholder: t('mic.typeHere', lang),
        send: t('mic.send', lang),
      },
    },
  };
}
