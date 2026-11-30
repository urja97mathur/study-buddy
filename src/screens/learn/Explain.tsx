// The explain loop for one subconcept (SPEC-learn-practise §2a, design/Learn.dc.html).
import { useRef, useState } from 'react';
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
import { speak } from '../../voice/speak';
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
  const [animate, setAnimate] = useState(false);
  const [lastSaid, setLastSaid] = useState('');
  const [finished, setFinished] = useState(false);
  const st = useRef<ExplainState>(initialExplain());

  useOnce(() => void buddy.say(loc(sub.prompt, lang)));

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
          setAnimate(true);
          window.setTimeout(() => setAnimate(false), ANIMATE_MS);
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
      <Visual id={sub.visual} animate={animate} />
      <div style={{ paddingTop: 12 }}>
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
