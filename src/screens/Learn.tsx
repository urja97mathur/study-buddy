// Learn mode: one level per session (SPEC-learn-practise §2).
// explain → check for each subconcept, then exam answer → 3 practice questions → summary.
import { useState } from 'react';
import { MicButton } from '../components/MicButton';
import { Screen } from '../components/Shell';
import { LockIcon } from '../components/icons';
import { getTopic, loc, t, type LevelId } from '../content';
import { useApp } from '../app/AppContext';
import { useBuddy, useMood, useOnce } from '../app/useBuddy';
import { findIdea, firstIncompleteLevel, isUnlocked, LEVEL_ORDER, levelOf, nextLevel, union } from '../flow/learn';
import { parseLevel } from '../lib/parse';
import { loadProgress, saveProgress } from '../lib/storage';
import { useVoiceStep } from '../voice/useVoiceStep';
import { LevelBars } from './Choices';
import { AskTop, TopBar, type ScreenProps } from './common';
import { Exam } from './learn/Exam';
import { Explain } from './learn/Explain';
import { QuestionRunner } from './learn/QuestionRunner';
import { Summary } from './learn/Summary';

type Phase =
  | { kind: 'pick' }
  | { kind: 'explain'; i: number }
  | { kind: 'check'; i: number }
  | { kind: 'exam' }
  | { kind: 'practice'; i: number }
  | { kind: 'summary' };

interface Session {
  level: LevelId;
  phase: Phase;
  /** subconcept ids explained with every idea covered */
  complete: string[];
  /** explain-loop ideas covered (for the parent update) */
  ideasCovered: string[];
  shaky: string[];
  /** bumps when a new level starts, to remount views */
  run: number;
}

export function LearnScreen({ flow, back, dispatch }: ScreenProps) {
  const { lang, demo } = useApp();
  const topic = getTopic(flow.topicId || 'sky-blue')!;
  const [progress, setProgress] = useState(() => loadProgress(topic.id));
  const allDone = LEVEL_ORDER.every((l) => progress.completed.includes(l));

  const [s, setS] = useState<Session>(() => ({
    level: firstIncompleteLevel(progress.completed),
    phase: demo || allDone ? { kind: 'pick' } : { kind: 'explain', i: 0 },
    complete: [],
    ideasCovered: [],
    shaky: [],
    run: 0,
  }));

  const level = levelOf(topic, s.level);
  const subs = level.subconcepts;
  const practice = topic.practice[s.level];
  const toMode = () => dispatch({ type: 'backTo', screen: 'mode' });
  const setPhase = (phase: Phase) => setS((x) => ({ ...x, phase }));
  const startLevel = (lv: LevelId) => setS((x) => ({ level: lv, phase: { kind: 'explain', i: 0 }, complete: [], ideasCovered: [], shaky: [], run: x.run + 1 }));

  const finishLevel = (lastMissing: string[]) => {
    const shaky = union(s.shaky, lastMissing);
    const completed = union(progress.completed, [s.level]) as LevelId[];
    // Keep shaky ideas from other levels; replace this level's with today's.
    const thisLevelIdeas = new Set(
      [...subs.flatMap((x) => [...x.ideas, ...x.check.ideas]), ...practice.flatMap((q) => q.ideas)].map((i) => i.id),
    );
    const p = { completed, shaky: union(progress.shaky.filter((id) => !thisLevelIdeas.has(id)), shaky) };
    saveProgress(topic.id, p);
    setProgress(p);
    setS((x) => ({ ...x, shaky, phase: { kind: 'summary' } }));
  };

  const key = `${s.run}-${s.phase.kind}-${'i' in s.phase ? s.phase.i : ''}`;
  const ph = s.phase;

  if (ph.kind === 'pick') return <LevelPick key={key} completed={progress.completed} demo={demo} onBack={back} onPick={startLevel} />;

  if (ph.kind === 'explain') {
    const sub = subs[ph.i];
    return (
      <Explain
        key={key}
        topic={topic}
        sub={sub}
        index={ph.i}
        total={subs.length}
        onBack={back}
        onDone={(r) =>
          setS((x) => ({
            ...x,
            complete: r.complete ? union(x.complete, [sub.id]) : x.complete,
            ideasCovered: union(x.ideasCovered, r.covered),
            shaky: union(x.shaky, r.shaky),
            phase: { kind: 'check', i: ph.i },
          }))
        }
      />
    );
  }

  if (ph.kind === 'check') {
    const sub = subs[ph.i];
    const last = ph.i === subs.length - 1;
    return (
      <QuestionRunner
        key={key}
        question={sub.check}
        n={ph.i + 1}
        total={subs.length}
        thinkAloud={false}
        goOver={{ hint: sub.hint, visual: sub.visual }}
        nextLabel={t(last ? 'result.examAnswer' : 'result.next', lang)}
        onBack={back}
        onDone={(o) =>
          setS((x) => ({ ...x, shaky: union(x.shaky, o.missing), phase: last ? { kind: 'exam' } : { kind: 'explain', i: ph.i + 1 } }))
        }
      />
    );
  }

  if (ph.kind === 'exam') return <Exam key={key} topic={topic} level={s.level} onBack={back} onDone={() => setPhase({ kind: 'practice', i: 0 })} />;

  if (ph.kind === 'practice') {
    const last = ph.i === practice.length - 1;
    return (
      <QuestionRunner
        key={key}
        question={practice[ph.i]}
        n={ph.i + 1}
        total={practice.length}
        thinkAloud
        nextLabel={t('result.next', lang)}
        onBack={back}
        onDone={(o) => {
          if (last) finishLevel(o.missing);
          else setS((x) => ({ ...x, shaky: union(x.shaky, o.missing), phase: { kind: 'practice', i: ph.i + 1 } }));
        }}
      />
    );
  }

  // summary
  const explainIdeas = subs.flatMap((x) => x.ideas.map((i) => i.id));
  const title = loc(topic.title, lang);
  const nxt = nextLevel(s.level);
  return (
    <Summary
      key={key}
      title={t('summary.title', lang, { name: flow.name })}
      covered={subs.filter((x) => s.complete.includes(x.id)).map((x) => loc(x.title, lang))}
      shaky={s.shaky.map((id) => findIdea(topic, id)).filter(Boolean).map((i) => loc(i!.label, lang))}
      parentVoice={t('summary.parentVoice', lang, {
        name: flow.name,
        topic: title,
        covered: s.ideasCovered.filter((id) => explainIdeas.includes(id)).length,
        total: explainIdeas.length,
      })}
      hasNext={Boolean(nxt)}
      onNext={() => nxt && startLevel(nxt)}
      onDone={toMode}
    />
  );
}

