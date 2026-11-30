// Session-wide settings: language, typing mode, AI availability, demo flag.
import { createContext, useContext } from 'react';
import type { Lang } from '../content';

export interface AppCtx {
  lang: Lang;
  /** Typing mode for the whole session (mic blocked or no speech recognition). */
  typing: boolean;
  enableTyping: () => void;
  /** Server has ANTHROPIC_API_KEY. */
  ai: boolean;
  /** ?demo=1: all Learn levels unlocked, level picker shown. */
  demo: boolean;
  /** err.noVoice has been shown once already. */
  noVoiceShown: boolean;
  markNoVoiceShown: () => void;
}

export const AppContext = createContext<AppCtx>({
  lang: 'en',
  typing: false,
  enableTyping: () => {},
  ai: false,
  demo: false,
  noVoiceShown: false,
  markNoVoiceShown: () => {},
});

export const useApp = () => useContext(AppContext);
