// "Say it like the exam" (SPEC-learn-practise §2c, design/ExamAnswer.dc.html).
import { useState } from 'react';
import { MicButton } from '../../components/MicButton';
import { Bubble, Screen } from '../../components/Shell';
import { BookmarkIcon, RetryIcon, TickIcon } from '../../components/icons';
import { loc, t, type LevelId, type Topic } from '../../content';
import { useApp } from '../../app/AppContext';
import { useBuddy, useOnce, wait } from '../../app/useBuddy';
import { aiExam } from '../../lib/ai';
import { boldTerms, cleanExamAnswer, wordCount } from '../../lib/exam';
import { parseCommand } from '../../lib/parse';
import { addNote } from '../../lib/storage';
import { cancelSpeech } from '../../voice/speak';
import { useVoiceStep } from '../../voice/useVoiceStep';
import { TopBar } from '../common';
import { AiNote, BuddyRow, QuestionCard, SayingBox, useLoopMood } from './parts';

interface Props {
  topic: Topic;
  level: LevelId;
  onBack: () => void;
  onDone: () => void;
}

export function Exam({ topic, level, onBack, onDone }: Props) {
  const { lang, ai } = useApp();
  const q = topic.examQuestions[level];
  const buddy = useBuddy(t('exam.ask', lang));
  const [answer, setAnswer] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [lastSaid, setLastSaid] = useState('');

  useOnce(() => void buddy.say(t('exam.ask', lang)));

  const save = () => {
    if (!answer) return;
    addNote({ topic: topic.id, level, question: q.en, answer, at: new Date().toISOString() });
    setSaved(true);
    void buddy.say(t('exam.saved', lang));
  };
  const again = () => {
    cancelSpeech();
    setAnswer(null);
    setSaved(false);
    setLastSaid('');
    void buddy.say(t('exam.ask', lang));
  };

  const voice = useVoiceStep({
    say: buddy.say,
    speechLang: 'en-IN', // the exam answer is always in English
    onText: async (text) => {
      if (answer) {
        const cmd = parseCommand(text, saved ? ['next', 'sayAgain'] : ['save', 'sayAgain', 'next']);
        if (cmd === 'save') save();
        else if (cmd === 'sayAgain') again();
        else if (cmd === 'next') onDone();
        else return { ok: false };
        return { ok: true };
      }
      setLastSaid(text);
      if (wordCount(text) < 5) return { ok: false, missLine: t('exam.tooShort', lang) };
      const [fromAi] = await Promise.all([aiExam(ai, q.en, text), wait(600)]);
      setAnswer(fromAi ?? cleanExamAnswer(text));
      void buddy.say(t('exam.sub', lang));
      return { ok: true };
    },
  });
  const mood = useLoopMood(voice, answer ? 'happy' : null, 'listen');

  if (!answer) {
    return (
      <Screen>
        <TopBar onBack={onBack} chip={t('exam.title', lang)} />
        <div className="body-center" style={{ gap: 18 }}>
          <BuddyRow mood={mood} size={110}>
            <Bubble variant="side" text={buddy.line} onHear={() => buddy.say(buddy.line)} hearLabel={t('a11y.hear', lang)} />
          </BuddyRow>
          <QuestionCard en={q.en} local={loc(q, lang)} lang={lang} label={t('check.label', lang)} hearLabel={t('check.hear', lang)} onHear={() => buddy.say(q.en, 'en')} />
        </div>
        <SayingBox label={t('learn.youSaying', lang)} final={voice.listening ? voice.finalText : lastSaid} interim={voice.listening ? voice.interimText : ''} live={voice.listening} />
        <div style={{ flex: 'none', marginTop: 8 }}>
          <MicButton {...voice.micProps} caption={voice.listening ? t('mic.capListenCheck', lang) : voice.processing ? t('mic.thinking', lang) : t('mic.capExam', lang)} />
          <AiNote />
        </div>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar onBack={onBack} chip={t('exam.title', lang)} />
      <div className="scroll-center">
      <div className="inner" style={{ gap: 14 }}>
        <BuddyRow mood={mood} size={100}>
          <Bubble variant="side" text={buddy.line} onHear={() => buddy.say(buddy.line)} hearLabel={t('a11y.hear', lang)} />
        </BuddyRow>
        <article className="card" lang="en" style={{ borderRadius: 24, padding: '18px 20px 20px', boxShadow: '0 5px 0 var(--sky-100)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p style={{ fontSize: 18, lineHeight: 1.3, fontWeight: 700, color: 'var(--blue-600)' }}>Q. {q.en}</p>
          <p style={{ fontSize: 18, lineHeight: 1.55, fontWeight: 500 }}>
            {boldTerms(answer, topic.examTerms).map((s, i) =>
              s.bold ? (
                <strong key={i} style={{ fontWeight: 800 }}>
                  {s.text}
                </strong>
              ) : (
                <span key={i}>{s.text}</span>
              ),
            )}
          </p>
        </article>
        <div className="btn-row">
          {saved ? (
            <button type="button" className="btn btn-primary" style={{ height: 68 }} onClick={onDone}>
              {t('result.next', lang)}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" style={{ height: 68 }} onClick={save}>
              <BookmarkIcon />
              {t('exam.save', lang)}
            </button>
          )}
          <button type="button" className="btn btn-secondary" style={{ height: 68 }} onClick={again}>
            <RetryIcon size={22} />
            {t('exam.again', lang)}
          </button>
        </div>
        {saved && (
          <p style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 17, fontWeight: 600, color: 'var(--blue-750)' }}>
            <span style={{ width: 26, height: 26, borderRadius: 13, background: 'var(--blue-600)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <TickIcon size={15} />
            </span>
            {t('exam.saved', lang)}
          </p>
        )}
      </div>
      </div>
      <MicButton {...voice.micProps} compact caption={voice.listening ? t('mic.listening', lang) : saved ? t('mic.capNext', lang) : t('mic.capSave', lang)} />
    </Screen>
  );
}
