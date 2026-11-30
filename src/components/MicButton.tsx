// Mic button from design/MicButton.dc.html, plus the keyboard fallback from SPEC-ui.
import { useEffect, useRef, useState } from 'react';
import { KeyboardIcon, MicIcon } from './icons';

export type MicState = 'idle' | 'listening' | 'processing' | 'disabled';

interface Props {
  state: MicState;
  caption?: string;
  onTap?: () => void;
  /** Keyboard icon next to the mic (after 2 misses, or no speech support). */
  showKeyboard?: boolean;
  /** Typing input open (keyboard tapped, or typing-only mode). */
  typing?: boolean;
  /** Hide the mic entirely (typing-only mode: browser has no speech recognition). */
  hideMic?: boolean;
  onOpenKeyboard?: () => void;
  onSubmitText?: (text: string) => void;
  /** Shorter bar for screens that also have their own buttons. */
  compact?: boolean;
  labels: { mic: string; micStop: string; keyboard: string; placeholder: string; send: string };
}

export function MicButton({
  state,
  caption = '',
  onTap,
  showKeyboard,
  typing,
  hideMic,
  onOpenKeyboard,
  onSubmitText,
  compact,
  labels,
}: Props) {
  const listening = state === 'listening';
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typing) inputRef.current?.focus({ preventScroll: true });
  }, [typing]);

  const submit = () => {
    const v = text.trim();
    if (!v || !onSubmitText) return;
    setText('');
    onSubmitText(v);
  };

  return (
    <div className={`mic-wrap${compact ? ' compact' : ''}`} style={typing ? { height: 'auto', padding: '14px 0 22px', gap: 14 } : undefined}>
      {typing && (
        <form
          className="type-row"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <input
            ref={inputRef}
            className="type-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={labels.placeholder}
            aria-label={labels.placeholder}
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" className="btn btn-primary type-send" disabled={!text.trim() || state === 'processing'}>
            {labels.send}
          </button>
        </form>
      )}
      {!hideMic && (
        <div className="mic-row" style={typing ? { height: 92 } : undefined}>
          {listening && (
            <div className="mic-bars left" aria-hidden>
              <span style={{ height: 10, background: 'var(--rec-400)' }} />
              <span style={{ height: 22, background: 'var(--rec-600)' }} />
              <span style={{ height: 32, background: 'var(--rec-600)' }} />
              <span style={{ height: 16, background: 'var(--rec-400)' }} />
            </div>
          )}
          <button
            type="button"
            className={`mic-btn ${state}`}
            aria-label={listening ? labels.micStop : labels.mic}
            aria-pressed={listening}
            disabled={state === 'processing' || state === 'disabled'}
            onClick={onTap}
          >
            <MicIcon />
          </button>
          {listening && (
            <div className="mic-bars" aria-hidden>
              <span style={{ height: 16, background: 'var(--rec-400)' }} />
              <span style={{ height: 30, background: 'var(--rec-600)' }} />
              <span style={{ height: 20, background: 'var(--rec-600)' }} />
              <span style={{ height: 10, background: 'var(--rec-400)' }} />
            </div>
          )}
          {showKeyboard && !typing && !listening && (
            <button type="button" className="kbd-btn" aria-label={labels.keyboard} onClick={onOpenKeyboard}>
              <KeyboardIcon />
            </button>
          )}
        </div>
      )}
      {caption && !typing && (
        <p className={`mic-caption${listening ? ' listening' : ''}`} aria-live="polite">
          {caption}
        </p>
      )}
    </div>
  );
}
