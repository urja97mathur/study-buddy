// Extra parser/normaliser cases beyond tests/transcripts.json (choice screens, edge cases).
import { describe, expect, it } from 'vitest';
import { normalize } from '../src/lib/normalize';
import { checkIdeas } from '../src/lib/checker';
import {
  parseChapter,
  parseClassDetail,
  parseCommand,
  parseLanguage,
  parseLevel,
  parseMode,
  parseName,
  parseSubject,
} from '../src/lib/parse';
import { joinSegments } from '../src/voice/useSpeech';

describe('normalize', () => {
  it('strips nukta, ZWJ/ZWNJ, punctuation and converts native digits', () => {
    expect(normalize('ज़्यादा')).toBe(normalize('ज्यादा'));
    expect(normalize('क्लास १०')).toBe('क्लास 10');
    expect(normalize('౧౦వ తరగతి')).toBe('10వ తరగతి');
    expect(normalize('Hello, World!  I don’t know.')).toBe("hello world i don't know");
    expect(normalize('रंग।')).toBe('रंग');
  });
});

describe('whole-word and prefix rules', () => {
  it('"no" does not match "now"', () => {
    expect(checkIdeas('now the air', [{ id: 'x', match: [['AIR', 'NOT']] }])).toEqual([]);
    expect(checkIdeas('there is no air', [{ id: 'x', match: [['AIR', 'NOT']] }])).toEqual(['x']);
  });
  it('prefix: scatter matches scattering, कण matches कणों', () => {
    expect(checkIdeas('scattering', [{ id: 'x', match: [['SCATTER']] }])).toEqual(['x']);
    expect(checkIdeas('हवा के कणों से', [{ id: 'x', match: [['PARTICLE']] }])).toEqual(['x']);
  });
});

describe('name parsing extras', () => {
  it('keeps two-word names, stops at connectors and fillers', () => {
    expect(parseName("I'm urja mathur")).toBe('Urja Mathur');
    expect(parseName('my name is Ravi and I am in class 10')).toBe('Ravi');
    expect(parseName('Ravi hai')).toBe('Ravi');
    expect(parseName('నేను రవి')).toBe('రవి');
  });
});

describe('class range', () => {
  it('flags out-of-range classes', () => {
    expect(parseClassDetail('class 4')).toEqual({ cls: null, outOfRange: true });
    expect(parseClassDetail('12th')).toEqual({ cls: null, outOfRange: true });
    expect(parseClassDetail('banana')).toEqual({ cls: null, outOfRange: false });
    expect(parseClassDetail('क्लास १०').cls).toBe(10);
  });
});

describe('choice parsers', () => {
  it('language', () => {
    expect(parseLanguage('Hindi')).toBe('hi');
    expect(parseLanguage('हिन्दी')).toBe('hi');
    expect(parseLanguage('english please')).toBe('en');
    expect(parseLanguage('తెలుగు')).toBe('te');
    expect(parseLanguage('मराठी')).toBe('mr');
    expect(parseLanguage('french')).toBe(null);
  });
  it('subject (social science is not science)', () => {
    expect(parseSubject('social science')).toBe('sst');
    expect(parseSubject('science')).toBe('science');
    expect(parseSubject('विज्ञान')).toBe('science');
    expect(parseSubject('गणित')).toBe('maths');
    expect(parseSubject('సాంఘిక శాస్త్రం')).toBe('sst');
  });
  it('mode and level', () => {
    expect(parseMode('I want to learn')).toBe('learn');
    expect(parseMode('practice')).toBe('practise');
    expect(parseMode('सराव')).toBe('practise');
    expect(parseLevel('advanced')).toBe('advanced');
    expect(parseLevel('मीडियम')).toBe('intermediate');
    expect(parseLevel('మొదలు')).toBe('intro');
  });
  it('chapter by number, ordinal or keyword', () => {
    const chapters = [
      { num: 9, title: 'Light: Reflection and Refraction' },
      { num: 10, title: 'The Human Eye and the Colourful World', topic: 'sky-blue' },
      { num: 11, title: 'Electricity' },
    ];
    expect(parseChapter('chapter 10', chapters)).toBe(10);
    expect(parseChapter('10', chapters)).toBe(10);
    expect(parseChapter('दसवां चैप्टर', chapters)).toBe(10);
    expect(parseChapter('why is the sky blue', chapters)).toBe(10);
    expect(parseChapter('आसमान वाला', chapters)).toBe(10);
    expect(parseChapter('ఆకాశం', chapters)).toBe(10);
    expect(parseChapter('electricity', chapters)).toBe(11);
    expect(parseChapter('chapter 9', chapters)).toBe(9);
    expect(parseChapter('banana', chapters)).toBe(null);
  });
  it('commands', () => {
    expect(parseCommand('next please', ['next', 'goOver'])).toBe('next');
    expect(parseCommand('फिर से समझाओ', ['next', 'goOver'])).toBe('goOver');
    expect(parseCommand('save it', ['save', 'sayAgain'])).toBe('save');
  });
});

describe('joinSegments (Android repeats)', () => {
  it('replaces when a segment extends the previous text', () => {
    expect(joinSegments(['blue light', 'blue light scatters more'])).toBe('blue light scatters more');
    expect(joinSegments(['blue light', 'scatters more'])).toBe('blue light scatters more');
  });
});

import { pickVoice, scoreVoice, splitSentences } from '../src/voice/speak';

describe('voice choice', () => {
  const v = (name: string, lang: string, localService = true) => ({ name, lang, localService, voiceURI: name, default: false }) as SpeechSynthesisVoice;
  const voices = [
    v('Zarvox', 'en-US'),
    v('Samantha', 'en-US'),
    v('Rishi', 'en-IN'),
    v('Google UK English Female', 'en-GB', false),
    v('Lekha', 'hi-IN'),
    v('Google हिन्दी', 'hi-IN', false),
  ];
  it('prefers natural Google voices, then Indian English; never novelty voices', () => {
    expect(pickVoice(voices, 'en')?.name).toBe('Google UK English Female');
    expect(pickVoice(voices.filter((x) => !/google/i.test(x.name)), 'en')?.name).toBe('Rishi');
    expect(scoreVoice(v('Zarvox', 'en-US'), 'en')).toBeLessThan(scoreVoice(v('Samantha', 'en-US'), 'en'));
  });
  it('prefers the Google Hindi voice, and stays silent with no voice for the language', () => {
    expect(pickVoice(voices, 'hi')?.name).toBe('Google हिन्दी');
    expect(pickVoice(voices, 'te')).toBeNull();
    expect(pickVoice(voices, 'mr')).toBeNull();
  });
});

describe('splitSentences', () => {
  it('splits on . ! ? and the Hindi danda, keeping tiny bits together', () => {
    expect(splitSentences('White light is a mix of seven colours, VIBGYOR. A prism splits it up. Now try!')).toEqual([
      'White light is a mix of seven colours, VIBGYOR.',
      'A prism splits it up. Now try!',
    ]);
    expect(splitSentences('हवा के कण बहुत छोटे होते हैं। इसलिए नीला दिखता है।')).toEqual(['हवा के कण बहुत छोटे होते हैं।', 'इसलिए नीला दिखता है।']);
    expect(splitSentences('What is your name?')).toEqual(['What is your name?']);
  });
});
