// /#debug: raw speech-recognition output and voice list, for testing on a real phone.
import { useEffect, useState } from 'react';
import { LANGS, SPEECH_CODE, type Lang } from '../content';
import { normalize } from '../lib/normalize';
import { loadVoices, pickVoice, speak, ttsSupported } from '../voice/speak';
import { useSpeech, type ListenOutcome } from '../voice/useSpeech';

export function Debug() {
  const [lang, setLang] = useState<Lang>('hi');
  const [log, setLog] = useState<string[]>([]);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const speech = useSpeech();
  const add = (s: string) => setLog((l) => [`${new Date().toLocaleTimeString()} ${s}`, ...l].slice(0, 40));

  useEffect(() => {
    loadVoices().then(setVoices);
  }, []);

  const onDone = (o: ListenOutcome) => {
    if (o.kind === 'final') add(`FINAL (${o.confidence.toFixed(2)}): ${o.transcript}  →  norm: ${normalize(o.transcript)}`);
    else add(o.kind === 'error' ? `ERROR ${o.error} ${o.detail || ''}` : 'NO SPEECH');
  };

  const chosen = pickVoice(voices, lang);
  const box = { border: '2px solid var(--sky-200)', borderRadius: 16, padding: 12, margin: '10px 0' } as const;

  return (
    <div style={{ padding: 16, height: '100%', overflowY: 'auto', fontSize: 16 }}>
      <h1 style={{ fontSize: 26, fontWeight: 800 }}>Voice debug</h1>
      <p>
        Recognition: <b>{speech.supported ? 'supported' : 'NOT supported'}</b> · TTS: <b>{ttsSupported ? 'yes' : 'no'}</b> ·
        Secure: <b>{String(window.isSecureContext)}</b>
      </p>
      <div style={{ display: 'flex', gap: 8, margin: '10px 0', flexWrap: 'wrap' }}>
        {LANGS.map((l) => (
          <button key={l} className={`tile${l === lang ? ' selected' : ''}`} style={{ padding: '8px 14px', fontWeight: 700 }} onClick={() => setLang(l)}>
            {SPEECH_CODE[l]}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button
          className="btn btn-primary"
          style={{ flex: 1, height: 56, background: speech.listening ? 'var(--rec-600)' : undefined }}
          onClick={() => (speech.listening ? speech.stop() : (add(`start ${SPEECH_CODE[lang]}`), speech.start(SPEECH_CODE[lang], onDone)))}
        >
          {speech.listening ? 'Stop' : 'Listen'}
        </button>
        <button className="btn btn-secondary" style={{ flex: 1, height: 56 }} onClick={() => speak({ hi: 'नमस्ते, मैं Buddy हूँ।', en: 'Hello, I am Buddy.', te: 'నమస్కారం, నేను Buddy.', mr: 'नमस्कार, मी Buddy आहे.' }[lang], lang)}>
          Speak test
        </button>
      </div>
      <div style={box}>
        <b>Live:</b> {speech.finalText} <i style={{ color: 'var(--slate-500)' }}>{speech.interimText}</i>
      </div>
      <p>
        Voice for {lang}: <b>{chosen ? `${chosen.name} (${chosen.lang})` : 'none (text only)'}</b>
      </p>
      <div style={box}>
        {log.map((l, i) => (
          <div key={i} style={{ borderBottom: '1px solid var(--sky-100)', padding: '4px 0', overflowWrap: 'anywhere' }}>
            {l}
          </div>
        ))}
        {!log.length && <i>No events yet.</i>}
      </div>
      <details>
        <summary>All voices ({voices.length})</summary>
        {voices.map((v) => (
          <div key={v.voiceURI}>
            {v.lang} · {v.name}
          </div>
        ))}
      </details>
    </div>
  );
}
