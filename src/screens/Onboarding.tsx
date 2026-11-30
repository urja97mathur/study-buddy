// Screens 1–5: Welcome, Language, Mic permission, Name, Hi {name}.
import { useEffect, useState } from 'react';
import { Buddy } from '../components/Buddy';
import { Bubble } from '../components/Shell';
import { MicButton } from '../components/MicButton';
import { LockIcon, MicIcon, RetryIcon, TickIcon } from '../components/icons';
import { Screen } from '../components/Shell';
import { t, type Lang } from '../content';
import { useApp } from '../app/AppContext';
import { settle, useBuddy, useMood, useOnce, wait } from '../app/useBuddy';
import { afterHello, afterWelcome } from '../flow/app';
import { clearProfile } from '../lib/storage';
import { parseLanguage, parseName, parseYesNo } from '../lib/parse';
import { cancelSpeech, speak } from '../voice/speak';
import { recognitionSupported } from '../voice/useSpeech';
import { useVoiceStep } from '../voice/useVoiceStep';
import { AskTop, NoVoiceNote, TopBar, type ScreenProps } from './common';

/* ---------- 1 · Welcome ---------- */
export function Welcome({ flow, go }: ScreenProps) {
  const next = () => go(afterWelcome(flow), undefined, true);
  useEffect(() => {
    const id = setTimeout(next, 2000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Screen>
      <button
        type="button"
        onClick={next}
        aria-label="Study Buddy"
        style={{ flex: 1, border: 0, background: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}
      >
        <div aria-hidden style={{ position: 'absolute', width: 330, height: 330, borderRadius: 165, background: 'var(--sky-100)' }} />
        <div aria-hidden style={{ position: 'absolute', top: 150, left: 34, width: 26, height: 26, borderRadius: 13, background: 'var(--sky-100)' }} />
        <div aria-hidden style={{ position: 'absolute', top: 112, right: 74, width: 16, height: 16, borderRadius: 8, background: 'var(--sky-200)' }} />
        <div aria-hidden style={{ position: 'absolute', bottom: 86, right: 52, width: 22, height: 22, borderRadius: 11, background: 'var(--sky-100)' }} />
        <div style={{ position: 'relative' }}>
          <Buddy mood="wave" size={270} pop />
        </div>
      </button>
      <div className="mic-wrap" aria-hidden>
        <div className="mic-btn" style={{ cursor: 'default' }}>
          <MicIcon />
        </div>
      </div>
    </Screen>
  );
}

/** Decide whether the mic permission screen is needed. */
async function micStep(): Promise<'unsupported' | 'granted' | 'ask'> {
  if (!recognitionSupported) return 'unsupported';
  try {
    const status = await navigator.permissions?.query({ name: 'microphone' as PermissionName });
    if (status?.state === 'granted') return 'granted';
  } catch {
    /* Permissions API not available for microphone: ask */
  }
  return 'ask';
}

/* ---------- 2 · Language ---------- */
const LANG_TILES: { lang: Lang; size: number }[] = [
  { lang: 'hi', size: 36 },
  { lang: 'en', size: 32 },
  { lang: 'te', size: 34 },
  { lang: 'mr', size: 36 },
];
const GREETING: [Lang, string][] = [
  ['hi', 'नमस्ते!'],
  ['en', 'Hello!'],
  ['te', 'నమస్కారం!'],
];

export function Language({ go, dispatch }: ScreenProps) {
  const app = useApp();
  const [picked, setPicked] = useState<Lang | null>(null);
  const buddy = useBuddy('');

  const pick = async (l: Lang) => {
    if (picked) return;
    setPicked(l);
    cancelSpeech();
    dispatch({ type: 'patch', patch: { lang: l } });
    // First user gesture: audio is allowed from here on.
    void speak(t('language.name', l), l);
    buddy.setLine(t('language.confirm', l));
    const step = micStep();
    await settle(speak(t('language.confirm', l), l), 4500, 500);
    const s = await step;
    if (s === 'unsupported') app.enableTyping();
    go(s === 'ask' ? 'mic' : 'name', { lang: l });
  };

  const voice = useVoiceStep({
    say: (text) => buddy.say(text, 'en'),
    speechLang: 'en-IN',
    onText: (text) => {
      const l = parseLanguage(text);
      if (!l) return { ok: false, missLine: t('err.pickLang', 'en') };
      void pick(l);
      return { ok: true };
    },
  });
  const mood = useMood('talk', voice);

  const greet = () => GREETING.forEach(([l, g]) => void speak(g, l));

  return (
    <Screen>
      <div className="header" />
      <div className="body-center" style={{ gap: 26 }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '0 24px' }}>
          <Bubble
            variant="top"
            hearLabel="Hear it again"
            onHear={greet}
            textStyle={{ fontSize: 22, lineHeight: 1.35 }}
            text={
              buddy.line || (
                <>
                  <span lang="hi">नमस्ते!</span> Hello! <span lang="te">నమస్కారం!</span>
                </>
              )
            }
          />
          <Buddy mood={mood} size={150} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, padding: '0 20px' }}>
          {LANG_TILES.map(({ lang, size }) => (
            <button
              key={lang}
              type="button"
              lang={lang}
              className={`tile${picked === lang ? ' selected' : ''}`}
              style={{
                height: 120,
                fontSize: size,
                lineHeight: 1.4,
                fontWeight: 700,
                fontFamily: lang === 'te' ? "'Baloo Tammudu 2', 'Baloo 2', system-ui" : undefined,
              }}
              onClick={() => pick(lang)}
            >
              {t('language.name', lang)}
            </button>
          ))}
        </div>
      </div>
      <MicButton {...voice.micProps} caption={voice.listening ? t('mic.listening', 'en') : t('mic.capLang', 'en')} />
    </Screen>
  );
}

