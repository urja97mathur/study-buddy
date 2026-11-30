// Screens 6–10: Class, Subject, Topic, Mode, Level. Tap or voice; a choice advances at once.
import { useState, type ReactNode } from 'react';
import { MicButton } from '../components/MicButton';
import { Screen } from '../components/Shell';
import { BulbIcon, GlobeIcon, MathsIcon, ScienceIcon, TargetIcon } from '../components/icons';
import { curriculum, t, type LevelId, type SubjectId } from '../content';
import { useApp } from '../app/AppContext';
import { settle, useBuddy, useMood, useOnce } from '../app/useBuddy';
import type { Mode } from '../flow/app';
import { saveProfile } from '../lib/storage';
import { parseChapter, parseClassDetail, parseLevel, parseMode, parseSubject, parseYesNo } from '../lib/parse';
import { cancelSpeech, speak } from '../voice/speak';
import { useVoiceStep, type StepResult } from '../voice/useVoiceStep';
import { AskSide, AskTop, TopBar, type ScreenProps } from './common';

/** Shared wiring for a choice screen: ask once, listen, highlight, advance. */
function useChoice<T>(ask: string, parse: (text: string) => T | StepResult, onPick: (v: T) => Promise<void> | void) {
  const buddy = useBuddy(ask);
  const [picked, setPicked] = useState<T | null>(null);
  useOnce(() => void buddy.say(ask));

  const pick = async (v: T) => {
    if (picked !== null) return;
    setPicked(v);
    await onPick(v);
  };
  const voice = useVoiceStep({
    say: buddy.say,
    onText: (text) => {
      const r = parse(text);
      if (r && typeof r === 'object' && 'ok' in (r as object)) return r as StepResult;
      void pick(r as T);
      return { ok: true };
    },
  });
  return { buddy, voice, picked, pick, setPicked };
}

const canGoBack = (flow: ScreenProps['flow']) => flow.stack.some((s) => !['welcome', 'hello', 'mic'].includes(s));

