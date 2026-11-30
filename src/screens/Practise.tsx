// Practise mode (SPEC-learn-practise §3): a level's 3 questions with think-aloud retry, then a short summary.
import { useState } from 'react';
import { getTopic, loc, t, type LevelId } from '../content';
import { useApp } from '../app/AppContext';
import { findIdea, nextLevel, union } from '../flow/learn';
import type { ScreenProps } from './common';
import { QuestionRunner } from './learn/QuestionRunner';
import { Summary } from './learn/Summary';

export function PractiseScreen({ flow, back, dispatch }: ScreenProps) {
  const { lang } = useApp();
  const topic = getTopic(flow.topicId || 'sky-blue')!;
  const [level, setLevel] = useState<LevelId>(flow.level || 'intro');
  const [i, setI] = useState(0);
  const [got, setGot] = useState<string[]>([]);
  const [shaky, setShaky] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const questions = topic.practice[level];
  const totalIdeas = questions.reduce((n, q) => n + q.ideas.length, 0);

  if (done) {
    const nxt = nextLevel(level);
    return (
      <Summary
        key={`${level}-summary`}
        title={t('practice.done', lang, { got: got.length, total: totalIdeas })}
        covered={[]}
        shaky={shaky.map((id) => findIdea(topic, id)).filter(Boolean).map((x) => loc(x!.label, lang))}
        parentVoice={null}
        hasNext={Boolean(nxt)}
        onNext={() => {
          if (!nxt) return;
          setLevel(nxt);
          setI(0);
          setGot([]);
          setShaky([]);
          setDone(false);
        }}
        onDone={() => dispatch({ type: 'backTo', screen: 'mode' })}
      />
    );
  }

  return (
    <QuestionRunner
      key={`${level}-${i}`}
      question={questions[i]}
      n={i + 1}
      total={questions.length}
      thinkAloud
      nextLabel={t('result.next', lang)}
      onBack={back}
      onDone={(o) => {
        setGot((g) => union(g, o.covered));
        setShaky((s) => union(s, o.missing));
        if (i === questions.length - 1) setDone(true);
        else setI(i + 1);
      }}
    />
  );
}
