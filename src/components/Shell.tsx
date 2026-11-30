// Screen shell pieces shared by every screen: header with back arrow, speech bubble.
import type { ReactNode } from 'react';
import { BackIcon, SpeakerIcon } from './icons';

export function Screen({ children, back }: { children: ReactNode; back?: boolean }) {
  return <section className={`screen${back ? ' back' : ''}`}>{children}</section>;
}

interface HeaderProps {
  onBack?: () => void;
  backLabel: string;
  chip?: ReactNode;
  right?: ReactNode;
  /** Bold title style (Learn screen) instead of the grey chip. */
  title?: boolean;
}

export function Header({ onBack, backLabel, chip, right, title }: HeaderProps) {
  return (
    <div className="header" style={onBack ? undefined : { paddingLeft: 20 }}>
      {onBack && (
        <button type="button" className="back-btn" aria-label={backLabel} onClick={onBack}>
          <BackIcon />
        </button>
      )}
      {chip != null && (
        <p
          className={title ? undefined : 'chip-text'}
          style={title ? { flex: 1, fontSize: 19, lineHeight: 1.2, fontWeight: 700 } : { flex: 1, minWidth: 0 }}
        >
          {chip}
        </p>
      )}
      {right}
    </div>
  );
}

interface BubbleProps {
  variant: 'top' | 'side';
  text: ReactNode;
  sub?: ReactNode;
  onHear?: () => void;
  hearLabel: string;
  textStyle?: React.CSSProperties;
  lang?: string;
}

export function Bubble({ variant, text, sub, onHear, hearLabel, textStyle, lang }: BubbleProps) {
  return (
    <div className={`bubble bubble-${variant}`}>
      <p className="bubble-text" style={textStyle} lang={lang} aria-live="polite">
        {text}
        {sub && <span className="bubble-sub">{sub}</span>}
      </p>
      {onHear && (
        <button type="button" className="speak-btn" aria-label={hearLabel} onClick={onHear}>
          <SpeakerIcon />
        </button>
      )}
    </div>
  );
}