/* ---------- 3 · Mic permission ---------- */
export function MicAccess({ go, back }: ScreenProps) {
  const app = useApp();
  const { lang } = app;
  const buddy = useBuddy(t('mic.ask', lang));
  const [blocked, setBlocked] = useState(false);
  const [asking, setAsking] = useState(false);
  const mood = useMood(blocked ? 'encourage' : 'listen', {});

  useOnce(() => void buddy.say(t('mic.ask', lang)));

  const allow = async () => {
    if (asking) return;
    setAsking(true);
    cancelSpeech();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('no getUserMedia (insecure origin?)');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((tr) => tr.stop());
      go('name');
    } catch {
      setBlocked(true);
      void buddy.say(t('mic.blocked', lang));
    } finally {
      setAsking(false);
    }
  };

  const typeInstead = () => {
    app.enableTyping();
    go('name');
  };

  return (
    <Screen>
      <TopBar onBack={back} />
      <div className="body-center" style={{ alignItems: 'center', gap: 14, padding: '0 24px' }}>
        <Bubble variant="top" text={buddy.line} onHear={() => buddy.say(buddy.line)} hearLabel={t('a11y.hear', lang)} />
        {blocked ? (
          <>
            <BlockedHelp />
            <button type="button" className="btn btn-primary" style={{ width: '100%', maxWidth: 342 }} onClick={typeInstead}>
              {t('mic.typeInstead', lang)}
            </button>
          </>
        ) : (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 300, height: 300 }}>
            <div aria-hidden style={{ position: 'absolute', width: 290, height: 290, borderRadius: 145, background: 'var(--sky-50)' }} />
            <div style={{ position: 'relative' }}>
              <Buddy mood={mood} size={230} />
            </div>
          </div>
        )}
      </div>
      <MicButton
        state={asking ? 'processing' : 'idle'}
        onTap={allow}
        caption={t('mic.capAllow', lang)}
        labels={{ mic: t('mic.allow', lang), micStop: '', keyboard: '', placeholder: '', send: '' }}
      />
    </Screen>
  );
}

