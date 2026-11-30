// Top-level navigation state machine (onboarding → mode → learn / practise).
import type { Lang, LevelId, SubjectId } from '../content/types';
import type { Profile } from '../lib/storage';

export type ScreenId =
  | 'welcome'
  | 'language'
  | 'mic'
  | 'name'
  | 'hello'
  | 'class'
  | 'subject'
  | 'topic'
  | 'mode'
  | 'level'
  | 'learn'
  | 'practise';

export type Mode = 'learn' | 'practise';

export interface FlowState {
  screen: ScreenId;
  /** Screens we can go back to. */
  stack: ScreenId[];
  dir: 'fwd' | 'back';
  /** Bumps on every navigation so screens remount with fresh state. */
  nav: number;
  lang: Lang;
  name: string;
  cls: number | null;
  subject: SubjectId | null;
  topicId: string | null;
  chapter: number | null;
  mode: Mode | null;
  level: LevelId | null;
  returning: boolean;
}

export type FlowAction =
  | { type: 'go'; screen: ScreenId; patch?: Partial<FlowState>; replace?: boolean }
  | { type: 'back' }
  /** Pop back to an earlier screen (e.g. "Done" → Mode). */
  | { type: 'backTo'; screen: ScreenId }
  | { type: 'patch'; patch: Partial<FlowState> }
  | { type: 'notYou' };

/** Never land on these with the back arrow (they auto-advance or were skipped). */
const SKIP_ON_BACK: ScreenId[] = ['welcome', 'hello', 'mic'];

export function initialFlow(profile: Profile | null): FlowState {
  return {
    screen: 'welcome',
    stack: [],
    dir: 'fwd',
    nav: 0,
    lang: profile?.lang ?? 'en',
    name: profile?.name ?? '',
    cls: profile?.cls ?? null,
    subject: null,
    topicId: null,
    chapter: null,
    mode: null,
    level: null,
    returning: Boolean(profile),
  };
}

export function flowReducer(s: FlowState, a: FlowAction): FlowState {
  switch (a.type) {
    case 'go': {
      const stack = a.replace ? s.stack : [...s.stack, s.screen];
      return { ...s, ...a.patch, screen: a.screen, stack, dir: 'fwd', nav: s.nav + 1 };
    }
    case 'back': {
      const stack = [...s.stack];
      let prev = stack.pop();
      while (prev && SKIP_ON_BACK.includes(prev) && stack.length) prev = stack.pop();
      if (!prev || SKIP_ON_BACK.includes(prev)) return s;
      return { ...s, screen: prev, stack, dir: 'back', nav: s.nav + 1 };
    }
    case 'backTo': {
      const i = s.stack.lastIndexOf(a.screen);
      const stack = i >= 0 ? s.stack.slice(0, i) : s.stack;
      return { ...s, screen: a.screen, stack, dir: 'back', nav: s.nav + 1 };
    }
    case 'patch':
      return { ...s, ...a.patch };
    case 'notYou':
      return { ...initialFlow(null), screen: 'language', stack: [], nav: s.nav + 1 };
  }
}

/** Where to go after the Hi {name} screen. */
export const afterHello = (s: FlowState): ScreenId => (s.returning && s.cls ? 'subject' : 'class');
/** Where to go after Welcome. */
export const afterWelcome = (s: FlowState): ScreenId => (s.returning ? 'hello' : 'language');
