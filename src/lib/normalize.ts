// Transcript normalisation shared by the checker and the parsers (SPEC-onboarding "Parsing").
// lowercase · NFC · strip nukta and ZWJ/ZWNJ · drop punctuation · native digits → ASCII.

const NUKTA = /़/g;
const ZW = /[‌‍]/g;
const DEVANAGARI_DIGIT = /[०-९]/g;
const TELUGU_DIGIT = /[౦-౯]/g;
// Keep letters, combining marks, digits and apostrophes; everything else becomes a space.
const NON_WORD = /[^\p{L}\p{M}\p{N}'\s]/gu;

export function normalize(text: string): string {
  return (
    text
      .normalize('NFC')
      // NFC leaves precomposed nukta letters (e.g. ज़ U+095B) decomposed as base + U+093C,
      // so stripping U+093C afterwards makes ज़ and ज compare equal.
      .toLowerCase()
      .replace(/[’‘`´]/g, "'")
      .replace(NUKTA, '')
      .replace(ZW, '')
      .replace(DEVANAGARI_DIGIT, (d) => String(d.charCodeAt(0) - 0x0966))
      .replace(TELUGU_DIGIT, (d) => String(d.charCodeAt(0) - 0x0c66))
      .replace(NON_WORD, ' ')
      // apostrophes only count inside words ("don't"), not as quotes
      .replace(/(^|\s)'+|'+(?=\s|$)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export function words(normalized: string): string[] {
  return normalized ? normalized.split(' ') : [];
}
