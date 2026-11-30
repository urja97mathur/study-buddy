// Runs every case in tests/transcripts.json through the checker and the parsers.
import { describe, expect, it } from 'vitest';
import cases from './transcripts.json';
import topicJson from '../content/topics/sky-blue.json';
import lexiconJson from '../content/lexicon.json';
import type { Idea, Topic } from '../src/content/types';
import { checkIdeas, isStuck } from '../src/lib/checker';
import { parseClass, parseName, parseYesNo } from '../src/lib/parse';

const topic = topicJson as unknown as Topic;

/** Find the ideas for a target id: subconcept (s3), check question (c4) or practice question (p6). */
function ideasFor(target: string): Idea[] {
  for (const level of topic.levels)
    for (const s of level.subconcepts) {
      if (s.id === target) return s.ideas;
      if (s.check.id === target) return s.check.ideas;
    }
  for (const list of Object.values(topic.practice)) for (const q of list) if (q.id === target) return q.ideas;
  throw new Error(`No target ${target}`);
}

describe('checker', () => {
  for (const c of cases.checker) {
    it(`${c.target} [${c.lang}] "${c.transcript}"`, () => {
      expect(checkIdeas(c.transcript, ideasFor(c.target)).sort()).toEqual([...c.covered].sort());
    });
  }
});

describe('stuck detection', () => {
  for (const c of cases.stuck) {
    it(`[${c.lang}] "${c.transcript}" → ${c.stuck}`, () => {
      expect(isStuck(c.transcript)).toBe(c.stuck);
    });
  }
});

describe('parse.name', () => {
  for (const c of cases.parse.name) {
    it(`"${c.transcript}" → "${c.name}"`, () => expect(parseName(c.transcript)).toBe(c.name));
  }
});

describe('parse.class', () => {
  for (const c of cases.parse.class) {
    it(`"${c.transcript}" → ${c.cls}`, () => expect(parseClass(c.transcript)).toBe(c.cls));
  }
});

describe('parse.yesNo', () => {
  for (const c of cases.parse.yesNo) {
    it(`"${c.transcript}" → ${c.answer}`, () => expect(parseYesNo(c.transcript)).toBe(c.answer));
  }
});

describe('content integrity', () => {
  it('every idea rule uses groups that exist in the lexicon', () => {
    const groups = new Set(Object.keys(lexiconJson));
    const all: Idea[] = [];
    for (const l of topic.levels) for (const s of l.subconcepts) all.push(...s.ideas, ...s.check.ideas);
    for (const list of Object.values(topic.practice)) for (const q of list) all.push(...q.ideas);
    for (const idea of all) for (const alt of idea.match) for (const g of alt) expect(groups.has(g), `${idea.id}: ${g}`).toBe(true);
  });
  it('every level has 3 practice questions and an exam question', () => {
    for (const l of topic.levels) {
      expect(topic.practice[l.id]).toHaveLength(3);
      expect(topic.examQuestions[l.id].en).toBeTruthy();
    }
  });
});