/** Level picker inside Learn: shown with ?demo=1 (all open) or once every level is done. */
function LevelPick({ completed, demo, onBack, onPick }: { completed: LevelId[]; demo: boolean; onBack: () => void; onPick: (l: LevelId) => void }) {
  const { lang } = useApp();
  const buddy = useBuddy(t('level.ask', lang));
  useOnce(() => void buddy.say(t('level.ask', lang)));
  const pick = (l: LevelId) => {
    if (!isUnlocked(l, completed, demo)) return void buddy.say(t('level.locked', lang));
    onPick(l);
  };
  const voice = useVoiceStep({
    say: buddy.say,
    onText: (text) => {
      const l = parseLevel(text);
      if (!l) return { ok: false };
      pick(l);
      return { ok: true };
    },
  });
  const mood = useMood('think', voice);
  return (
    <Screen>
      <TopBar onBack={onBack} chip={demo ? t('learn.pickLevel', lang) : t('mode.learn', lang)} />
      <div className="body-center" style={{ gap: 22 }}>
        <AskTop line={buddy.line} mood={mood} size={140} onHear={() => buddy.say(buddy.line)} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '0 20px' }}>
          {LEVEL_ORDER.map((l) => {
            const open = isUnlocked(l, completed, demo);
            return (
              <button
                key={l}
                type="button"
                className={`tile${open ? '' : ' dim'}`}
                style={{ height: 88, display: 'flex', alignItems: 'center', gap: 18, padding: '0 20px', textAlign: 'left' }}
                onClick={() => pick(l)}
              >
                <LevelBars level={l} />
                <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 25, lineHeight: 1.15, fontWeight: 700 }}>{t(`level.${l}`, lang)}</span>
                  <span style={{ fontSize: 17, lineHeight: 1.3, fontWeight: 500, color: 'var(--slate-600)' }}>{t(`level.${l}Sub`, lang)}</span>
                </span>
                {!open && <LockIcon />}
              </button>
            );
          })}
        </div>
      </div>
      <MicButton {...voice.micProps} caption={voice.listening ? t('mic.listening', lang) : t('mic.capLevel', lang)} />
    </Screen>
  );
}