/** Small picture of the address bar: tap the lock / site settings, turn the mic on. */
function BlockedHelp() {
  return (
    <div aria-hidden style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '8px 0' }}>
      <Buddy mood="encourage" size={110} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 300, height: 52, borderRadius: 26, background: 'var(--sky-50)', border: '2px solid var(--sky-200)', padding: '0 14px' }}>
        <span style={{ width: 34, height: 34, borderRadius: 17, background: 'var(--white)', boxShadow: '0 0 0 3px var(--rec-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <LockIcon size={18} color="var(--navy-900)" />
        </span>
        <span style={{ flex: 1, height: 10, borderRadius: 5, background: 'var(--sky-200)' }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 40, height: 40, borderRadius: 20, background: 'var(--blue-600)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <MicIcon size={22} />
        </span>
        <span style={{ width: 52, height: 30, borderRadius: 15, background: 'var(--blue-600)', position: 'relative' }}>
          <span style={{ position: 'absolute', right: 4, top: 4, width: 22, height: 22, borderRadius: 11, background: 'var(--white)' }} />
        </span>
      </div>
    </div>
  );
}

/* ---------- 4 · Name ---------- */
export function Name({ flow, go, back }: ScreenProps) {
  const app = useApp();
  const { lang } = app;
  const buddy = useBuddy(t('name.ask', lang));
  const [heard, setHeard] = useState<string | null>(null);
  const [sayAgains, setSayAgains] = useState(0);
  const [showNoVoice] = useState(() => !recognitionSupported && !app.noVoiceShown);

  const confirm = (name: string) => {
    cancelSpeech();
    go('hello', { name, returning: false });
  };

  const voice = useVoiceStep({
    say: buddy.say,
    onText: (text, { typed }) => {
      if (heard && !typed) {
        const yn = parseYesNo(text);
        if (yn === 'yes') return confirm(heard), { ok: true };
        if (yn === 'no') return sayAgain(), { ok: true };
      }
      const n = parseName(text) || (typed ? text.trim().slice(0, 30) : '');
      if (!n) return { ok: false };
      if (typed) return confirm(n), { ok: true };
      setHeard(n);
      void speak(`${t('name.heard', lang)}: ${n}`, lang);
      return { ok: true };
    },
  });

  const sayAgain = () => {
    setHeard(null);
    setSayAgains((c) => c + 1);
    void buddy.say(t('name.ask', lang)).then(() => {
      if (!app.typing) voice.listen();
    });
  };

  useOnce(() => {
    if (showNoVoice) app.markNoVoiceShown();
    // The mic opens automatically once, after Buddy asks.
    void buddy.say(t('name.ask', lang)).then(() => {
      if (!app.typing && recognitionSupported) {
        void wait(200).then(voice.listen);
      }
    });
  });

  const typingField = app.typing || voice.misses >= 2 || sayAgains >= 2;
  const mood = useMood('listen', voice);

  return (
    <Screen back={flow.dir === 'back'}>
      <TopBar onBack={back} />
      <div className="body-center" style={{ gap: 22 }}>
        {showNoVoice && <NoVoiceNote />}
        <AskTop line={buddy.line} mood={mood} size={140} onHear={() => buddy.say(buddy.line)} />
        {heard && (
          <>
            <div className="card" style={{ padding: '18px 20px 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <p style={{ fontSize: 18, fontWeight: 600, color: 'var(--slate-600)' }}>{t('name.heard', lang)}</p>
              <p style={{ fontSize: heard.length > 10 ? 44 : 64, lineHeight: 1.1, fontWeight: 800, color: 'var(--blue-600)', textAlign: 'center', overflowWrap: 'anywhere' }}>{heard}</p>
            </div>
            <div className="btn-row">
              <button type="button" className="btn btn-primary" style={{ height: 76, fontSize: 22 }} onClick={() => confirm(heard)}>
                <TickIcon size={26} width={2.8} />
                {t('name.thatsMe', lang)}
              </button>
              <button type="button" className="btn btn-secondary" style={{ height: 76, fontSize: 22 }} onClick={sayAgain}>
                <RetryIcon />
                {t('name.sayAgain', lang)}
              </button>
            </div>
          </>
        )}
      </div>
      <MicButton
        {...voice.micProps}
        typing={typingField && !heard}
        labels={{ ...voice.micProps.labels, placeholder: t('name.typeIt', lang) }}
        caption={voice.listening ? t('mic.listening', lang) : heard ? t('mic.capYes', lang) : t('mic.capName', lang)}
      />
    </Screen>
  );
}

/* ---------- 5 · Hi {name} ---------- */
export function Hello({ flow, go, dispatch }: ScreenProps) {
  const { lang } = useApp();
  const title = t('hello.title', lang, { name: flow.name });
  const duration = flow.returning ? 3200 : 1500;
  const [ready, setReady] = useState({ timer: false, speech: false });

  useOnce(() => {
    void settle(speak(title, lang), 5000, 0).then(() => setReady((r) => ({ ...r, speech: true })));
  });
  useEffect(() => {
    const id = setTimeout(() => setReady((r) => ({ ...r, timer: true })), duration);
    return () => clearTimeout(id);
  }, [duration]);
  useEffect(() => {
    if (ready.timer && ready.speech) go(afterHello(flow), undefined, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const notYou = () => {
    cancelSpeech();
    clearProfile();
    dispatch({ type: 'notYou' });
  };

  return (
    <Screen>
      <button
        type="button"
        onClick={() => go(afterHello(flow), undefined, true)}
        aria-label={title}
        style={{ flex: 1, border: 0, background: 'none', padding: 0, cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 18, color: 'var(--navy-900)' }}
      >
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 320, height: 320 }}>
          <div aria-hidden style={{ position: 'absolute', width: 310, height: 310, borderRadius: 155, background: 'var(--sky-100)' }} />
          <div style={{ position: 'relative' }}>
            <Buddy mood="wave" size={250} />
          </div>
        </div>
        <p style={{ fontSize: 56, lineHeight: 1.1, fontWeight: 800, padding: '0 16px', textAlign: 'center', overflowWrap: 'anywhere' }}>{title}</p>
        <p style={{ fontSize: 20, lineHeight: 1.3, fontWeight: 600, color: 'var(--slate-600)' }}>{t('hello.sub', lang)}</p>
        <div aria-hidden style={{ marginTop: 10, width: 120, height: 8, borderRadius: 4, background: 'var(--sky-100)', overflow: 'hidden' }}>
          <div style={{ height: 8, borderRadius: 4, background: 'var(--blue-600)', animation: `fill ${duration}ms linear both` }} />
        </div>
      </button>
      <div className="mic-wrap" style={{ height: 120 }}>
        {flow.returning && (
          <button type="button" className="link-btn" onClick={notYou}>
            {t('hello.notYou', lang)}
          </button>
        )}
      </div>
      <style>{'@keyframes fill { from { width: 0 } to { width: 100% } }'}</style>
    </Screen>
  );
}

