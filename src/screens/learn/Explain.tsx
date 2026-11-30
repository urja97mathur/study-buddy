// The explain loop for one subconcept (SPEC-learn-practise §2a, design/Learn.dc.html).
import { useEffect, useRef, useState } from 'react';
import type { Mood } from '../../components/Buddy';
import { MicButton } from '../../components/MicButton';
import { Bubble, Screen } from '../../components/Shell';
import { Visual } from '../../components/Visual';
import { loc, t, type Subconcept, type Topic } from '../../content';
import { useApp } from '../../app/AppContext';
import { useBuddy, useOnce, wait } from '../../app/useBuddy';
import { explainTurn, initialExplain, type ExplainState } from '../../flow/learn';
import { aiCovered } from '../../lib/ai';
import { useVoiceStep } from '../../voice/useVoiceStep';
import { cancelSpeech, speak } from '../../voice/speak';
import { BulbIcon } from '../../components/icons';
import { TopBar } from '../common';
import { AiNote, BuddyRow, nextPraise, ProgressDots, SayingBox, useLoopMood } from './parts';

export interface ExplainResult {
  /** every idea covered without moving on */
  complete: boolean;
  covered: string[];
  shaky: string[];
}

interface Props {
  topic: Topic;
  sub: Subconcept;
  index: number;
  total: number;
  onBack: () => void;
  onDone: (r: ExplainResult) => void;
}

const ANIMATE_MS = 3200;

export function Explain({ topic, sub, index, total, onBack, onDone }: Props) {
  const { lang, ai } = useApp();
  const buddy = useBuddy(loc(sub.prompt, lang));
  const [mood, setMood] = useState<Mood | null>(null);
  const [animating, setAnimating] = useState(false);
  const [animRun, setAnimRun] = useState(0);
  const [teaching, setTeaching] = useState(false);
  const [lastSaid, setLastSaid] = useState('');
  const [finished, setFinished] = useState(false);
  const st = useRef<ExplainState>(initialExplain());
  const animTimer = useRef<number>();
  const teachRun = useRef(0);
  const busyRef = useRef(false); // student is talking or Buddy is checking

  /** Restart the visual's ~3s animation. */
  const playVisual = () => {
    setAnimRun((n) => n + 1);
    setAnimating(true);
    window.clearTimeout(animTimer.current);
    animTimer.current = window.setTimeout(() => setAnimating(false), ANIMATE_MS);
  };

  const askLine = () => `${t('learn.yourTurn', lang)} ${loc(sub.prompt, lang)}`;

  /** Teach first: explain with the animated visual, then ask the student to explain it back. */
  const teach = async () => {
    const run = ++teachRun.current;
    const turnsBefore = st.current.turns;
    cancelSpeech();
    setTeaching(true);
    setMood(null);
    playVisual();
    const explanation = loc(sub.hint, lang);
    const spoken = await buddy.say(explanation);
    // No voice for this language (or cut off): leave the text up long enough to read.
    if (!spoken && !busyRef.current) await wait(Math.max(4000, explanation.length * 55));
    if (run !== teachRun.current) return;
    setTeaching(false);
    if (busyRef.current || st.current.turns > turnsBefore) {
      buddy.setLine(loc(sub.prompt, lang)); // they're already answering: don't talk over them
      return;
    }
    void buddy.say(askLine());
  };

  useOnce(() => void teach());

  const voice = useVoiceStep({
    say: buddy.say,
    disabled: finished,
    onText: async (text) => {
      setLastSaid(text);
      setMood(null);
      // Think visibly for at least ~600ms while rules (and the optional AI) run.
      const [extra] = await Promise.all([aiCovered(ai, lang, loc(sub.prompt, 'en'), text, sub.ideas), wait(600)]);
      const r = explainTurn(sub, st.current, text, extra);
      st.current = r.state;
      const d = r.decision;

      // Speak after the handler returns, so the mic leaves "processing" and Buddy stops thinking.
      const then = async () => {
        if (d.kind === 'done') {
          setFinished(true);
          setMood('happy');
          await buddy.say(t('buddy.praise', lang, undefined, nextPraise()));
          await wait(500);
          onDone({ complete: true, covered: r.state.covered, shaky: [] });
        } else if (d.kind === 'followUp') {
          setMood(d.gotIt ? 'encourage' : null);
          const got = d.gotIt ? t('buddy.gotIt', lang, { idea: loc(d.gotIt.label, lang) }) + ' ' : '';
          await buddy.say(got + loc(d.ask.followUp, lang));
          setMood(null);
        } else if (d.kind === 'hint') {
          playVisual();
          await Promise.all([buddy.say(loc(sub.hint, lang)), wait(ANIMATE_MS)]);
          buddy.setLine(`${loc(sub.hint, lang)} ${t('buddy.tryAgain', lang)}`);
          void speak(t('buddy.tryAgain', lang), lang);
        } else {
          setFinished(true);
          setMood('encourage');
          await buddy.say(t('buddy.moveOn', lang));
          await wait(500);
          onDone({ complete: false, covered: r.state.covered, shaky: d.shaky });
        }
      };
      void then();
      return { ok: true };
    },
  });

  busyRef.current = voice.listening || voice.processing;

  // Student started talking mid-explanation: stop teaching, show the question silently.
  useEffect(() => {
    if (voice.listening && teaching) {
      teachRun.current++;
      setTeaching(false);
      buddy.setLine(loc(sub.prompt, lang));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.listening]);
  const buddyMood = useLoopMood(voice, mood);
  const title = loc(topic.title, lang);

  return (
    <Screen>
      <TopBar
        onBack={onBack}
        title
        chip={title}
        right={<ProgressDots total={total} current={index} label={t('check.counter', lang, { n: index + 1, total })} />}
      />
      <Visual key={animRun} id={sub.visual} animate={animating} />
      <div style={{ flex: 'none', display: 'flex', justifyContent: 'flex-end', padding: '8px 20px 0' }}>
        <button
          type="button"
          onClick={() => void teach()}
          disabled={teaching || voice.listening || voice.processing || finished}
          style={{
            height: 44,
            padding: '0 14px',
            borderRadius: 22,
            border: 0,
            background: 'var(--sky-100)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            cursor: 'pointer',
            fontSize: 16,
            fontWeight: 700,
            color: 'var(--navy-900)',
            opacity: teaching ? 0.5 : 1,
          }}
        >
          <BulbIcon size={20} width={2.2} />
          {t('learn.explainAgain', lang)}
        </button>
      </div>
      <div style={{ paddingTop: 4 }}>
        <BuddyRow mood={buddyMood} size={96}>
          <Bubble variant="side" text={buddy.line} onHear={() => buddy.say(buddy.line)} hearLabel={t('a11y.hear', lang)} />
        </BuddyRow>
      </div>
      <SayingBox
        label={t('learn.youSaying', lang)}
        final={voice.listening ? voice.finalText : lastSaid}
        interim={voice.listening ? voice.interimText : ''}
        live={voice.listening}
      />
      <div style={{ marginTop: 'auto' }}>
        <MicButton
          {...voice.micProps}
          caption={voice.listening ? t('mic.capListenLearn', lang) : voice.processing ? t('mic.thinking', lang) : t('mic.capExplain', lang)}
        />
        <AiNote />
      </div>
    </Screen>
  );
}
