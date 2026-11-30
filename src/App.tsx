import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import './styles.css';
import { AppContext, type AppCtx } from './app/AppContext';
import { flowReducer, initialFlow, type FlowState, type ScreenId } from './flow/app';
import { loadProfile } from './lib/storage';
import { cancelSpeech } from './voice/speak';
import { recognitionSupported } from './voice/useSpeech';
import { Gallery } from './dev/Gallery';
import { Debug } from './dev/Debug';
import { Hello, Language, MicAccess, Name, Welcome } from './screens/Onboarding';
import { ClassScreen, LevelScreen, ModeScreen, SubjectScreen, TopicScreen } from './screens/Choices';
import { LearnScreen } from './screens/Learn';
import { PractiseScreen } from './screens/Practise';
import type { ScreenProps } from './screens/common';

function useHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

const SCREENS: Record<ScreenId, (p: ScreenProps) => JSX.Element> = {
  welcome: Welcome,
  language: Language,
  mic: MicAccess,
  name: Name,
  hello: Hello,
  class: ClassScreen,
  subject: SubjectScreen,
  topic: TopicScreen,
  mode: ModeScreen,
  level: LevelScreen,
  learn: LearnScreen,
  practise: PractiseScreen,
};

export function App() {
  const hash = useHash();
  const [flow, dispatch] = useReducer(flowReducer, null, () => initialFlow(loadProfile()));
  const [typing, setTyping] = useState(!recognitionSupported);
  const [noVoiceShown, setNoVoiceShown] = useState(false);
  const [ai, setAi] = useState(false);
  const demo = useMemo(() => new URLSearchParams(window.location.search).get('demo') === '1', []);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((j) => setAi(Boolean(j?.ai)))
      .catch(() => setAi(false));
  }, []);

  useEffect(() => {
    document.documentElement.lang = flow.lang;
  }, [flow.lang]);

  const ctx: AppCtx = useMemo(
    () => ({
      lang: flow.lang,
      typing,
      enableTyping: () => setTyping(true),
      ai,
      demo,
      noVoiceShown,
      markNoVoiceShown: () => setNoVoiceShown(true),
    }),
    [flow.lang, typing, ai, demo, noVoiceShown],
  );

  const go = useCallback((screen: ScreenId, patch?: Partial<FlowState>, replace?: boolean) => {
    cancelSpeech();
    dispatch({ type: 'go', screen, patch, replace });
  }, []);
  const back = useCallback(() => {
    cancelSpeech();
    dispatch({ type: 'back' });
  }, []);

  if (hash === '#gallery' || hash === '#debug') {
    return <div className="app">{hash === '#gallery' ? <Gallery /> : <Debug />}</div>;
  }

  const Current = SCREENS[flow.screen];
  return (
    <AppContext.Provider value={ctx}>
      <div className={`app lang-${flow.lang}`}>
        <Current key={flow.nav} flow={flow} dispatch={dispatch} go={go} back={back} />
      </div>
    </AppContext.Provider>
  );
}
