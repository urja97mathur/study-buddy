// Learn-loop decisions and exam-answer cleaning.
import { describe, expect, it } from 'vitest';
import topicJson from '../content/topics/sky-blue.json';
import type { Topic } from '../src/content/types';
import { explainTurn, firstIncompleteLevel, initialExplain, isUnlocked, nextLevel } from '../src/flow/learn';
import { boldTerms, cleanExamAnswer, wordCount } from '../src/lib/exam';

const topic = topicJson as unknown as Topic;
const s3 = topic.levels[1].subconcepts[0];

describe('explain loop', () => {
  it('rote answer → follow-up "but why blue?" with nothing to praise', () => {
    const r = explainTurn(s3, initialExplain(), 'due to scattering of light');
    expect(r.decision.kind).toBe('followUp');
    if (r.decision.kind === 'followUp') {
      expect(r.decision.ask.id).toBe('s3-i1');
      expect(r.decision.gotIt).toBeNull();
    }
  });

  it('coverage accumulates across turns until done', () => {
    let st = initialExplain();
    let r = explainTurn(s3, st, 'blue light scatters more');
    expect(r.decision.kind).toBe('followUp');
    if (r.decision.kind === 'followUp') {
      expect(r.decision.gotIt?.id).toBe('s3-i1');
      expect(r.decision.ask.id).toBe('s3-i2');
    }
    st = r.state;
    r = explainTurn(s3, st, 'because it has a shorter wavelength');
    st = r.state;
    r = explainTurn(s3, st, 'it reaches our eyes from all over the sky');
    expect(r.decision.kind).toBe('done');
  });

  it('stuck → hint, then one more try → move on with shaky ideas', () => {
    let r = explainTurn(s3, initialExplain(), 'I dont know');
    expect(r.decision.kind).toBe('hint');
    r = explainTurn(s3, r.state, 'blue scatters more');
    expect(r.decision).toEqual({ kind: 'moveOn', shaky: ['s3-i2', 's3-i3'] });
  });

  it('same idea missing after 2 follow-ups → hint', () => {
    let r = explainTurn(s3, initialExplain(), 'umm');
    expect(r.decision.kind).toBe('followUp');
    r = explainTurn(s3, r.state, 'still not sure what');
    expect(r.decision.kind).toBe('hint'); // "not sure" is stuck
    let st = initialExplain();
    for (let i = 0; i < 2; i++) st = explainTurn(s3, st, 'hmm').state;
    expect(explainTurn(s3, st, 'hmm').decision.kind).toBe('hint');
  });

  it('AI ideas are merged with rules', () => {
    const r = explainTurn(s3, initialExplain(), 'blue scatters more', ['s3-i2', 's3-i3']);
    expect(r.decision.kind).toBe('done');
  });
});

describe('levels', () => {
  it('unlock in order unless demo', () => {
    expect(firstIncompleteLevel([])).toBe('intro');
    expect(firstIncompleteLevel(['intro'])).toBe('intermediate');
    expect(isUnlocked('intermediate', [], false)).toBe(false);
    expect(isUnlocked('intermediate', ['intro'], false)).toBe(true);
    expect(isUnlocked('advanced', [], true)).toBe(true);
    expect(nextLevel('advanced')).toBeNull();
  });
});

describe('exam answer', () => {
  it('removes fillers, capitalises, ends with a full stop', () => {
    expect(cleanExamAnswer('um so basically the sky looks blue because of scattering of light')).toBe(
      'The sky looks blue because of scattering of light.',
    );
    expect(cleanExamAnswer('blue light scatters more. i think red goes straight')).toBe('Blue light scatters more. I think red goes straight.');
  });
  it('bolds exam terms, longest first', () => {
    const segs = boldTerms('The scattering of light by air molecules.', ['scattering', 'scattering of light', 'air molecules']);
    expect(segs.filter((s) => s.bold).map((s) => s.text)).toEqual(['scattering of light', 'air molecules']);
  });
  it('counts words', () => {
    expect(wordCount('  blue light scatters  ')).toBe(3);
  });
});
