// Learn-mode decisions (SPEC-learn-practise §2a). Pure, unit-tested.
import type { Idea, LevelId, Subconcept, Topic } from '../content/types';
import { checkIdeas, isStuck } from '../lib/checker';

export const MAX_TURNS = 6;
export const MAX_FOLLOW_UPS = 2;

export interface ExplainState {
  covered: string[];
  /** follow-ups asked per idea id */
  followUps: Record<string, number>;
  turns: number;
  /** a hint has been given; the next turn is the last try */
  hinted: boolean;
}

export type ExplainDecision =
  /** every idea covered → praise, then the check question */
  | { kind: 'done' }
  /** name one thing they got right (if any), then ask the follow-up of the first missing idea */
  | { kind: 'followUp'; gotIt: Idea | null; ask: Idea }
  /** stuck, or the same idea missed after 2 follow-ups → hint (visual animates), then "try again" */
  | { kind: 'hint' }
  /** tried after the hint (or hit the turn cap) → encourage, mark missing as shaky, go to the check */
  | { kind: 'moveOn'; shaky: string[] };

export const initialExplain = (): ExplainState => ({ covered: [], followUps: {}, turns: 0, hinted: false });

/**
 * One explain turn. `extra` lets the optional AI check add ideas (rules ∪ AI).
 * Coverage accumulates across turns.
 */
export function explainTurn(
  sub: Subconcept,
  state: ExplainState,
  transcript: string,
  extra: string[] = [],
): { state: ExplainState; decision: ExplainDecision; newlyCovered: string[] } {
  const found = new Set([...checkIdeas(transcript, sub.ideas), ...extra]);
  const newlyCovered = sub.ideas.map((i) => i.id).filter((id) => found.has(id) && !state.covered.includes(id));
  const covered = sub.ideas.map((i) => i.id).filter((id) => state.covered.includes(id) || found.has(id));
  const next: ExplainState = { ...state, covered, turns: state.turns + 1, followUps: { ...state.followUps } };
  const missing = sub.ideas.filter((i) => !covered.includes(i.id));

  if (!missing.length) return { state: next, decision: { kind: 'done' }, newlyCovered };
  if (state.hinted || next.turns >= MAX_TURNS) {
    return { state: next, decision: { kind: 'moveOn', shaky: missing.map((i) => i.id) }, newlyCovered };
  }
  const ask = missing[0];
  const stuck = isStuck(transcript) && !newlyCovered.length;
  if (stuck || (next.followUps[ask.id] ?? 0) >= MAX_FOLLOW_UPS) {
    return { state: { ...next, hinted: true }, decision: { kind: 'hint' }, newlyCovered };
  }
  next.followUps[ask.id] = (next.followUps[ask.id] ?? 0) + 1;
  const gotIt = sub.ideas.find((i) => newlyCovered.includes(i.id)) ?? null;
  return { state: next, decision: { kind: 'followUp', gotIt, ask }, newlyCovered };
}

export const LEVEL_ORDER: LevelId[] = ['intro', 'intermediate', 'advanced'];

/** Learn starts at the first level not yet completed (intro if all are done). */
export function firstIncompleteLevel(completed: LevelId[]): LevelId {
  return LEVEL_ORDER.find((l) => !completed.includes(l)) ?? 'intro';
}

export function isUnlocked(level: LevelId, completed: LevelId[], demo: boolean): boolean {
  if (demo) return true;
  const i = LEVEL_ORDER.indexOf(level);
  return i === 0 || completed.includes(LEVEL_ORDER[i - 1]);
}

export function nextLevel(level: LevelId): LevelId | null {
  return LEVEL_ORDER[LEVEL_ORDER.indexOf(level) + 1] ?? null;
}

export function levelOf(topic: Topic, id: LevelId) {
  return topic.levels.find((l) => l.id === id)!;
}

/** Find an idea (subconcept, check or practice) by id, for shaky labels. */
export function findIdea(topic: Topic, id: string): Idea | undefined {
  for (const l of topic.levels)
    for (const s of l.subconcepts) {
      const hit = s.ideas.find((i) => i.id === id) || s.check.ideas.find((i) => i.id === id);
      if (hit) return hit;
    }
  for (const list of Object.values(topic.practice))
    for (const q of list) {
      const hit = q.ideas.find((i) => i.id === id);
      if (hit) return hit;
    }
  return undefined;
}

/** Union of two id lists, keeping order. */
export const union = (a: string[], b: string[]) => [...a, ...b.filter((x) => !a.includes(x))];
