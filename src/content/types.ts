export type Lang = 'en' | 'hi' | 'te' | 'mr';
export type Localized = Record<Lang, string>;
export type LevelId = 'intro' | 'intermediate' | 'advanced';
export type SubjectId = 'maths' | 'science' | 'sst';
export type VisualId = 'prism' | 'dust-beam' | 'sky-scatter' | 'sunset-path' | 'cloud-space';

/** Each alternative is a list of lexicon groups that must ALL appear. */
export type MatchRule = string[][];

export interface Idea {
  id: string;
  label: Localized;
  match: MatchRule;
  followUp?: Localized;
}

export interface Question {
  id: string;
  q: Localized;
  ideas: Idea[];
}

export interface Subconcept {
  id: string;
  visual: VisualId;
  title: Localized;
  prompt: Localized;
  ideas: Idea[];
  hint: Localized;
  check: Question;
}

export interface Level {
  id: LevelId;
  subconcepts: Subconcept[];
}

export interface Topic {
  id: string;
  class: number;
  subject: SubjectId;
  chapter: number;
  chapterTitle: string;
  title: Localized;
  examTerms: string[];
  levels: Level[];
  examQuestions: Record<LevelId, Localized>;
  practice: Record<LevelId, Question[]>;
}

export interface Chapter {
  num: number;
  title: string;
  topic?: string;
}

export interface Section {
  name: Localized;
  chapters: Chapter[];
}

export interface Curriculum {
  classes: number[];
  subjects: SubjectId[];
  chapters: Record<string, Partial<Record<SubjectId, { sections: Section[] }>>>;
  demoShortcut: { class: number; subject: SubjectId; chapter: number; topic: string };
}