/* ---------- 6 · Class ---------- */
export function ClassScreen({ flow, go, back }: ScreenProps) {
  const { lang } = useApp();
  const c = useChoice<number>(
    t('class.ask', lang),
    (text) => {
      const r = parseClassDetail(text);
      if (r.cls) return r.cls;
      return { ok: false, missLine: r.outOfRange ? t('class.range', lang) : undefined };
    },
    async (cls) => {
      saveProfile({ lang, name: flow.name, cls });
      await settle(c.buddy.say(t('class.confirm', lang, { cls })), 3500, 300);
      go('subject', { cls });
    },
  );
  const mood = useMood('talk', c.voice);
  return (
    <Screen back={flow.dir === 'back'}>
      <TopBar onBack={canGoBack(flow) ? back : undefined} />
      <div className="body-center" style={{ gap: 26 }}>
        <AskTop line={c.buddy.line} mood={mood} onHear={() => c.buddy.say(c.buddy.line)} />
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 16, padding: '0 20px' }}>
          {curriculum.classes.map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${t('class.label', lang)} ${n}`}
              className={`tile${c.picked === n ? ' selected' : ''}`}
              style={{ width: 104, height: 112, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
              onClick={() => c.pick(n)}
            >
              <span style={{ fontSize: 17, fontWeight: 600, color: 'var(--slate-600)' }}>{t('class.label', lang)}</span>
              <span style={{ fontSize: 46, lineHeight: 1, fontWeight: 800 }}>{n}</span>
            </button>
          ))}
        </div>
      </div>
      <MicButton {...c.voice.micProps} caption={c.voice.listening ? t('mic.listening', lang) : t('mic.capClass', lang)} />
    </Screen>
  );
}

/* ---------- 7 · Subject ---------- */
const SUBJECT_ICON: Record<SubjectId, ReactNode> = {
  maths: <MathsIcon />,
  science: <ScienceIcon />,
  sst: <GlobeIcon />,
};

export function SubjectScreen({ flow, go, back }: ScreenProps) {
  const { lang } = useApp();
  const c = useChoice<SubjectId>(
    t('subject.ask', lang),
    (text) => parseSubject(text) ?? { ok: false },
    async (subject) => {
      cancelSpeech();
      await settle(speak(t(`subject.${subject}`, lang), lang), 1500, 150);
      go('topic', { subject });
    },
  );
  const mood = useMood('talk', c.voice);
  return (
    <Screen back={flow.dir === 'back'}>
      <TopBar onBack={canGoBack(flow) ? back : undefined} chip={`${t('class.label', lang)} ${flow.cls}`} />
      <div className="body-center" style={{ gap: 24 }}>
        <AskTop line={c.buddy.line} mood={mood} size={140} onHear={() => c.buddy.say(c.buddy.line)} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '0 20px' }}>
          {curriculum.subjects.map((s) => (
            <button
              key={s}
              type="button"
              className={`tile${c.picked === s ? ' selected' : ''}`}
              style={{ height: 88, display: 'flex', alignItems: 'center', gap: 18, padding: '0 20px', textAlign: 'left' }}
              onClick={() => c.pick(s)}
            >
              <span className="tile-icon" style={{ flex: 'none', width: 56, height: 56, borderRadius: 28, background: 'var(--sky-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {SUBJECT_ICON[s]}
              </span>
              <span style={{ fontSize: 26, fontWeight: 700 }}>{t(`subject.${s}`, lang)}</span>
            </button>
          ))}
        </div>
      </div>
      <MicButton {...c.voice.micProps} caption={c.voice.listening ? t('mic.listening', lang) : t('mic.capSubject', lang)} />
    </Screen>
  );
}

/* ---------- 8 · Topic ---------- */
export function TopicScreen({ flow, go, back }: ScreenProps) {
  const { lang } = useApp();
  const sections = (flow.cls && flow.subject && curriculum.chapters[String(flow.cls)]?.[flow.subject]?.sections) || null;
  const chapters = sections?.flatMap((s) => s.chapters) ?? [];
  const demo = curriculum.demoShortcut;
  const ask = sections ? t('topic.ask', lang) : t('topic.tryClass10', lang);
  const [soonPicked, setSoonPicked] = useState<number | null>(null);

  const openDemo = async () => {
    cancelSpeech();
    await settle(speak('The Human Eye and the Colourful World', 'en'), 2500, 150);
    go('mode', { topicId: demo.topic, chapter: demo.chapter, subject: demo.subject });
  };

  const c = useChoice<number>(
    ask,
    (text) => {
      if (!sections) {
        // "yes" / a chapter keyword both take the demo shortcut
        if (parseYesNo(text) === 'yes' || parseChapter(text, [{ num: demo.chapter, title: '', topic: demo.topic }])) return demo.chapter;
        return { ok: false };
      }
      return parseChapter(text, chapters) ?? { ok: false };
    },
    async (num) => {
      if (!sections) return openDemo();
      const ch = chapters.find((x) => x.num === num)!;
      if (!ch.topic) {
        c.setPicked(null);
        setSoonPicked(num);
        void c.buddy.say(t('topic.onlyThis', lang));
        return;
      }
      cancelSpeech();
      await settle(speak(ch.title, 'en'), 2500, 150); // chapter titles are read in English
      go('mode', { topicId: ch.topic, chapter: ch.num });
    },
  );
  const mood = useMood('talk', c.voice);
  const subjectName = flow.subject ? t(`subject.${flow.subject}`, lang) : '';

  return (
    <Screen back={flow.dir === 'back'}>
      <TopBar onBack={canGoBack(flow) ? back : undefined} chip={`${t('class.label', lang)} ${flow.cls} · ${subjectName}`} />
      <div style={{ padding: '4px 0 8px' }}>
        <AskSide line={c.buddy.line} mood={mood} size={100} onHear={() => c.buddy.say(c.buddy.line)} textStyle={{ fontSize: 22, lineHeight: 1.3 }} />
      </div>
      <div className="scroll" style={{ flex: 1, minHeight: 0, padding: '0 20px 16px', borderTop: '2px solid var(--sky-50)' }}>
        {sections ? (
          sections.map((sec) => (
            <div key={sec.name.en}>
              <h2 style={{ margin: '18px 4px 10px', fontSize: 18, lineHeight: 1.2, fontWeight: 700, color: 'var(--slate-600)' }}>{sec.name[lang]}</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {sec.chapters.map((ch) => (
                  <ChapterRow
                    key={ch.num}
                    num={ch.num}
                    title={ch.title}
                    soon={!ch.topic}
                    soonLabel={t('topic.soon', lang)}
                    selected={c.picked === ch.num}
                    nudge={soonPicked === ch.num}
                    onClick={() => {
                      setSoonPicked(null);
                      void c.pick(ch.num);
                    }}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div style={{ paddingTop: 18 }}>
            <ChapterRow
              num={demo.chapter}
              title={`${t('class.label', lang)} ${demo.class} · ${t(`subject.${demo.subject}`, lang)} · The Human Eye and the Colourful World`}
              selected={c.picked === demo.chapter}
              onClick={() => c.pick(demo.chapter)}
            />
          </div>
        )}
      </div>
      <div style={{ flex: 'none', borderTop: '2px solid var(--sky-50)' }}>
        <MicButton {...c.voice.micProps} caption={c.voice.listening ? t('mic.listening', lang) : t('mic.capTopic', lang)} />
      </div>
    </Screen>
  );
}

function ChapterRow(p: { num: number; title: string; soon?: boolean; soonLabel?: string; selected?: boolean; nudge?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={`tile${p.selected ? ' selected' : ''}${p.soon ? ' dim' : ''}`}
      onClick={p.onClick}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        minHeight: 64,
        padding: '8px 14px',
        borderRadius: 20,
        boxShadow: p.selected ? undefined : '0 4px 0 var(--sky-100)',
        textAlign: 'left',
        width: '100%',
        animation: p.nudge ? 'nudge 300ms ease' : undefined,
      }}
    >
      <span
        className="tile-icon"
        style={{ flex: 'none', width: 44, height: 44, borderRadius: 22, background: 'var(--sky-100)', color: 'var(--blue-600)', fontSize: 19, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
      >
        {p.num}
      </span>
      <span style={{ flex: 1, fontSize: 19, lineHeight: 1.25, fontWeight: 600 }}>{p.title}</span>
      {p.soon && (
        <span style={{ flex: 'none', fontSize: 15, fontWeight: 600, color: 'var(--slate-600)', background: 'var(--sky-50)', borderRadius: 15, padding: '2px 10px' }}>{p.soonLabel}</span>
      )}
      <style>{'@keyframes nudge { 0%,100% { transform: none } 25% { transform: translateX(-5px) } 75% { transform: translateX(5px) } }'}</style>
    </button>
  );
}

/* ---------- 9 · Mode ---------- */
export function ModeScreen({ flow, go, back }: ScreenProps) {
  const { lang } = useApp();
  const chapterTitle = (flow.cls && flow.subject && curriculum.chapters[String(flow.cls)]?.[flow.subject]?.sections.flatMap((s) => s.chapters).find((c) => c.num === flow.chapter)?.title) || 'The Human Eye and the Colourful World';
  const c = useChoice<Mode>(
    t('mode.ask', lang),
    (text) => parseMode(text) ?? { ok: false },
    async (mode) => {
      cancelSpeech();
      await settle(speak(t(mode === 'learn' ? 'mode.learn' : 'mode.practise', lang), lang), 1500, 150);
      go(mode === 'learn' ? 'learn' : 'level', { mode });
    },
  );
  const mood = useMood('talk', c.voice);
  const tiles: { id: Mode; icon: ReactNode; title: string; sub: string }[] = [
    { id: 'learn', icon: <BulbIcon />, title: t('mode.learn', lang), sub: t('mode.learnSub', lang) },
    { id: 'practise', icon: <TargetIcon />, title: t('mode.practise', lang), sub: t('mode.practiseSub', lang) },
  ];
  return (
    <Screen back={flow.dir === 'back'}>
      <TopBar onBack={canGoBack(flow) ? back : undefined} chip={`Ch ${flow.chapter} · ${chapterTitle}`} />
      <div className="body-center" style={{ gap: 26 }}>
        <AskTop line={c.buddy.line} mood={mood} onHear={() => c.buddy.say(c.buddy.line)} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 16, padding: '0 20px' }}>
          {tiles.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`tile${c.picked === m.id ? ' selected' : ''}`}
              style={{ height: 216, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16, borderRadius: 28, textAlign: 'center' }}
              onClick={() => c.pick(m.id)}
            >
              <span className="tile-icon" style={{ width: 76, height: 76, borderRadius: 38, background: 'var(--sky-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {m.icon}
              </span>
              <span style={{ fontSize: 28, lineHeight: 1.1, fontWeight: 800 }}>{m.title}</span>
              <span style={{ fontSize: 17, lineHeight: 1.25, fontWeight: 500, color: 'var(--slate-600)' }}>{m.sub}</span>
            </button>
          ))}
        </div>
      </div>
      <MicButton {...c.voice.micProps} caption={c.voice.listening ? t('mic.listening', lang) : t('mic.capMode', lang)} />
    </Screen>
  );
}

/* ---------- 10 · Level ---------- */
export const LEVELS: LevelId[] = ['intro', 'intermediate', 'advanced'];

export function LevelBars({ level }: { level: LevelId }) {
  const n = LEVELS.indexOf(level) + 1;
  return (
    <span aria-hidden className="tile-icon" style={{ flex: 'none', width: 56, height: 56, borderRadius: 28, background: 'var(--sky-100)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 4, paddingBottom: 16 }}>
      {[10, 17, 24].map((h, i) => (
        <span key={h} style={{ width: 7, height: h, borderRadius: 3, background: i < n ? 'var(--blue-600)' : 'var(--sky-250)' }} />
      ))}
    </span>
  );
}

export function LevelScreen({ flow, go, back }: ScreenProps) {
  const { lang } = useApp();
  const c = useChoice<LevelId>(
    t('level.ask', lang),
    (text) => parseLevel(text) ?? { ok: false },
    async (level) => {
      cancelSpeech();
      await settle(speak(t(`level.${level}`, lang), lang), 1500, 150);
      go('practise', { level });
    },
  );
  const mood = useMood('think', c.voice);
  return (
    <Screen back={flow.dir === 'back'}>
      <TopBar onBack={canGoBack(flow) ? back : undefined} chip={t('mode.practise', lang)} />
      <div className="body-center" style={{ gap: 22 }}>
        <AskTop line={c.buddy.line} mood={mood} size={140} onHear={() => c.buddy.say(c.buddy.line)} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '0 20px' }}>
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              className={`tile${c.picked === l ? ' selected' : ''}`}
              style={{ height: 88, display: 'flex', alignItems: 'center', gap: 18, padding: '0 20px', textAlign: 'left' }}
              onClick={() => c.pick(l)}
            >
              <LevelBars level={l} />
              <span style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: 25, lineHeight: 1.15, fontWeight: 700 }}>{t(`level.${l}`, lang)}</span>
                <span style={{ fontSize: 17, lineHeight: 1.3, fontWeight: 500, color: 'var(--slate-600)' }}>{t(`level.${l}Sub`, lang)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <MicButton {...c.voice.micProps} caption={c.voice.listening ? t('mic.listening', lang) : t('mic.capLevel', lang)} />
    </Screen>
  );
}
