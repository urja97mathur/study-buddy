// Small building blocks shared by the screens.
import type { ReactNode } from 'react';
import { Buddy, type Mood } from '../components/Buddy';
import { Bubble, Header } from '../components/Shell';
import { t } from '../content';
import type { FlowAction, FlowState, ScreenId } from '../flow/app';
import { useApp } from '../app/AppContext';

export interface ScreenProps {
  flow: FlowState;
  dispatch: (a: FlowAction) => void;
  go: (screen: ScreenId, patch?: Partial<FlowState>, replace?: boolean) => void;
  back: () => void;
}

/** Bubble on top, Buddy under it (choice screens). */
export function AskTop({ line, mood, size = 150, onHear }: { line: string; mood: Mood; size?: number; onHear: () => void }) {
  const { lang } = useApp();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '0 24px' }}>
      <Bubble variant="top" text={line} onHear={onHear} hearLabel={t('a11y.hear', lang)} />
      <Buddy mood={mood} size={size} />
    </div>
  );
}

/** Buddy on the left, bubble on the right (Topic, Learn, result screens). */
export function AskSide({
  line,
  sub,
  mood,
  size = 100,
  onHear,
  textStyle,
  padding = '0 20px',
}: {
  line: ReactNode;
  sub?: ReactNode;
  mood: Mood;
  size?: number;
  onHear?: () => void;
  textStyle?: React.CSSProperties;
  padding?: string;
}) {
  const { lang } = useApp();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding }}>
      <div style={{ flex: 'none' }}>
        <Buddy mood={mood} size={size} />
      </div>
      <Bubble variant="side" text={line} sub={sub} onHear={onHear} hearLabel={t('a11y.hear', lang)} textStyle={textStyle} />
    </div>
  );
}

export function TopBar({ onBack, chip, title, right }: { onBack?: () => void; chip?: ReactNode; title?: boolean; right?: ReactNode }) {
  const { lang } = useApp();
  return <Header onBack={onBack} backLabel={t('a11y.back', lang)} chip={chip} title={title} right={right} />;
}

/** Shown once on screen 4 when the browser has no speech recognition. */
export function NoVoiceNote() {
  const { lang } = useApp();
  return <p className="err-note">{t('err.noVoice', lang)}</p>;
}
