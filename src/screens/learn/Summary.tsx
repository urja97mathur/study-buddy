// Session summary (SPEC-learn-practise §2e, design/Summary.dc.html).
// The parent update is a playable PREVIEW: nothing is sent anywhere.
import { MicButton } from '../../components/MicButton';
import { Bubble, Screen } from '../../components/Shell';
import { PlayIcon, TickIcon, WaveformIcon } from '../../components/icons';
import { t } from '../../content';
import { useApp } from '../../app/AppContext';
import { useBuddy, useOnce } from '../../app/useBuddy';
import { parseCommand } from '../../lib/parse';
import { cancelSpeech, speak } from '../../voice/speak';
import { useVoiceStep } from '../../voice/useVoiceStep';
import { TopBar } from '../common';
import { BuddyRow, useLoopMood } from './parts';

interface Props {
  title: string;
  covered: string[];
  shaky: string[];
  /** Spoken parent update (filled in), or null in Practise mode. */
  parentVoice: string | null;
  hasNext: boolean;
  onNext: () => void;
  onDone: () => void;
}

export function Summary({ title, covered, shaky, parentVoice, hasNext, onNext, onDone }: Props) {
  const { lang } = useApp();
  const buddy = useBuddy(title);
  useOnce(() => void buddy.say(title));

  const play = () => {
    if (!parentVoice) return;
    cancelSpeech();
    void speak(parentVoice, lang);
  };

  const voice = useVoiceStep({
    say: buddy.say,
    onText: (text) => {
      const cmd = parseCommand(text, hasNext ? ['next', 'done', 'play'] : ['done', 'next', 'play']);
      if (cmd === 'play' && parentVoice) play();
      else if (cmd === 'next' && hasNext) onNext();
      else if (cmd === 'done' || cmd === 'next') onDone();
      else return { ok: false };
      return { ok: true };
    },
  });
  const mood = useLoopMood(voice, 'happy', 'happy');
  const visibleShaky = shaky.slice(0, 3);

  return (
    <Screen>
      <TopBar chip={t('summary.kicker', lang)} />
      <div className="scroll-center">
      <div className="inner" style={{ gap: 14 }}>
        <BuddyRow mood={mood} size={100}>
          <Bubble variant="side" text={buddy.line} onHear={() => buddy.say(buddy.line)} hearLabel={t('a11y.hear', lang)} textStyle={{ fontSize: 22 }} />
        </BuddyRow>

        {covered.length > 0 && (
          <section className="card" style={{ borderRadius: 24, padding: '14px 18px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: 18, lineHeight: 1.2, fontWeight: 700, color: 'var(--slate-600)' }}>{t('summary.covered', lang)}</h2>
            {covered.map((c) => (
              <div key={c} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ flex: 'none', width: 30, height: 30, borderRadius: 15, background: 'var(--blue-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TickIcon size={16} width={3.2} />
                </span>
                <p style={{ fontSize: 18, lineHeight: 1.3, fontWeight: 600 }}>{c}</p>
              </div>
            ))}
          </section>
        )}

        {visibleShaky.length > 0 && (
          <section style={{ margin: '0 20px', padding: '14px 18px 16px', borderRadius: 24, background: 'var(--sky-50)', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h2 style={{ fontSize: 18, lineHeight: 1.2, fontWeight: 700, color: 'var(--slate-600)' }}>{t('summary.shaky', lang)}</h2>
            {visibleShaky.map((s) => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span aria-hidden style={{ flex: 'none', width: 30, height: 30, borderRadius: 15, border: '3px dashed var(--sky-300)', background: 'var(--white)' }} />
                <p style={{ fontSize: 18, lineHeight: 1.3, fontWeight: 600 }}>{s}</p>
              </div>
            ))}
            <p style={{ margin: '0 0 0 42px', fontSize: 17, lineHeight: 1.3, fontWeight: 500, color: 'var(--slate-600)' }}>{t('summary.next', lang)}</p>
          </section>
        )}

        {parentVoice && (
          <section style={{ margin: '0 20px', padding: '14px 18px', borderRadius: 24, border: '2px solid var(--sky-100)', display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ flex: 'none', width: 52, height: 52, borderRadius: 26, background: 'var(--sky-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <WaveformIcon />
            </span>
            <p style={{ flex: 1, fontSize: 18, lineHeight: 1.3, fontWeight: 600 }}>{t('summary.parent', lang)}</p>
            <button
              type="button"
              aria-label={t('summary.playParent', lang)}
              onClick={play}
              style={{ flex: 'none', width: 52, height: 52, borderRadius: 26, border: 0, background: 'var(--blue-600)', boxShadow: '0 4px 0 var(--blue-750)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
            >
              <PlayIcon size={22} />
            </button>
          </section>
        )}

        <div className="btn-row" style={hasNext ? undefined : { gridTemplateColumns: '1fr' }}>
          {hasNext && (
            <button type="button" className="btn btn-primary" style={{ height: 64 }} onClick={onNext}>
              {t('summary.nextLevel', lang)}
            </button>
          )}
          <button type="button" className={`btn ${hasNext ? 'btn-secondary' : 'btn-primary'}`} style={{ height: 64 }} onClick={onDone}>
            {t('summary.done', lang)}
          </button>
        </div>
      </div>
      </div>
      <MicButton {...voice.micProps} compact caption={voice.listening ? t('mic.listening', lang) : t('mic.capSummary', lang)} />
    </Screen>
  );
}
