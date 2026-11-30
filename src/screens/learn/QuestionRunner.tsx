// One question: ask (Check.dc.html) → optional think-aloud retry → result (CheckResult.dc.html).
// Used by Learn check questions, Learn end-of-level practice and Practise mode.
import { useRef, useState } from 'react';
import type { Mood } from '../../components/Buddy';
import { MicButton } from '../../components/MicButton';
import { Bubble, Screen } from '../../components/Shell';
import { Visual } from '../../components/Visual';
import { loc, t, type Question, type VisualId, type Localized } from '../../content';
import { useApp } from '../../app/AppContext';
import { useBuddy, useOnce, wait } from '../../app/useBuddy';
import { union } from '../../flow/learn';
import { aiCovered } from '../../lib/ai';
import { checkIdeas } from '../../lib/checker';
import { parseCommand } from '../../lib/parse';
import { cancelSpeech, speak } from '../../voice/speak';
import { useVoiceStep } from '../../voice/useVoiceStep';
import { AskTop, TopBar } from '../common';
import { AiNote, BuddyRow, IdeaRow, QuestionCard, SayingBox, useLoopMood } from './parts';

export interface QuestionOutcome {
  covered: string[];
  missing: string[];
}

interface Props {
  question: Question;
  n: number;
  total: number;
  /** Practice: on a miss, ask "how did you think about it?" and listen once more. */
  thinkAloud: boolean;
  /** Check questions: "Go over it" plays the subconcept hint with its visual. */
  goOver?: { hint: Localized; visual: VisualId };
  /** Label for the forward button (Next / See exam answer). */
  nextLabel: string;
  onBack: () => void;
  onDone: (o: QuestionOutcome) => void;
}

type Phase = 'ask' | 'result' | 'goOver';

export function QuestionRunner({ question, n, total, thinkAloud, goOver, nextLabel, onBack, onDone }: Props) {
  const { lang, ai } = useApp();
  const buddy = useBuddy(t('check.takeTime', lang));
  const [phase, setPhase] = useState<Phase>('ask');
  const [covered, setCovered] = useState<string[]>([]);
  const [lastSaid, setLastSaid] = useState('');
  const [mood, setMood] = useState<Mood | null>(null);
  const retried = useRef(false);
  const firstAnswer = useRef('');
  const done = useRef(false);

  const qLocal = loc(question.q, lang);
  const ideas = question.ideas;
  const counter = t('check.counter', lang, { n, total });

  const hearQuestion = () => {
    cancelSpeech();
    return speak(qLocal, lang);
  };
  useOnce(() => void hearQuestion());

  const resultLine = (got: number) =>
    got === ideas.length ? t('result.all', lang, { total: ideas.length }) : got > 0 ? t('result.some', lang, { got, total: ideas.length }) : t('result.none', lang);

  const showResult = (ids: string[]) => {
    setCovered(ids);
    setPhase('result');
    const got = ids.length;
    setMood(got === ideas.length ? 'happy' : 'encourage');
    void buddy.say(resultLine(got));
  };

  const finish = () => {
    if (done.current) return;
    done.current = true;
    cancelSpeech();
    onDone({ covered, missing: ideas.map((i) => i.id).filter((id) => !covered.includes(id)) });
  };

  const runGoOver = async () => {
    if (!goOver) return;
    setPhase('goOver');
    setMood(null);
    await Promise.all([buddy.say(loc(goOver.hint, lang)), wait(3200)]);
    setPhase('result');
    buddy.setLine(resultLine(covered.length));
  };

  const voice = useVoiceStep({
    say: buddy.say,
    onText: async (text) => {
      if (phase !== 'ask') {
        const cmd = parseCommand(text, goOver ? ['goOver', 'next'] : ['next']);
        if (cmd === 'next') finish();
        else if (cmd === 'goOver') void runGoOver();
        else return { ok: false };
        return { ok: true };
      }
      setLastSaid(text);
      const combined = retried.current ? `${firstAnswer.current} ${text}` : text;
      const [extra] = await Promise.all([aiCovered(ai, lang, question.q.en, combined, ideas), wait(600)]);
      const ids = union(checkIdeas(combined, ideas), extra);
      if (ids.length < ideas.length && thinkAloud && !retried.current) {
        // Heard fine, but ideas are missing: say so plainly (praise what they got), then listen once more.
        retried.current = true;
        firstAnswer.current = text;
        setMood('encourage');
        const got = ideas.find((i) => ids.includes(i.id));
        const line = got
          ? `${t('buddy.gotIt', lang, { idea: loc(got.label, lang) })} ${t('practice.thinkAloud', lang)}`
          : t('practice.tryOnce', lang);
        void buddy.say(line).then(() => {
          setMood(null);
          voice.listen();
        });
        return { ok: true };
      }
      showResult(ids);
      return { ok: true };
    },
  });

  const buddyMood = useLoopMood(voice, mood);

  if (phase === 'ask') {
    return (
      <Screen>
        <TopBar onBack={onBack} chip={counter} />
        <div className="body-center" style={{ gap: 22 }}>
          <AskTop line={buddy.line} mood={buddyMood} size={buddy.line.length > 60 ? 104 : 150} onHear={() => buddy.say(buddy.line)} />
          <QuestionCard en={question.q.en} local={qLocal} lang={lang} label={t('check.label', lang)} hearLabel={t('check.hear', lang)} onHear={hearQuestion} />
        </div>
        <SayingBox label={t('learn.youSaying', lang)} final={voice.listening ? voice.finalText : lastSaid} interim={voice.listening ? voice.interimText : ''} live={voice.listening} />
        <div style={{ flex: 'none', marginTop: 8 }}>
          <MicButton
            {...voice.micProps}
            caption={voice.listening ? t('mic.capListenCheck', lang) : voice.processing ? t('mic.thinking', lang) : t('mic.capAnswer', lang)}
          />
          <AiNote />
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar onBack={onBack} chip={counter} />
      <div className="body-center" style={{ gap: 18 }}>
        <BuddyRow mood={buddyMood} size={124}>
          <Bubble variant="side" text={buddy.line} onHear={() => buddy.say(buddy.line)} hearLabel={t('a11y.hear', lang)} textStyle={{ fontSize: buddy.line.length > 90 ? 18 : 22 }} />
        </BuddyRow>
        {phase === 'goOver' && goOver ? (
          <Visual id={goOver.visual} animate height={240} />
        ) : (
          <div className="card" style={{ padding: '18px 18px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--slate-600)' }}>{t('result.keyIdeas', lang)}</p>
            {ideas.map((idea) => (
              <IdeaRow
                key={idea.id}
                label={loc(idea.label, lang)}
                got={covered.includes(idea.id)}
                notYet={t('result.notYet', lang)}
                gotLabel={t('a11y.gotIt', lang)}
                notYetLabel={t('a11y.notYet', lang)}
              />
            ))}
          </div>
        )}
        <div className="btn-row" style={goOver ? undefined : { gridTemplateColumns: '1fr' }}>
          {goOver && (
            <button type="button" className="btn btn-primary" disabled={phase === 'goOver'} onClick={runGoOver}>
              {t('result.goOver', lang)}
            </button>
          )}
          <button type="button" className={`btn ${goOver ? 'btn-secondary' : 'btn-primary'}`} disabled={phase === 'goOver'} onClick={finish}>
            {nextLabel}
          </button>
        </div>
      </div>
      <MicButton {...voice.micProps} state={phase === 'goOver' ? 'disabled' : voice.micProps.state} compact caption={voice.listening ? t('mic.listening', lang) : t('mic.capNext', lang)} />
    </Screen>
  );
}
